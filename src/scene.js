import * as T from 'three'
import {autoPress} from './hold.js'
import {aimAt,pickPart} from './aim.js'
import {grabCable,settleBend} from './bend.js'
import {assembleCords,bendCable} from './cords.js'
import {finishInstruments} from './finish.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {room} from './room.js'
import {createKit,disposeTree} from './kit.js'
import {clamp} from './physics.js'
const vec=(a)=>new T.Vector3(...a), pos=a=>a.getWorldPosition(new T.Vector3()), mix=(a,b,t)=>a.clone().lerp(b,t)
export const cordColors=['#c9362b','#262532','#2f559b','#e49519','#296155','#742e56']
export function station(host,plugin,events={}){
 const scene=new T.Scene(),root=new T.Group(),cords=new T.Group()
 scene.add(root,cords)
 const k=createKit(root,plugin)
 const renderModel=plugin.build(k)||(()=>{})
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:!!events.capture,powerPreference:'high-performance'})
 let renderer,camera,orbit,lab,ro,tween,held,hover,selected,marked,mark,otherMark,extraMark,hoverMark,frameId,dirty=true,force=true,prevWire='',oldA=[],s,o
 const views=plugin.views||[['全景',[410,580,1550],[0,180,0]]]
 const ray=new T.Raycaster()
 const spot=new T.Vector2()
 const signal=new AbortController()
 let autoView=0,assembled=false
 const paint=()=>{dirty=true}
 // Fit the actual moving parts, in camera coordinates. Leave the foreground terminals above the toolbar.
 function fitBench(eye,target){
  root.updateMatrixWorld(true)
  const z=eye.clone().sub(target).normalize(),x=new T.Vector3().crossVectors(camera.up,z).normalize(),y=new T.Vector3().crossVectors(z,x)
  const tan=Math.tan(camera.fov*Math.PI/360),v=new T.Vector3()
  let d=eye.distanceTo(target)
  root.traverseVisible(obj=>{
   if(!obj.isMesh||!obj.geometry||!obj.castShadow)return
   const g=obj.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   const a=g.boundingBox.min,b=g.boundingBox.max
   for(let j=0;j<8;j++){
    v.set(j&1?a.x:b.x,j&2?a.y:b.y,j&4?a.z:b.z).applyMatrix4(obj.matrixWorld).sub(target)
    const X=Math.abs(v.dot(x))/camera.aspect,Y=v.dot(y)
    d=Math.max(d,v.dot(z)+Math.max(X/.923,Math.abs(Y)/(Y<0?.872:.904))/tan)
   }
  })
  return target.clone().addScaledVector(z,Math.min(orbit.maxDistance,d))
 }
 function size(){
  if(!renderer||!host.clientWidth||!host.clientHeight)return
  const w=host.clientWidth,h=host.clientHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  if(assembled&&autoView>=0)view(autoView,true)
  dirty=true
 }
 function go(a,b,instant){
  if(hover){hover=null;events.hover?.(null)}
  orbit.update()
  if(instant){
   tween=null;camera.position.copy(a);orbit.target.copy(b);orbit.update()
  } else tween={a0:camera.position.clone(),b0:orbit.target.clone(),a,b,t:performance.now()}
  paint()
 }
 function view(i=0,inst=false){
  if(!renderer)return
  const [,a,b]=views[i]||views[0]
  autoView=i
  const f=clamp(1.38/camera.aspect,1,2.8)
  const target=vec(b)
  const eye=i===0&&assembled?fitBench(vec(a),target):mix(target,vec(a),f)
  go(eye,target,inst)
 }
 function zoom(n){
  autoView=-1
  if(renderer)go(mix(orbit.target,camera.position,n),orbit.target.clone(),false)
 }
 function find(key,isPort=false){
  return pickPart(k,key,isPort)
 }
 function focus(key,isPort=false){
  const obj=typeof key==='string'?find(key,isPort):key
  if(!renderer||!obj)return
  autoView=-1
  root.updateMatrixWorld(true)
  go(...aimAt(obj,root))
 }
 function hit(e){
  const r=canvas.getBoundingClientRect()
  spot.set((e.clientX-r.left)/r.width*2-1,1-2*(e.clientY-r.top)/r.height)
  ray.setFromCamera(spot,camera)
  const hits=ray.intersectObjects([root,cords],true)
  for(const h of hits){
   let obj=h.object,vis=true,meta,owner
   while(obj){
    if(!obj.visible){vis=false;break}
    if(obj.userData.interaction&&!meta){owner=obj;meta=obj.userData.interaction}
    obj=obj.parent
   }
   if(!vis)continue
   if(meta)return {...meta,obj:owner,point:h.point}
   if(!h.object.material?.transparent)return {point:h.point}
  }
 }
 function marker(color){
  const ring=new T.Mesh(new T.TorusGeometry(1,.038,8,72),new T.MeshBasicMaterial({color,transparent:true,depthTest:false,opacity:.84}))
  ring.renderOrder=40;ring.visible=false;scene.add(ring);return ring
 }
 function indicate(m,obj){
  if(!m)return
  m.visible=!!obj
  if(obj){
   const box=new T.Box3().setFromObject(obj),b=box.getSize(new T.Vector3())
   if(box.isEmpty())m.position.copy(pos(obj));else box.getCenter(m.position)
   const dist=m.position.distanceTo(camera.position)
   const diameter=Math.max(b.x,b.y,b.z)
   const wide=diameter>dist*.115
   m.material.opacity=wide?.52:.93
   m.scale.setScalar(clamp(.61*diameter,dist*.009,dist*.043))
   m.quaternion.copy(camera.quaternion)
  }
 }
 // Project the loose end onto the plane through the jack unless it is over another jack.
 let ghost,overBench=false,wireKey,wireEnd,wireFrom,leadColor,traceA,traceB,tracked=-1
 const traceMaterial=new T.MeshStandardMaterial({color:0xffba31,emissive:0xbf5d0c,roughness:.46,metalness:.08})
 function trace(i){if(i!==tracked){tracked=i;paint()}}
 function traceCords(){
  const hit=hover?.kind==='wire'?hover.index:hover?.wire
  const index=events.readOnly||held?.move?-1:tracked>=0?tracked:hit
  const pair=s.wires[index]
  for(const [j,g] of cords.children.entries()){
   const {line,material}=g.userData
   if(line)line.material=index===j?traceMaterial:material
  }
  indicate(traceA,pair?k.ports[pair[0]]?.obj:null)
  indicate(traceB,pair?k.ports[pair[1]]?.obj:null)
 }
 function drawLead(){
  const src=held?.move&&held.hit.kind==='port'?(held.anchor||held.hit.key):selected
  if(!src||!overBench||!k.ports[src]||held&&held.hit.kind!=='port'){
   if(ghost)ghost.visible=false
   return
  }
  const from=k.ports[src],first=pos(from.obj),dir=new T.Vector3(0,0,1).transformDirection(from.obj.matrixWorld)
  const plug=first.clone().addScaledVector(dir,from.r*2.2)
  ray.setFromCamera(spot,camera)
  const pl=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),plug)
  const near=hover?.kind==='port'&&hover.key!==src?k.ports[hover.key]:null
  let end=near?pos(near.obj):ray.ray.intersectPlane(pl,new T.Vector3())
  if(!end||end.distanceTo(plug)<13){if(ghost)ghost.visible=false;return}
  end.y=Math.max(7,end.y)
  const old=s.wires[held?.replace]
  const color=old?(plugin.wireColor?.(...old)??cordColors[held.replace%cordColors.length]):cordColors[s.wires.length%cordColors.length]
  if(ghost&&wireKey===src&&leadColor===color&&end.distanceTo(wireEnd)<.45&&plug.distanceTo(wireFrom)<.45){ghost.visible=true;return}
  if(ghost){scene.remove(ghost);ghost.geometry.dispose()}
  wireKey=src;wireFrom=plug;wireEnd=end;leadColor=color
  const mid=mix(plug,end,.5),slack=Math.min(124,plug.distanceTo(end)*.18)
  mid.z+=slack;mid.y=Math.max(5,mid.y-slack)
  const points=[plug,plug.clone().addScaledVector(dir,12),mid,end]
  ghost=k.tube(scene,points.map(n=>n.toArray()),2.35,k.mat(color,.2,.46));ghost.castShadow=false
  const attr=ghost.geometry.getAttribute('position')
  for(let i=0;i<attr.count;i++)if(attr.getY(i)<1)attr.setY(i,1)
 }
 function pointerDown(e){
  tween=null
  const h=hit(e)
  if(held||e.button!==0||!h?.kind||events.readOnly&&h.kind!=='screen')return
  e.stopImmediatePropagation()
  canvas.setPointerCapture(e.pointerId)
  const eye=h.kind==='screen'&&h.index===1&&!!plugin.controls.eyeShift&&!events.readOnly
  const key=eye?'eyeShift':h.key
  const order=plugin.controls[key]?.order
  held={hit:h,x:e.clientX,y:e.clientY,value:order?order.indexOf(s[key]):s[key],delta:0,key,eye,move:false,pid:e.pointerId}
  if(h.kind==='wire'&&events.dress&&cords.children[h.index]){
   held.grab=grabCable(cords.children[h.index],h,camera)
   held.wire=s.wires[h.index]
  }
  if(h.kind==='port'&&typeof h.wire==='number'&&s.wires[h.wire]&&events.repatch&&!selected&&!e.shiftKey){
   held.replace=h.wire
   held.anchor=s.wires[h.wire].find(k=>k!==h.key)
  }
  if(h.kind==='control'&&events.repeat&&plugin.controls[key]?.button&&['up','down'].includes(key)){
   const press=held
   held.stop=autoPress((ms,first)=>{
    press.move=true
    events.repeat(key,ms,first)
    events.hover?.(h,e)
   },()=>held===press&&canvas.hasPointerCapture(press.pid))
  }
 }
 function move(e){
  overBench=true
  if(held){
   if(held.pid!==e.pointerId)return
   let {hit:h,x,y,key,eye}=held
   const dx=e.clientX-x,dy=e.clientY-y
   if(Math.abs(dx)+Math.abs(dy)>4)held.move=true
   if(!held.move)return
   if(h.kind==='control'||eye){
    const ctrl=plugin.controls[key]
    if(ctrl&&!ctrl.button){
     const per=ctrl.drag??(ctrl.options?1/34:Math.max((ctrl.max-ctrl.min)/320,ctrl.step/6))
     const delta=eye?-dy:dx-dy
     held.value=clamp(held.value+(delta-held.delta)*(eye?.04:per)*(e.shiftKey?.1:1),ctrl.min??0,ctrl.options?ctrl.options.length-1:ctrl.max)
     held.delta=delta
     events.adj?.(key,ctrl.order?ctrl.order[Math.round(held.value)]:held.value)
     events.hover?.(h,e)
    }
   }else if(h.kind==='wire'&&held.grab&&held.wire===s.wires[h.index]){
    const r=canvas.getBoundingClientRect()
    spot.set((e.clientX-r.left)/r.width*2-1,1-2*(e.clientY-r.top)/r.height)
    ray.setFromCamera(spot,camera)
    const bend=held.grab(ray.ray)
    if(bend){
     held.bend=bend;held.pending=true
     events.hover?.(null,e);canvas.style.cursor='grabbing';paint()
    }
   }else if(h.kind==='port'){
    if(held.anchor&&cords.children[held.replace])cords.children[held.replace].visible=false
    hover=hit(e)
    events.hover?.(hover?.kind?hover:h,e);paint()
   }
   return
  }
  if(!e.buttons){
   hover=hit(e)
   canvas.style.cursor=events.readOnly&&hover?.kind!=='screen'?'grab':hover?.kind==='control'?(plugin.controls[hover.key]?.button?'pointer':'ew-resize'):hover?.kind==='screen'?(hover.index===1&&plugin.controls.eyeShift&&!events.readOnly?'ns-resize':'zoom-in'):hover?.kind?'pointer':'grab'
   events.hover?.(hover?.kind?hover:null,e);paint()
  }
 }
 function up(e){
  if(!held||held.pid!==e.pointerId)return
  held.stop?.()
  const {hit:h,replace,anchor,move,bend,wire}=held,other=move?hit(e):null
  if(cords.children[replace])cords.children[replace].visible=true
  held=null
  if(bend){
   canvas.style.cursor='grab'
   prevWire=''
   if(wire===s.wires[h.index])events.dress(h.index,settleBend(bend))
  }else if(h.kind==='port'&&other?.kind==='port'&&h.key!==other.key){
   if(anchor)events.repatch?.(replace,h.key,other.key)
   else events.connect?.(h.key,other.key)
  }else if(!move)events.pick?.(h,e)
  hover=hit(e)
  events.hover?.(hover?.kind?hover:null,e)
  paint()
 }
 function cancelGesture(e={}){
  if(held&&e.pointerId!=null&&held.pid!==e.pointerId)return
  const prev=held
  held=null
  if(prev?.bend){prevWire='';canvas.style.cursor='grab'}
  if(prev)prev.stop?.()
  if(cords.children[prev?.replace])cords.children[prev.replace].visible=true
  if(prev?.pid!=null&&canvas.hasPointerCapture(prev.pid))canvas.releasePointerCapture(prev.pid)
  hover=null;events.hover?.(null,e);paint()
 }
 function hook(name,fn,capture=false){
  canvas.addEventListener(name,fn,{capture,signal:signal.signal})
 }
 if(gl){
  finishInstruments(k)
  renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.outputColorSpace=T.SRGBColorSpace
  lab=room(scene,renderer,k)
  camera=new T.PerspectiveCamera(34,1,1,15700)
  canvas.className='world';host.append(canvas)
  orbit=new OrbitControls(camera,canvas)
  orbit.minDistance=42;orbit.maxDistance=4700
  orbit.maxPolarAngle=Math.PI*.532;orbit.minPolarAngle=.04
  orbit.zoomToCursor=true;orbit.rotateSpeed=.72;orbit.zoomSpeed=1.1
  orbit.addEventListener('change',paint)
  orbit.addEventListener('start',()=>{tween=null;autoView=-1;if(hover){hover=null;events.hover?.(null)}})
  ro=new ResizeObserver(size);ro.observe(host);size();view(0,true)
  traceA=marker(0xffda71);traceB=marker(0xffda71)
  mark=marker(0xffbc45);otherMark=marker(0xffbd6e);hoverMark=marker(0xabffeb)
  hook('pointerdown',pointerDown,true);hook('pointermove',move)
  function cancel(e){if(held)cancelGesture(e)}
  hook('pointerup',up);hook('pointercancel',cancel);hook('lostpointercapture',cancel)
  window.addEventListener('blur',cancel,{signal:signal.signal})
  hook('pointerleave',e=>{overBench=false;if(!held){hover=null;events.hover?.(null,e);paint()}})
  hook('dblclick',e=>{
   const a=hit(e);if(!a?.point||a.kind)return
   const target=a.point.clone()
   autoView=-1
   go(mix(target,camera.position,.53),target)
  })
  hook('webglcontextlost',e=>{e.preventDefault();events.lost?.()})
 } else {
  host.innerHTML='<div class="nograph">当前环境未能启用 WebGL 2。请检查图形加速设置后重新打开，或使用右侧仪器面板、接线和放大视窗继续练习。</div>'
 }
 function cables(){
  const m=s.wires.filter(([a,b])=>k.ports[a]&&k.ports[b])
  const key=JSON.stringify([m,s.bends]),loc=m.flatMap(pair=>pair.map(i=>pos(k.ports[i].obj)))
  if(prevWire===key&&loc.every((v,i)=>v.distanceTo(oldA[i])<.3))return
  prevWire=key;oldA=loc
  for(const child of [...cords.children]){
   child.traverse(x=>{if(x.userData.cordGeom)x.geometry.dispose()})
   cords.remove(child)
  }
  if(m.length)assembleCords(k,plugin,m,cords,cordColors,s.bends)
 }
 let lastAnimated=-1
 function draw(state,out,hard=false,animated=true){
  s=state;o=out
  const t=s.time
  const device=hard||force||animated&&Math.abs(t-lastAnimated)>=1/25
  if(!dirty&&!tween&&!device)return
  if(device){
   renderModel(s,o,t)
   k.update(s,o,t,true)
   lastAnimated=t
  }
  if(!renderer){force=false;return}
  if(!assembled){assembled=true;if(autoView===0)view(0,true)}
  // Follow the moving telescope only while in its dedicated eyepiece view.
  if(device&&plugin.trackingView===autoView){
   const [,a,b]=views[autoView],target=vec(b),eye=mix(target,vec(a),clamp(1.38/camera.aspect,1,2.8))
   if(tween){tween.a=eye;tween.b=target}
   else {camera.position.copy(eye);orbit.target.copy(target);orbit.update()}
  }
  if(tween){
   const z=clamp((performance.now()-tween.t)/410,0,1),p=z*z*(3-2*z)
   camera.position.lerpVectors(tween.a0,tween.a,p)
   orbit.target.lerpVectors(tween.b0,tween.b,p);orbit.update()
   if(z>=1)tween=null
  }
  const clip=clamp(Math.floor(camera.position.distanceTo(orbit.target)*.012),1,28)
  if(camera.near!==clip){camera.near=clip;camera.updateProjectionMatrix()}
  root.updateMatrixWorld()
  if(hard||force||s.wires.length||cords.children.length)cables()
  if(held?.pending&&held.wire===s.wires[held.hit.index]&&cords.children[held.hit.index]){
   held.pending=false
   bendCable(cords.children[held.hit.index],held.bend)
  }
  if(!events.readOnly)drawLead()
  traceCords()
  indicate(otherMark,extraMark?find(extraMark,true):null)
  indicate(mark,find(selected||marked,!!selected));indicate(hoverMark,hover?.kind==='port'||hover?.kind==='control'?hover.obj:null)
  if(force||hard)renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  force=dirty=false
 }
 return {k,canvas,views,go:view,find,focus,draw,zoom,trace,camera,orbit,renderer,scene,cancelGesture,highlight(key,sel,extra){if(marked!==key||selected!==sel||extraMark!==extra){marked=key;selected=sel;extraMark=extra;paint()}},
  destroy(){
   held?.stop?.();held=null;signal.abort();ro?.disconnect();orbit?.dispose()
   disposeTree(scene);traceMaterial.dispose()
   if(renderer){lab.sun.shadow.dispose();lab.target.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()}
  }}
}

