import {scopeRuler} from './scopeRuler.js'
import {$,btn,ib,icon,clock} from './core.js'
import {digitalLens} from './digitalLens.js'
import {clamp} from './physics.js'
export const lensHtml=()=>'<div id="tip" hidden></div><div class="lens" hidden><div class="row between"><span class="lensTitle"></span><span class="row tight">'+ib('辅助线与量格','ruler','Ruler')+ib('切换视窗','nextscreen','SwitchCamera')+ib('放大或还原','biglens','Maximize')+ib('关闭视窗','hide','X')+'</span>'+'</div><div class="lensSample" hidden></div><canvas></canvas><div class="rulerInfo" hidden></div></div>'
export function watchScreen(el,stage,id,vi,onEye=null,exam=false){
 const $l=q=>$(q,el)
 const digital=digitalLens(stage.k,id,vi),windows=[...stage.k.screens]
 const bankId=windows.length
 if(digital)windows.push(digital)
 let focusScreen=-1,frozen=false,stills=null,sampleTime=0,measuring=false
 const crt=[7,17,28].includes(id)
 const glass=$l('.lens canvas'),scaleButton=$l('[data-act=ruler]')
 const gauge=scopeRuler(glass,$l('.rulerInfo'),()=>draw(true),exam)
 const stamp=$l('.lensSample')
 function draw(force=false){
  if(focusScreen<0||frozen&&!force)return
  const viewed=windows[focusScreen]
  if(!frozen)viewed.update?.()
  const c=glass.getContext('2d')
  c.clearRect(0,0,glass.width,glass.height)
  c.drawImage(frozen?stills[focusScreen]:viewed.canvas,0,0)
  gauge.draw(c)
 }
 function capture(t,render){
  stills=null;frozen=false;sampleTime=t
  if(render&&displays.length){
   render(()=>{
    stills=windows.map(w=>{
     w.update?.()
     const img=document.createElement('canvas')
     img.width=w.canvas.width;img.height=w.canvas.height
     img.getContext('2d').drawImage(w.canvas,0,0)
     return img
    })
   })
   frozen=focusScreen>=0&&!!stills
  }
  viewScreen(focusScreen)
 }
 function viewScreen(j){
  if(j===-2)j=bankId
  const lens=$l('.lens'),e=windows[j]
  focusScreen=e?j:-1;lens.hidden=!e
  if(e){
   e.update?.()
   const c=$l('.lens canvas');c.width=e.canvas.width;c.height=e.canvas.height
   const parallax=!!onEye&&id===1&&j===1&&!frozen
   scaleButton.hidden=!crt||j!==0
   const guides=measuring&&!scaleButton.hidden
   scaleButton.setAttribute('aria-pressed',String(guides))
   gauge.show(guides)
   stamp.hidden=!stills
   stamp.classList.toggle('atSample',frozen)
   if(stills)stamp.innerHTML='<span>'+(frozen?'取样画面　'+clock(sampleTime):'实时画面')+'</span>'+btn(frozen?'看实时':'看取样','snapshotToggle','plain',frozen?'Play':'Camera')
   glass.title=guides?'拖动辅助线，方向键微调':parallax?'上下拖动检查视差':'双击放大或还原'
   $l('.lensTitle').textContent=parallax?'目镜 · 上下拖动眼位':screenNames[j]||'仪器视窗'
   c.style.cursor=guides?'crosshair':parallax?'ns-resize':lens.classList.contains('wideLens')?'zoom-out':'zoom-in'
   c.style.touchAction=parallax||guides?'none':'auto'
   $l('[data-act=nextscreen]').hidden=displays.length<2
   draw(true)
  }
 }
 const displays=stage.k.screens.map((q,i)=>q.mesh.userData.interaction?.kind==='screen'?i:-1).filter(i=>i>=0)
 const screenNames={1:['准星','目镜'],7:['示波器','测微鼓轮'],9:vi?['内置表','微安表']:['检流计'],17:['示波器','电压表'],23:['游标 A','游标 B',vi?'CCD 视场':'目镜'],28:['示波器'],38:['微安表','毫安表']}[id]||[]
 if(digital){displays.push(bankId);screenNames[bankId]='数码窗'}
 $l('#screens').innerHTML=displays.map((j,n)=>btn(screenNames[j]||'观察 '+(n+1),'screen:'+j,'glass','ZoomIn')).join('')
 const lens=$l('.lens'),handle=$l('.lens>.row')
 let drag
 function containLens(){
  if(lens.hidden||lens.classList.contains('wideLens')||!lens.style.left)return
  const w=$l('#stage').clientWidth,h=$l('#stage').clientHeight
  lens.style.left=clamp(lens.offsetLeft,4,w-lens.offsetWidth-4)+'px'
  lens.style.top=clamp(lens.offsetTop,4,h-lens.offsetHeight-4)+'px'
 }
 const lensObserver=new ResizeObserver(containLens)
 lensObserver.observe(lens);lensObserver.observe($l('#stage'))
 handle.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0||lens.classList.contains('wideLens'))return
  drag=[e.clientX-lens.offsetLeft,e.clientY-lens.offsetTop]
  handle.setPointerCapture(e.pointerId)
 }
 handle.onpointermove=e=>{
  if(!drag)return
  lens.style.left=(e.clientX-drag[0])+'px';lens.style.top=(e.clientY-drag[1])+'px';lens.style.right='auto'
  containLens()
 }
 handle.onpointercancel=handle.onpointerup=()=>drag=null
 function expandLens(){
  const full=lens.classList.toggle('wideLens')
  $l('[data-act=biglens]').innerHTML=icon(full?'Minimize':'Maximize')
  containLens()
 }
 glass.ondblclick=()=>{if(!crt||focusScreen!==0||!measuring)expandLens()}
 if(id===1&&onEye){
  let eye
  glass.onpointerdown=e=>{
   if(e.button!==0||frozen||focusScreen!==1||eye)return
   eye={pid:e.pointerId,y:e.clientY,value:stage.k.latest()?.eyeShift||0}
   glass.setPointerCapture(e.pointerId)
  }
  glass.onpointermove=e=>{
   if(e.pointerId!==eye?.pid||focusScreen!==1)return
   eye.value=clamp(eye.value+(eye.y-e.clientY)*(e.shiftKey?.01:.04),-3,3)
   eye.y=e.clientY
   onEye(eye.value)
  }
  glass.onpointerup=glass.onpointercancel=glass.onlostpointercapture=e=>{if(e.pointerId===eye?.pid)eye=null}
 }

 function onAction(what,k){
  if(what==='screen')viewScreen(+k)
  else if(what==='nextscreen')viewScreen(displays[(displays.indexOf(focusScreen)+1)%displays.length])
  else if(what==='biglens')expandLens()
  else if(what==='ruler'){measuring=!measuring;viewScreen(focusScreen)}
  else if(what==='snapshotToggle'&&stills){frozen=!frozen;viewScreen(focusScreen)}
  else if(what==='sampleView'&&stills){
   frozen=true
   viewScreen(focusScreen>=0?focusScreen:displays[0])
  }
  else if(what==='hide')viewScreen(-1)
  else return false
  return true
 }
 return {open:viewScreen,onAction,capture,destroy(){gauge.destroy();lensObserver.disconnect();stills=null},update:draw}
}
