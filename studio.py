from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import subprocess as sp, tempfile, pathlib, os, json, secrets,re,shutil,time,threading
P=pathlib.Path
os.chdir(P(__file__).resolve().parent)
import sys
def find_ffmpeg():
 override=os.environ.get('IMAGEIO_FFMPEG_EXE')
 if override:return override
 sys.path.insert(0,str(P('vendor').resolve()))
 try:
  import imageio_ffmpeg
  return imageio_ffmpeg.get_ffmpeg_exe()
 except (ImportError,RuntimeError):
  binary=shutil.which('ffmpeg')
  if binary:return binary
  raise SystemExit('Install FFmpeg or run python -m pip install --target vendor -r requirements.txt')
ff=find_ffmpeg()

tmp=tempfile.TemporaryDirectory()
root=P(tmp.name)
out=P('Exports').resolve()
out.mkdir(exist_ok=True)
jobs={}
class Job:
 def stop(self):
  for p in self.procs:
   if p.poll() is None:p.kill()
   p.wait()
  self.procs=[]
 def __init__(self):
  self.procs=[]
  self.lock=threading.Lock()
  self.last=time.time()
  self.src='demo.mp4'
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def reply(self,data='',mime='text/plain',code=200):
  if isinstance(data,str):data=data.encode()
  self.send_response(code)
  self.send_header('Content-Type',mime)
  self.send_header('Content-Length',str(len(data)))
  self.end_headers()
  self.wfile.write(data)
 def do_GET(self):
  if self.path in ['/', '/app.js','/render.js','/style.css','/demo.mp4']:
   f=P(self.path[1:] or 'index.html')
   return self.reply(f.read_bytes(),{'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp4':'video/mp4'}[f.suffix])
  self.send_error(404)
 def do_POST(self):
  key=self.headers.get('X-Studio','')
  if self.headers.get('Origin') not in ('http://127.0.0.1:8742','http://localhost:8742') or not re.fullmatch('[a-f0-9]{32}',key):return self.send_error(403)
  j=jobs.setdefault(key,Job())
  with j.lock:
   j.last=time.time()
   try:self.run(j,key,int(self.headers.get('Content-Length',0)))
   except Exception as e:
    j.stop()
    self.reply(str(e) or 'FFmpeg failed. Check the terminal.',code=400)
 def run(self,j,key,n):
  cmd=self.path
  if cmd=='/import':
   j.stop()
   j.src=root/key
   with open(j.src,'wb') as f:
    while n:
     b=self.rfile.read(min(n,1048576))
     if not b:raise ValueError('Incomplete file')
     f.write(b);n-=len(b)
   info=sp.run([ff,'-protocol_whitelist','file','-i',j.src],stderr=sp.PIPE).stderr.decode(errors='replace')
   m=re.search(r'Video:.*? ([\d.]+) fps',info)
   return self.reply(m[1] if m else '')
  if cmd=='/start':
   j.stop()
   w,h,fps,fmt,rate,audio,*cut=json.loads(self.rfile.read(n))
   seek=[]
   if cut:
    start,duration,imported=cut
    if imported and j.src=='demo.mp4':raise ValueError('Please re-import your video after the server restart.')
    if not (start>=0 and duration>0):raise ValueError('Invalid export range')
    seek=['-ss',str(start),'-t',str(duration)]
   assert 2<=w<=8192 and 2<=h<=8192 and 0<fps<=500 and 1<=rate<=500
   base=[ff,'-loglevel','error','-nostdin']
   dest=out/(time.strftime('%Y%m%d-%H%M%S')+'-'+secrets.token_hex(3))
   opts={'mp4':['-c:v','libx264','-preset','fast','-c:a','aac'],'webm':['-c:v','libvpx-vp9','-cpu-used','4','-c:a','libopus'],'gif':['-loop','0'],'png':[]}[fmt]
   args=base+['-f','rawvideo','-pix_fmt','rgba','-s',f'{w}x{h}','-r',str(fps),'-i','pipe:0']
   if fmt in ['mp4','webm']:
    if audio:args+=seek+['-protocol_whitelist','file','-i',j.src,'-map','0:v','-map','1:a:0?']
    opts+=['-pix_fmt','yuv420p','-b:v',str(rate)+'M']
   if fmt=='png':dest.mkdir(); target=dest/'%08d.png'
   else:target=dest=dest.with_suffix('.'+fmt)
   j.dest=dest
   j.size=w*h*4
   j.dec=sp.Popen(base+seek+['-protocol_whitelist','file','-i',j.src,'-vf',f'fps={fps},scale={w}:{h}','-pix_fmt','rgba','-f','rawvideo','pipe:1'],stdout=sp.PIPE)
   j.procs.append(j.dec)
   j.enc=sp.Popen(args+opts+[target],stdin=sp.PIPE)
   j.procs.append(j.enc)
  elif cmd=='/next':
   b=j.dec.stdout.read(j.size)
   if not b and j.dec.wait():raise ValueError('Decoding failed')
   return self.reply(b,'application/octet-stream')
  elif cmd=='/frame':
   assert n==j.size
   j.enc.stdin.write(self.rfile.read(n))
  elif cmd=='/finish':
   j.enc.stdin.close()
   if j.enc.wait():raise ValueError('Encoding failed')
   j.stop()
   return self.reply(str(j.dest))
  elif cmd=='/cancel':
   j.stop()
   if hasattr(j,'dest'):
    if j.dest.is_dir():shutil.rmtree(j.dest)
    else:j.dest.unlink(missing_ok=True)
  elif cmd=='/close':
   j.stop()
   (root/key).unlink(missing_ok=True)
   jobs.pop(key,None)
  self.reply()
print('http://127.0.0.1:8742',flush=True)
ThreadingHTTPServer(('127.0.0.1',8742),Handler).serve_forever()
