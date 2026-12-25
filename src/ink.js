import {$,$$,btn,ib,act} from './core.js'
const tools=[['pen','画笔','PenTool'],['red','红笔'],['ruler','直线'],['arrow','箭头'],['ellipse','椭圆'],['axes','坐标轴'],['rubber','橡皮','Eraser']]
export function inkBar(locked=false){
 return '<div class="padInk">'+(!locked?'<div class="row between"><div class="row tight wrap">'+tools.map(([id,label,icon])=>btn(label,id,'plain'+(id==='pen'?' active':''),icon)).join('')+'</div><div class="row tight">'+ib('撤销','undoInk','Undo2')+ib('重做','redoInk','Redo2')+ib('清空画板','clearInk','Trash2')+'</div></div>':'')+'<canvas width="1440" height="684" tabindex="'+(locked?'-1':'0')+'" aria-label="手绘答题区"></canvas></div>'
}
function paint(c,paths){
 c.clearRect(0,0,1440,684);c.lineCap='round';c.lineJoin='round'
 function arrow(x,y,X,Y){
  const t=Math.atan2(Y-y,X-x),l=Math.min(20,Math.hypot(Y-y,X-x)*.4)
  c.moveTo(x,y);c.lineTo(X,Y)
  for(const a of [-.48,.48]){c.moveTo(X,Y);c.lineTo(X-l*Math.cos(t+a),Y-l*Math.sin(t+a))}
 }
 for(const [m,pts] of paths){
  if(pts.length<2)continue
  const rub=m==='rubber'
  c.globalCompositeOperation=rub?'destination-out':'source-over'
  c.strokeStyle=m==='red'?'#bb4938':'#163c49'
  c.lineWidth=rub?33:4
  let [x,y,X,Y]=pts
  c.beginPath()
  if(pts.length===2){c.moveTo(x,y);c.lineTo(x+.1,y+.1)}
  else if(m==='ellipse')c.ellipse((x+X)/2,(y+Y)/2,Math.abs(X-x)/2,Math.abs(Y-y)/2,0,0,Math.PI*2)
  else if(m==='arrow')arrow(x,y,X,Y)
  else if(m==='axes'){arrow(x,y,X,y);arrow(x,y,x,Y)}
  else {c.moveTo(x,y);for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1])}
  c.stroke()
 }
}
export function inkImage(paths){
 if(!paths?.length)return ''
 const canvas=document.createElement('canvas')
 canvas.width=1440;canvas.height=684;paint(canvas.getContext('2d'),paths)
 return '<img class="inkImage" src="'+canvas.toDataURL()+'" alt="手写图形">'
}
export function mountInk(root,paths,onChange,locked){
 const canvas=$('.padInk canvas',root)
 if(!canvas)return
 const c=canvas.getContext('2d')
 let current=null,mode='pen',redo=[],pointer
 const render=()=>paint(c,paths)
 render()
 if(locked)return
 function point(e){
  const b=canvas.getBoundingClientRect()
  return [Math.round((e.clientX-b.left)*1440/b.width),Math.round((e.clientY-b.top)*684/b.height)]
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||current)return
  pointer=e.pointerId;canvas.setPointerCapture(pointer);current=[mode,point(e)];paths.push(current);redo=[]
  render()
 }
 canvas.onpointermove=e=>{
  if(!current||pointer!==e.pointerId)return
  const pt=point(e),arr=current[1]
  if(['ruler','arrow','ellipse','axes'].includes(mode)){
   if(e.shiftKey&&mode!=='axes'){
    const dx=pt[0]-arr[0],dy=pt[1]-arr[1]
    if(mode==='ellipse'){
     const side=Math.max(Math.abs(dx),Math.abs(dy))
     pt[0]=arr[0]+(dx<0?-1:1)*side;pt[1]=arr[1]+(dy<0?-1:1)*side
    }else{
     const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4,length=Math.hypot(dx,dy)
     pt[0]=Math.round(arr[0]+length*Math.cos(angle));pt[1]=Math.round(arr[1]+length*Math.sin(angle))
    }
   }
   arr.splice(2,2,...pt)
  }else if(Math.abs(arr.at(-2)-pt[0])+Math.abs(arr.at(-1)-pt[1])>2)arr.push(...pt)
  render()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId&&current){current=null;onChange()}}
 function action(a){
  if(tools.some(t=>t[0]===a)){
   mode=a;$$('.padInk button',root).forEach(x=>x.classList.toggle('active',x.dataset.act===a))
   return
  }
  if(a==='undoInk'&&paths.length)redo.push(paths.pop())
  if(a==='redoInk'&&redo.length)paths.push(redo.pop())
  if(a==='clearInk'){redo=paths.slice().reverse();paths.splice(0)}
  render();onChange()
 }
 act($('.padInk',root),action)
 canvas.onkeydown=e=>{
  if(!(e.ctrlKey||e.metaKey))return
  const k=e.key.toLowerCase()
  if(k==='z'||k==='y'){e.preventDefault();action(k==='z'&&!e.shiftKey?'undoInk':'redoInk')}
 }
}

