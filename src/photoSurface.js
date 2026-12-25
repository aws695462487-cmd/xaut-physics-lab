import {clamp} from './physics.js'
import {$,ib,pad,esc} from './core.js'
export function photoSurface(el,n,onPoint){
 const wrap=$('.phSurface',el)
 const frame=$('.phFrame',wrap),layer=$('.phLayer',wrap),image=$('img',layer),markers=$('.phMarks',wrap)
 const scaleText=$('.phScale',wrap)
 const ctrl=new AbortController()
 let level=1,dx=0,dy=0,W,H,w,h,x0,y0,valid=false,current,focus,closed=false,keyCursor
 const points=new Map()
 const listen=(k,fn,extra={})=>frame.addEventListener(k,fn,{signal:ctrl.signal,...extra})
 function layout(){
  if(!valid)return
  W=frame.clientWidth;H=frame.clientHeight
  const factor=Math.min(W/image.naturalWidth,H/image.naturalHeight)*level
  w=image.naturalWidth*factor;h=image.naturalHeight*factor
  const x=Math.max(0,(w-W)/2),y=Math.max(0,(h-H)/2)
  dx=clamp(dx,-x,x);dy=clamp(dy,-y,y)
  x0=(W-w)/2+dx;y0=(H-h)/2+dy
  Object.assign(layer.style,{width:w+'px',height:h+'px',transform:'translate3d('+x0+'px,'+y0+'px,0)'})
  scaleText.textContent=Math.round(level*100)+'%'
  $('[data-act=plus]',wrap).disabled=level>=8
  $('[data-act=minus]',wrap).disabled=level<=1
  frame.classList.toggle('canMove',level>1)
 }
 function zoom(next,ax=W/2,ay=H/2){
  if(!valid)return
  next=clamp(next,1,8)
  const ratio=next/level
  dx=(ax-W/2)*(1-ratio)+dx*ratio
  dy=(ay-H/2)*(1-ratio)+dy*ratio
  level=next
  layout()
 }
 function home(){level=1;dx=dy=0;layout()}
 function locate(q){
  if(!q)return
  if(!valid){focus=q;return}
  const r=Math.max(w*q.rx,h*q.ry)/100/level
  level=clamp(Math.min(W,H)*.14/r,1.25,6)
  layout()
  dx=(.5-q.x*.01)*w;dy=(.5-q.y*.01)*h
  layout()
 }
 function show(p,targets=[],active=null){
  current=p
  const color=p?.ok===false?'miss':p?.ok?'hit':'aim'
  markers.innerHTML=targets.map(q=>`<div class="phTarget ${!active||active===q.key?'current':''}" style="left:${q.x}%;top:${q.y}%;width:${q.rx*2}%;height:${q.ry*2}%">${active?'<b data-ph-key="'+q.key+'">'+q.index+'</b>':''}</div>`).join('')+
   (p?.x==null?'':`<div class="phPin ${color}" style="left:${p.x}%;top:${p.y}%"><i></i></div>`)
 }
 const coords=e=>{const box=frame.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
 const movePoint=(X,Y)=>{
  if(!valid||X<x0||Y<y0||X>x0+w||Y>y0+h)return
  const px=clamp((X-x0)/w*100,0,100),py=clamp((Y-y0)/h*100,0,100)
  keyCursor={x:px,y:py};onPoint(px,py)
 }
 const dist=()=>{
  const [a,b]=Array.from(points.values())
  return {gap:Math.hypot(a.X-b.X,a.Y-b.Y),x:(a.X+b.X)/2,y:(a.Y+b.Y)/2}
 }
 let multi
 listen('pointerdown',e=>{
  if(!valid||e.button!==0)return
  const [X,Y]=coords(e)
  frame.setPointerCapture(e.pointerId)
  points.set(e.pointerId,{X,Y,left:X,top:Y,moved:points.size>0})
  if(points.size>1){for(const p of points.values())p.moved=true;multi=dist()}
 })
 listen('pointermove',e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  const [X,Y]=coords(e),sx=X-p.X,sy=Y-p.Y
  p.X=X;p.Y=Y
  if(points.size>=2){
   const z=dist();dx+=z.x-multi.x;dy+=z.y-multi.y
   zoom(level*z.gap/Math.max(1,multi.gap),z.x,z.y);multi=z;return
  }
  if(Math.hypot(X-p.left,Y-p.top)>5)p.moved=true
  if(p.moved){dx+=sx;dy+=sy;frame.classList.add('panning');layout()}
 })
 function release(e){
  const p=points.get(e.pointerId)
  if(!p)return
  points.delete(e.pointerId)
  if(!points.size)frame.classList.remove('panning')
  if(e.type==='pointerup'&&!p.moved){
   for(const badge of markers.querySelectorAll('b[data-ph-key]')){
    const b=badge.getBoundingClientRect()
    if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom){onPoint(null,null,badge.dataset.phKey);return}
   }
   movePoint(...coords(e))
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(name,release)
 listen('wheel',e=>{
  if(!valid||e.ctrlKey||e.metaKey)return
  if(e.deltaY>0&&level===1)return
  e.preventDefault();zoom(level*Math.pow(1.21,-Math.sign(e.deltaY)),...coords(e))
 },{passive:false})
 listen('keydown',e=>{
  if(!valid)return
  if(e.key==='Escape'||e.key==='0'){e.preventDefault();home();return}
  if(['-','+','='].includes(e.key)){e.preventDefault();zoom(level*(e.key==='-'?.75:1.33));return}
  const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
  if(!dir)return
  e.preventDefault()
  const pt=current?.x!=null?current:keyCursor||{x:50,y:50},step=e.shiftKey?.12:.85
  const x=clamp(pt.x+step*dir[0],0,100),y=clamp(pt.y+step*dir[1],0,100)
  keyCursor={x,y};onPoint(x,y)
  const sx=x0+x*w/100,sy=y0+y*h/100
  if(sx<10||sx>W-10||sy<10||sy>H-10){dx+=W/2-sx;dy+=H/2-sy;layout()}
 })
 const observer=new ResizeObserver(layout);observer.observe(frame)
 image.onload=()=>{
  if(closed)return
  valid=true;layout();wrap.classList.add('loaded')
  if(focus)locate(focus)
 }
 image.onerror=()=>{if(!closed)$('.phLoading',wrap).textContent='照片暂不可用，请确认已完整解压 media/photos 文件夹。'}
 image.src='media/photos/'+n+'.jpg'
 return {show,locate,home,action(a){
  if(a==='plus')zoom(level*1.45)
  else if(a==='minus')zoom(level/1.45)
  else if(a==='reset')home()
  else return false
  return true
 },destroy(){closed=true;observer.disconnect();ctrl.abort();image.onload=image.onerror=null}}
}
export const surfaceHtml=(title,browse)=>`<div class="phSurface">
 <div class="phFrame" tabindex="0" role="group" aria-label="${browse?'选择实拍中的编号':'点选照片。方向键移动准星，Enter 确认，按加减号缩放'}">
  <div class="phLoading">正在打开实拍照片…</div>
  <div class="phLayer"><img draggable="false" alt="${esc(title)}"><div class="phMarks"></div></div>
 </div>
 <div class="phTools"><span>${esc(title)}</span><div class="row tight">${ib('缩小照片','minus','Minus')}<b class="phScale">100%</b>${ib('放大照片','plus','Plus')}${ib('恢复全图','reset','Scan')}</div></div>
</div>`
