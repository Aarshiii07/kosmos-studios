import {renderer} from './render.js'
const $=id=>document.getElementById(id),q=x=>document.querySelector(x),click=(id,f)=>$(id).onclick=f,v=document.createElement('video'),canvas=q('canvas'),draw=previewRenderer(canvas),dialog=q('dialog'),key=crypto.randomUUID().replaceAll('-','')
const sets={Classic:' .:-=+*#%@',Detailed:" .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",Binary:'01',Matrix:'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',Minimal:' .+*#'}
const groups={Typography:{Density:[40,300,166,1],Size:[4,32,10,.5],Horizontal:[-4,12],Vertical:[-5,16]},Image:{Brightness:[-1,1],Contrast:[0,3,1],Exposure:[-3,3],Gamma:[.1,3,1],Saturation:[0,3,1],Sharpness:[0,2],Edges:[0,3]},Composite:{Glow:[],Noise:[],Trails:[0,.95],Opacity:[0,1,1],Blend:[],Speed:[.25,3,1,.05]},Effects:{Random:[],Glitch:[],Rain:[],Displacement:[],RGB:[],Scanlines:[],Flicker:[],Negative:[],Cycle:[],Depth:[]}}
const base={ink:'#ffffff',paper:'#000000',chars:sets.Classic,color:false},past=[],future=[]
let s={},fps=24,source,dirty=true,busy=false,worker,lastTime=-1
$('controls').innerHTML='<label><input type=checkbox id=color> Original colours</label>'
for(const [group,params] of Object.entries(groups)){
 const box=$(group==='Effects'?'effects':'controls')
 if(group!=='Effects')box.insertAdjacentHTML('beforeend','<h3>'+group+'</h3>')
 for(const [k,[min=0,max=1,val=0,step=.01]] of Object.entries(params)){
 base[k]=val
 box.insertAdjacentHTML('beforeend','<label title="Double-click to reset">'+k+'<output id=o'+k+'></output><input id='+k+' type=range min='+min+' max='+max+' step='+step+'></label>')
 $(k).parentNode.ondblclick=()=>change({[k]:val})
 }}
const presets={'Classic mono':{},'Cinematic':{chars:sets.Detailed,Contrast:1.25,ink:'#ffdfae',Density:195,Size:9},'Original colour':{color:true},'Matrix green':{ink:'#52ff83',Rain:.85,chars:sets.Matrix,Cycle:.5},'Inverted':{ink:'#000000',paper:'#ffffff'},'Binary':{chars:'01',Cycle:.4},'Cyberpunk':{ink:'#ed65ff',RGB:.55,Glow:.8},'Minimal':{chars:sets.Minimal,Density:88,Size:18},'Glitch':{Glitch:.7,RGB:.45,Scanlines:.3},'Portrait':{chars:sets.Detailed,Density:255,Size:7,Sharpness:.4,Gamma:1.3}}
const custom=JSON.parse(localStorage.custom||'{}')
function list(){
 $('list').replaceChildren()
 Object.entries({...presets,...custom}).forEach(([name,p],i)=>{
 const b=document.createElement('button'),icon=document.createElement('b')
 icon.textContent=['#@%', 'W&$', 'RGB','7AZ','░▒▓','010','≋≋','.+*','/#!','M8B'][i]||'Aa'
 icon.style.color=p.color?'#70ccff':p.ink||'#eee';icon.style.background=p.paper||''
 b.append(icon,name);b.onclick=()=>change({...base,...p});b.settings={...base,...p};$('list').append(b)
 })}
list()
for(const k of [...Object.keys(sets),'Custom'])$('set').add(new Option(k))
function refresh(){
 for(const k in base){
 const el=$(k)
 if(k==='color')el.checked=s[k]
 else if(el.value!==String(s[k]))el.value=s[k]
 if($('o'+k)){
 $('o'+k).value=s[k]
 const pct=100*(s[k]-el.min)/(el.max-el.min)
 el.style.background='linear-gradient(to right,var(--g) '+pct+'%,#414347 '+pct+'%)'
 }}
 for(const b of $('list').children)b.classList.toggle('active',Object.keys(base).every(k=>s[k]===b.settings[k]))
 $('set').value=Object.keys(sets).find(k=>sets[k]===s.chars)||'Custom'
 v.playbackRate=s.Speed;localStorage.settings=JSON.stringify(s);dirty=true
}
function remember(){past.push(s);if(past.length>100)past.shift();future.length=0}
function change(p){remember();s={...s,...p};refresh()}
for(const k in base){
 const el=$(k);el.onpointerdown=remember;el.onkeydown=remember
 el.oninput=()=>{s={...s,[k]:k==='color'?el.checked:typeof base[k]==='number'?+el.value:el.value};refresh()}
 if(!el.matches('[type=range]'))el.ondblclick=()=>change({[k]:base[k]})
}
s={...base,...JSON.parse(localStorage.settings||'{}')};refresh()
$('set').onchange=()=>sets[$('set').value]?change({chars:sets[$('set').value]}):$('chars').focus()
click('undo',()=>{if(past.length){future.push(s);s=past.pop();refresh()}})
click('redo',()=>{if(future.length){past.push(s);s=future.pop();refresh()}})
click('reset',()=>change(base))
click('add',()=>{const n=prompt('Preset name');if(n){custom[n]=s;localStorage.custom=JSON.stringify(custom);list();refresh()}})
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function pick(accept,fn){const el=document.createElement('input');el.type='file';el.accept=accept;el.onchange=()=>fn(el.files[0]);el.click()}
click('download',()=>download(new Blob([JSON.stringify(s)]),'preset.json'))
click('save',()=>download(new Blob([JSON.stringify({s,name:$('name').value,time:v.currentTime,file:source?.name})]),$('name').value+'.json'))
for(const id of ['open','load'])click(id,()=>pick('.json',async f=>{
 try{
 const p=JSON.parse(await f.text()),settings=p.s||p
 for(const k in base)if(typeof settings[k]!==typeof base[k]||($(k).type==='range'&&(settings[k]<+$(k).min||settings[k]>+$(k).max)))throw Error()
 change(settings)
 if(p.s){$('name').value=p.name;if(p.file){alert('Select the original video · '+p.file);pick('video/*',f=>load(f,p.time))}else load(null,p.time)}
 }catch{alert('Invalid settings file')}
}))
const stamp=t=>new Date(t*1000).toISOString().slice(11,22)
function metadata(){
 $('meta').textContent=v.videoWidth+' × '+v.videoHeight+'  ·  '+(fps||'Auto')+' FPS'
 $('seek').max=v.duration
 $('ruler').innerHTML=Array.from({length:6},(_,i)=>'<span>'+stamp(v.duration*i/5).slice(3,8)+'</span>').join('')
}
async function load(file,t=0){
 if(busy||worker)return
 source=file;v.pause();URL.revokeObjectURL(v.src)
 $('file').textContent=file?.name||'Orbit · Demo'
 v.onloadedmetadata=()=>{metadata();fullRange();v.currentTime=t;dirty=true}
 v.src=URL.createObjectURL(file||await (await fetch('./demo.mp4')).blob())
 fps=file?0:24

}
v.onerror=()=>$('meta').textContent='Unsupported codec · try H.264 MP4'
v.loop=v.muted=true;v.volume=.6;v.playsInline=true
click('import',()=>pick('video/*,.mov,.webm,.mp4',f=>load(f)))
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])load(e.dataTransfer.files[0])}
click('play',()=>v.paused?v.play():v.pause())
v.onplay=()=>$('play').textContent='Ⅱ';v.onpause=()=>$('play').textContent='▶'
function audioUI(){$('mute').textContent=v.muted?'Unmute':'Mute';$('loop').classList.toggle('active',v.loop)}
audioUI()
click('mute',()=>{v.muted=!v.muted;audioUI()})
click('loop',()=>{v.loop=!v.loop;audioUI()})
$('volume').oninput=e=>{v.volume=+e.target.value;v.muted=false;audioUI()}
$('seek').oninput=e=>v.currentTime=+e.target.value
for(const [id,n] of [['back',-1],['next',1]])click(id,()=>{v.pause();v.currentTime+=n/(fps||30)})
click('full',()=>document.fullscreenElement?document.exitFullscreen():q('main').requestFullscreen())
window.onkeydown=e=>{
 if(dialog.open||e.target.matches('input,textarea,select'))return
 const id=(e.metaKey||e.ctrlKey)&&e.key==='z'?(e.shiftKey?'redo':'undo'):({' ':'play',ArrowLeft:'back',ArrowRight:'next',f:'full',m:'mute'})[e.key]
 if(id){e.preventDefault();$(id).click()}
}
new ResizeObserver(()=>dirty=true).observe(q('section'))
$('view').onchange=$('zoom').onchange=v.onseeked=v.onloadeddata=()=>dirty=true
// Composite offscreen before replacing the visible frame in a single copy.
function previewRenderer(target){
 const frame=new OffscreenCanvas(1,1),paint=renderer(frame)
 const display=target.getContext('2d',{willReadFrequently:true})
 return (w,h,time)=>{
  paint(v,w,h,time,s,$('view').value)
  if(target.width!==w)target.width=w
  if(target.height!==h)target.height=h
  display.globalCompositeOperation='copy'
  display.drawImage(frame,0,0)
 }
}
const box=q('section'),syncFrames=typeof v.requestVideoFrameCallback==='function'
let frameTime=null
function decoded(_,info){
 frameTime=info.mediaTime
 v.requestVideoFrameCallback(decoded)
}
if(syncFrames)v.requestVideoFrameCallback(decoded)
function tick(){
 requestAnimationFrame(tick)
 if(v.readyState<2||v.seeking||!box.clientWidth||!box.clientHeight)return
 if(!dirty&&(syncFrames?frameTime===null:lastTime===v.currentTime))return
 const time=frameTime??v.currentTime
 frameTime=null
 const zoom=Number($('zoom').value),r=v.videoWidth/v.videoHeight
 if(!r)return
 // Keep fractional Windows scaling from toggling scrollbars in Fit mode.
 const overflow=zoom===1?'hidden':'auto'
 if(box.style.overflow!==overflow)box.style.overflow=overflow
 const width=Math.max(1,Math.floor(Math.min(box.clientWidth,box.clientHeight*r)*zoom))
 const height=Math.max(1,Math.floor(width/r))
 const w=Math.max(1,Math.round(Math.min(width*devicePixelRatio,1280*Math.min(1,r))))
 const h=Math.max(1,Math.round(w/r))
 draw(w,h,time)
 dirty=false;lastTime=time
 if(canvas.style.width!==width+'px')canvas.style.width=width+'px'
 if(canvas.style.height!==height+'px')canvas.style.height=height+'px'
 const quality='Preview '+w+' × '+h
 if($('quality').textContent!==quality)$('quality').textContent=quality
 $('time').value=stamp(time)+' / '+stamp(v.duration).slice(0,8)
 $('seek').value=time
}
load();tick()
$('res').onchange=()=>{
 const r=$('res').value,k=Number(r)/Math.min(v.videoWidth,v.videoHeight)||1
 for(const [id,d] of [['w',v.videoWidth],['h',v.videoHeight]]){$(id).disabled=r!=='Custom';$(id).value=Math.round(d*k/2)*2}
}
$('format').onchange=()=>{$('movie').hidden=$('format').value==='still';$('audio').disabled=$('rate').disabled=['png','gif'].includes($('format').value)}
function showRange(){
 const a=$('cutIn').valueAsNumber,b=$('cutOut').valueAsNumber
 $('length').value=a>=0&&b>a&&b<=Number(v.duration.toFixed(3))?'Duration · '+stamp(b-a):'Choose a valid start and end within the clip'
}
function fullRange(){
 for(const id of ['cutIn','cutOut'])$(id).max=v.duration.toFixed(3)
 $('cutIn').value=0;$('cutOut').value=v.duration.toFixed(3);showRange()
}
click('whole',fullRange)
for(const side of ['In','Out']){
 $('cut'+side).oninput=showRange
 click('mark'+side,()=>{$('cut'+side).value=v.currentTime.toFixed(3);showRange()})
}
click('export',()=>{if(v.readyState<2)return;v.pause();$('res').onchange();$('status').textContent='Original speed';q('progress').value=0;dialog.showModal()})

for(const o of [...$('format').options]){
 if(o.value!=='still'&&(!['webm','mp4'].includes(o.value)||!window.MediaRecorder||!MediaRecorder.isTypeSupported('video/'+o.value)))o.remove()
}
$('format').onchange()
$('fps').options[0].text='Auto (up to 30)'
let audioCtx,audioNode
click('cancel',()=>{worker?.cancel();dialog.close()})
dialog.oncancel=e=>{e.preventDefault();$('cancel').click()}
click('start',async()=>{
 const w=+$('w').value,h=+$('h').value,f=+$('fps').value||fps||30,fmt=$('format').value,rate=+$('rate').value
 if(!w||!h||w%2||h%2||Math.min(w,h)<2||Math.max(w,h)>8192||rate<1||rate>500)return $('status').textContent='Use even dimensions 2–8192 and 1–500 Mbps'
 if(fmt==='still'){const c=document.createElement('canvas');renderer(c)(v,w,h,v.currentTime,s);c.toBlob(b=>download(b,'frame.png'));return}
 const from=$('cutIn').valueAsNumber,to=$('cutOut').valueAsNumber,duration=+(to-from).toFixed(6)
 if(!(from>=0&&to<=Number(v.duration.toFixed(3))&&duration*f>=.999))return $('status').textContent='Select at least one frame within the clip.'
 const c=document.createElement('canvas');c.width=w;c.height=h
 const drawFrame=renderer(c),stream=c.captureStream(f),saved=[v.currentTime,v.loop,v.playbackRate,v.muted,v.volume]
 let rec,timer,parts=[],done=false
 function finish(error){
  if(done)return
  done=true;clearInterval(timer);v.pause()
  if(audioNode){audioNode.disconnect();audioNode.connect(audioCtx.destination)}
  if(rec?.state==='recording')rec.stop()
  stream.getTracks().forEach(track=>track.stop())
  ;[v.currentTime,v.loop,v.playbackRate,v.muted,v.volume]=saved
  worker=null;$('start').disabled=false;$('cancel').textContent='Close'
  if(!error&&parts.length){
   download(new Blob(parts,{type:rec.mimeType}),'Kosmos.'+fmt)
   q('progress').value=1;$('status').textContent='Export downloaded'
  }else $('status').textContent=error||'No frames recorded'
 }
 worker={cancel:()=>finish('Cancelled')}
 $('start').disabled=true;$('cancel').textContent='Cancel'
 $('status').textContent='Preparing video…'
 try{
 if($('audio').checked){
  if(!audioCtx){audioCtx=new AudioContext();audioNode=audioCtx.createMediaElementSource(v);audioNode.connect(audioCtx.destination)}
  await audioCtx.resume()
  const mix=audioCtx.createMediaStreamDestination()
  audioNode.disconnect();audioNode.connect(mix);v.muted=false;v.volume=1
  stream.addTrack(mix.stream.getAudioTracks()[0])
 }else v.muted=true
 if(done)return
 v.loop=false;v.playbackRate=1
 if(v.currentTime!==from)await new Promise(resolve=>{v.addEventListener('seeked',resolve,{once:true});v.currentTime=from})
 if(done)return
 rec=new MediaRecorder(stream,{mimeType:'video/'+fmt,videoBitsPerSecond:rate*1e6})
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=e=>finish(e.error.message)
 rec.onstop=()=>finish()
 drawFrame(v,w,h,from,s)
 rec.start(1000)
 await v.play()
 if(done)return
 timer=setInterval(()=>{
 if(v.ended||v.currentTime>=to){clearInterval(timer);v.pause();rec.stop();return}
 drawFrame(v,w,h,v.currentTime,s)
 q('progress').value=(v.currentTime-from)/duration
 $('status').textContent='Keep tab visible · '+Math.ceil(to-v.currentTime)+'s remaining'
 },1000/f)
 }catch(e){finish(e.message)}
})
