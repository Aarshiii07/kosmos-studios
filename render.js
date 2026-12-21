export function renderer(canvas,software=false){
 const surface=()=>software?document.createElement('canvas'):new OffscreenCanvas(1,1)
 const ctx=canvas.getContext('2d',{willReadFrequently:software})
 const grid=surface(),g=grid.getContext('2d',{willReadFrequently:true})
 const layer=surface(),c=layer.getContext('2d',{willReadFrequently:software})
 let last=-1
 return function(src,w,h,t,s,mode='ASCII'){
 const scale=Math.min(w,h)/720,dx=Math.max(3,1000/s.Density+s.Horizontal)*scale,dy=Math.max(4,1550/s.Density+s.Vertical)*scale
 const W=Math.ceil(w/dx),H=Math.ceil(h/dy)
 if(canvas.width!==w||canvas.height!==h||layer.width!==w||layer.height!==h){canvas.width=layer.width=w;canvas.height=layer.height=h;last=-1}
 if(mode==='Original'){ctx.drawImage(src,0,0,w,h);last=-1;return}
 if(grid.width!==W||grid.height!==H){grid.width=W;grid.height=H}
 g.drawImage(src,0,0,W,H)
 const p=g.getImageData(0,0,W,H).data,L=new Float32Array(W*H)
 for(let i=0;i<L.length;i++)L[i]=(p[i*4]*.213+p[i*4+1]*.715+p[i*4+2]*.072)/255
 c.clearRect(0,0,w,h)
 c.font='bold '+s.Size*scale+'px Menlo,Consolas,monospace';c.textBaseline='middle';c.textAlign='center'
 let seed=1+Math.floor(t*24),rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const chars=Array.from(s.chars||' '),exp=2**s.Exposure
 for(let y=0;y<H;y++){
 const glitch=rand()<s.Glitch*.15?(rand()-.5)*w*.2:0
 for(let x=0;x<W;x++){
 const i=y*W+x,l=L[i],a=L[i-1]??l,b=L[i+1]??l,d=L[i-W]??l,e=L[i+W]??l
 let v=((l+s.Sharpness*(4*l-a-b-d-e))*exp-.5)*s.Contrast+.5+s.Brightness
 v=Math.max(0,v)**(1/s.Gamma)+s.Edges*Math.hypot(a-b,d-e)+s.Noise*(rand()-.5)
 v=Math.min(1,Math.max(0,v));v+=s.Negative*(1-2*v)
 const rain=s.Rain*Math.pow((1+(x*123.45+t*.65-y/H)%1)%1,8)
 v=Math.min(1,v+rain)
 if(v<.015||rand()<s.Flicker*.4)continue
 let j=Math.round(v*(chars.length-1))
 if(rand()<s.Random)j=Math.floor(rand()*chars.length)
 if(s.Cycle)j=(j+Math.floor(t*s.Cycle*12))%chars.length
 const ch=chars[j];if(ch===' ')continue
 const X=dx*(x+.5)+glitch+s.Displacement*Math.sin(y*.28+t*6)*dx*3,Y=dy*(y+.5)-s.Depth*v*dy
 c.globalAlpha=.25+.75*v
 if(s.RGB){c.fillStyle='#f04';c.fillText(ch,X-s.RGB*dx,Y);c.fillStyle='#0ff';c.fillText(ch,X+s.RGB*dx,Y)}
 c.fillStyle=s.color?'rgb('+[0,1,2].map(k=>l*255+(p[i*4+k]-l*255)*s.Saturation).join(',')+')':s.ink
 c.fillText(ch,X,Y)
 }}
 ctx.save()
 if(last<0||t<=last||t-last>.3||!s.Trails)ctx.clearRect(0,0,w,h)
 else{ctx.globalCompositeOperation='destination-in';ctx.globalAlpha=s.Trails;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='destination-over'}
 last=t;ctx.globalAlpha=s.Opacity;ctx.fillStyle=s.paper;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over'
 if(s.Blend){ctx.globalAlpha=s.Blend;ctx.drawImage(src,0,0,w,h)}
 if(s.Glow){ctx.globalAlpha=s.Glow;ctx.filter='blur('+4*scale+'px)';ctx.drawImage(layer,0,0);ctx.filter='none'}
 ctx.globalAlpha=1;ctx.drawImage(layer,0,0)
 ctx.globalAlpha=s.Scanlines;ctx.fillStyle='black'
 if(s.Scanlines)for(let i=0;i<h;i+=4*scale)ctx.fillRect(0,i,w,scale)
 if(mode==='Split'){ctx.globalAlpha=1;ctx.beginPath();ctx.rect(0,0,w/2,h);ctx.clip();ctx.drawImage(src,0,0,w,h)}
 ctx.restore()
 }
}
// Preview owns its scheduler and buffers. Offline exports keep their own renderer.
export function createPreview(video,target,options){
 const box=target.parentElement
 const frame=document.createElement('canvas')
 const paint=renderer(frame,true)
 const display=target.getContext('2d',{willReadFrequently:true})
 const still=new Image()
 still.alt='Paused video preview'
 still.hidden=true
 box.append(still)
 let pending=0,decoder=0,version=0,last=-1,mediaTime=null
 const supported=typeof video.requestVideoFrameCallback==='function'
 function invalidate(){
  version++
  if(!pending&&!document.hidden)pending=requestAnimationFrame(present)
 }
 function stop(){
  if(decoder)video.cancelVideoFrameCallback(decoder)
  decoder=0
  mediaTime=null
  invalidate()
 }
 function follow(){
  if(video.paused||document.hidden||video.ended||decoder)return
  if(!supported){invalidate();return}
  decoder=video.requestVideoFrameCallback((_,info)=>{
   decoder=0
   mediaTime=info.mediaTime
   invalidate()
   follow()
  })
 }
 function snapshot(token){
  // Decode before swapping. Never replace a newer frame with a late PNG.
  frame.toBlob(async blob=>{
   if(!blob||token!==version||!video.paused)return
   const url=URL.createObjectURL(blob)
   try{
    const ready=new Image()
    ready.src=url
    await ready.decode()
    if(token!==version||!video.paused)return
    const old=still.src
    still.src=url
    still.hidden=false
    target.style.visibility='hidden'
    if(old)URL.revokeObjectURL(old)
   }catch{/* The complete canvas remains available. */}
   finally{if(still.src!==url)URL.revokeObjectURL(url)}
  })
 }
 function present(){
  pending=0
  if(document.hidden||video.readyState<2||video.seeking||!box.clientWidth||!box.clientHeight)return
  const {settings,zoom,mode,update}=options()
  const r=video.videoWidth/video.videoHeight
  if(!r)return
  const time=mediaTime??video.currentTime
  mediaTime=null
  const width=Math.max(1,Math.floor(Math.min(box.offsetWidth,box.offsetHeight*r)*zoom))
  const height=Math.max(1,Math.floor(width/r))
  const w=Math.max(1,Math.round(Math.min(width*devicePixelRatio,1280*Math.min(1,r))))
  const h=Math.max(1,Math.round(w/r))
  paint(video,w,h,time,settings,mode)
  const pixels=frame.getContext('2d').getImageData(0,0,w,h)
  if(target.width!==w)target.width=w
  if(target.height!==h)target.height=h
  display.putImageData(pixels,0,0)
  box.classList.toggle('zoomed',zoom>1)
  for(const el of [target,still]){
   if(el.style.width!==width+'px')el.style.width=width+'px'
   if(el.style.height!==height+'px')el.style.height=height+'px'
  }
  target.style.visibility='visible'
  still.hidden=true
  last=time
  update(time,w,h)
  if(video.paused)snapshot(version)
  if(!supported&&!video.paused)poll()
 }
 let polling=false
 function poll(){
  if(polling)return
  polling=true
  requestAnimationFrame(()=>{
   polling=false
   if(video.paused||document.hidden)return
   if(video.currentTime!==last)invalidate()
   else poll()
  })
 }
 new ResizeObserver(invalidate).observe(box)
 for(const event of ['loadeddata','seeked','playing','resize']){
  video.addEventListener(event,()=>{invalidate();follow()})
 }
 for(const event of ['pause','emptied','seeking','ended'])video.addEventListener(event,stop)
 document.addEventListener('visibilitychange',()=>{stop();follow()})
 target.addEventListener('contextrestored',invalidate)
 window.addEventListener('resize',invalidate)
 return invalidate
}
export async function post(key,path,body){
 const r=await fetch('/'+path,{method:'POST',headers:{'X-Studio':key},body})
 if(!r.ok)throw Error(await r.text())
 return r
}
if(typeof document==='undefined')onmessage=async({data:[key,args,s]})=>{
 try{
 const [w,h,f]=args,src=new OffscreenCanvas(w,h),dst=new OffscreenCanvas(w,h),draw=renderer(dst)
 await post(key,'start',JSON.stringify(args))
 for(let i=0;;i++){
 const buf=await (await post(key,'next')).arrayBuffer()
 if(!buf.byteLength)break
 src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf),w,h),0,0)
 draw(src,w,h,(args[6]||0)+i/f,s)
 await post(key,'frame',dst.getContext('2d').getImageData(0,0,w,h).data)
 postMessage(i+1)
 }
 postMessage(await (await post(key,'finish')).text())
 }catch(e){postMessage('Error · '+e.message)}
}
