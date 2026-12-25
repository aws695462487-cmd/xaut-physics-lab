import {clamp} from './physics.js'
// Measurement film for a 10 by 8 division CRT. It sees only pointer coordinates.
export function scopeRuler(canvas,bar,refresh,exam){
 const controller=new AbortController(),signal=controller.signal
 const pairs=[2.5,7.5,2,6]
 let enabled=false,index=0,drag=null
 const horizontal=i=>i>=2
 const size=i=>horizontal(i)?8:10
 const limits=[10,10,8,8]
 const dp=x=>Math.abs(x).toFixed(2)
 function read(){
  bar.innerHTML=exam?'<span>辅助线已开启　·　请自行数格</span>':
  '<span>ΔX <strong>'+dp(pairs[1]-pairs[0])+'</strong> 格</span><span>ΔY <strong>'+dp(pairs[3]-pairs[2])+'</strong> 格</span>'
  bar.title='拖动虚线。用方向键微调，按住 Shift 移动 0.01 格。'
 }
 function show(on){
  enabled=on;bar.hidden=!on
  canvas.tabIndex=on?0:-1
  if(!on){drag=null;return}
  read()
 }
 function move(i,value){
  pairs[i]=clamp(Math.round(value*100)/100,0,limits[i]);read();refresh()
 }
 function at(e){
  const b=canvas.getBoundingClientRect()
  const factor=Math.min(b.width/canvas.width,b.height/canvas.height)
  const w=canvas.width*factor,h=canvas.height*factor
  return [(e.clientX-b.x-b.width/2)*10/w+5,(e.clientY-b.y-b.height/2)*8/h+4]
 }
 function closest(xy){
  let best=0,dist=Infinity
  for(let i=0;i<4;i++){
   const gap=Math.abs(pairs[i]-xy[Number(horizontal(i))])
   if(gap<dist){best=i;dist=gap}
  }
  return best
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!enabled||e.button!==0||drag)return
  const pt=at(e)
  if(pt[0]<0||pt[0]>10||pt[1]<0||pt[1]>8)return
  index=closest(pt);drag=e.pointerId
  canvas.setPointerCapture(drag)
  canvas.focus({preventScroll:true})
  move(index,pt[Number(horizontal(index))])
 },{signal})
 canvas.addEventListener('pointermove',e=>{
  if(!enabled)return
  const pt=at(e),i=drag==null?closest(pt):index
  canvas.style.cursor=horizontal(i)?'ns-resize':'ew-resize'
  if(drag===e.pointerId)move(i,pt[Number(horizontal(i))])
 },{signal})
 for(const name of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(name,e=>{if(drag===e.pointerId)drag=null},{signal})
 canvas.addEventListener('keydown',e=>{
  if(!enabled||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  const d=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
  if(horizontal(index)!==['ArrowUp','ArrowDown'].includes(e.key)){index=(index+2)%4;refresh();return}
  move(index,pairs[index]+(e.shiftKey?.01:.05)*d)
 },{signal})
 function draw(c){
  if(!enabled)return
  const {width:W,height:H}=canvas
  const u=W/850
  c.save()
  for(let i=0;i<4;i++){
   const horiz=horizontal(i),h=horiz?W:H,d=horiz?H:W
   const color=horiz?'#bcf6ff':'#ffd88d',s=pairs[i]*d/size(i)
   c.beginPath();c.moveTo(horiz?0:s,horiz?s:0);c.lineTo(horiz?h:s,horiz?s:h)
   c.setLineDash([11*u,6*u]);c.lineWidth=(index===i?5:4)*u;c.strokeStyle='#0429329f';c.stroke()
   c.strokeStyle=color;c.lineWidth=(index===i?2.8:1.8)*u;c.stroke();c.setLineDash([])
   const x=horiz?W-24*u:clamp(s,22*u,W-22*u),y=horiz?clamp(s,22*u,H-22*u):24*u
   c.beginPath();c.arc(x,y,17*u,0,Math.PI*2);c.fillStyle=color;c.fill()
   if(i===index){c.strokeStyle='#fff';c.lineWidth=3*u;c.stroke()}
   c.textAlign='center';c.textBaseline='middle';c.font='bold '+(21*u)+'px Arial';c.fillStyle='#122e36'
   c.fillText('ABCD'[i],x,y+1.2*u)
  }
  c.restore()
 }
 return {draw,show,destroy(){controller.abort()}}
}
