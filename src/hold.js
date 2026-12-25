// A tap still goes through the regular click path. One continuous press forms one undo step.
export function autoPress(pulse,alive){
 const start=performance.now()
 let timeout,fired=false,stopped=false
 function stop(){stopped=true;clearTimeout(timeout);return fired}
 function step(){
  if(stopped||document.hidden||document.querySelector('dialog[open]')||!alive())return stop()
  const elapsed=performance.now()-start
  pulse(elapsed,!fired)
  fired=true
  if(!stopped)timeout=setTimeout(step,elapsed>1200?60:104)
 }
 timeout=setTimeout(step,420)
 return stop
}
export function holdPanel(el,keys,repeat){
 const ctl=new AbortController()
 let press=null,suppress=null
 function release(e){
  if(!press||e.pointerId!=null&&press.pid!==e.pointerId)return
  if(press.stop())suppress=press.button
  press=null
 }
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0||press)return
  suppress=null
  const button=e.target.closest('button[data-act]')
  if(!button||button.disabled)return
  const [act,key]=button.dataset.act.split(':')
  if(!((act==='push'&&keys.includes(key))||act==='inc'||act==='dec'))return
  button.setPointerCapture(e.pointerId)
  const stop=autoPress((ms,first)=>repeat(key,ms,first,act==='dec'?-1:1),()=>button.isConnected&&button.hasPointerCapture(e.pointerId))
  press={button,stop,pid:e.pointerId}
 },{signal:ctl.signal})
 for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,release,{signal:ctl.signal})
 window.addEventListener('blur',release,{signal:ctl.signal})
 el.addEventListener('click',e=>{
  if(suppress&&e.detail&&suppress.contains(e.target)){e.stopImmediatePropagation();e.preventDefault()}
  suppress=null
 },{capture:true,signal:ctl.signal})
 return ()=>{press?.stop();ctl.abort()}
}
