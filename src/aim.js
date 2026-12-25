import * as T from 'three'
import {clamp} from './physics.js'
const vec=()=>new T.Vector3()
function visible(obj){
 for(let n=obj;n;n=n.parent)if(!n.visible)return false
 return true
}
export function pickPart(k,key,isPort=false){
 if(!key)return null
 const plug=k.ports[key]?.obj
 if(isPort&&plug)return plug
 const state=k.latest()||{}
 const aliases=['range','wave'].includes(key)?key+'Pick'+state[key]:''
 if(key==='eyeShift'&&k.screens[1])return k.screens[1].mesh
 if(key==='set'&&('tempRaise' in state||k.hits.some(m=>m.userData.interaction?.key==='tempRaise')))key='tempRaise'
 if(key==='volts'&&'up' in state)key='up'
 if(key==='cursor'&&'left' in state)key='left'
 if(key==='offset'&&'item' in state&&state.item!==3)key='item'
 if(['f','bias','ret','u'].includes(key)&&'up' in state&&'sel' in state)key=['f','bias','ret','u'][state.sel]===key?'up':'sel'
 let first,primary
 for(const m of k.hits){
  const info=m.userData.interaction
  if(info?.kind!=='control'||(info.key!==key&&info.key!==aliases))continue
  first??=m
  if(!visible(m))continue
  if(key==='mass'&&m.userData.loadIndex!=null&&m.userData.loadIndex!==7)continue
  if(aliases&&info.key===aliases)return m
  if(!aliases||m.children.length||m.isMesh)return m
  primary??=m
 }
 return primary||plug||first
}
// A rear port, an inclined dial or a knob below an overhang may face away
// from the nominal +Z of its parent. Test the line of sight before travelling.
export function aimAt(object,root){
 const box=new T.Box3().setFromObject(object),center=box.getCenter(vec())
 if(box.isEmpty())center.copy(object.getWorldPosition(vec()))
 const extent=box.getSize(vec())
 const dist=clamp(extent.length()*2.55,185,1020)
 const direction=new T.Vector3(0,0,1).transformDirection(object.matrixWorld)
 if(object.userData.flatOnDesk)direction.set(-.13,1,.38)
 else if(direction.y<-.28)direction.set(0,.24,1)
 direction.y+=.12;direction.normalize()
 if(Math.abs(direction.y)>.997){direction.z=.13;direction.normalize()}
 const choices=[direction,...[[0,.16,1],[0,.86,1],[0,1,.15],[.6,.4,1],[-.6,.4,1],[1,.3,.16],[-1,.3,.16],[0,.39,-1],[1,.6,-.5],[-1,.6,-.5]].map(p=>new T.Vector3(...p).normalize())]
 const ray=new T.Raycaster()
 function seen(eye,target){
  ray.set(eye,target.clone().sub(eye).normalize())
  ray.far=eye.distanceTo(target)+extent.length()*.6
  for(const hit of ray.intersectObject(root,true)){
   if(!visible(hit.object))continue
   for(let a=hit.object;a;a=a.parent){
    if(a===object)return true
    if(a.userData.interaction)return false
   }
   if(!hit.object.material?.transparent)return false
  }
  return false
 }
 const targets=[center,object.getWorldPosition(vec())]
 if(Math.max(extent.x,extent.y,extent.z)>28){
  for(const [x,y,z] of [[0,.33,0],[0,-.33,0],[.33,0,0],[-.33,0,0],[0,0,.33],[0,0,-.33]]){
   targets.push(center.clone().add(new T.Vector3(x*extent.x,y*extent.y,z*extent.z)))
  }
 }
 if(!box.isEmpty()&&visible(object)){
  const eye=center.clone(),right=vec(),up=vec()
  const offset=clamp(Math.min(...extent.toArray().filter(n=>n>1))*.13,1,4.5)
  let fallback
  for(const target of targets)for(const dir of choices){
   eye.copy(target).addScaledVector(dir,dist)
   if(eye.y<=6||!seen(eye,target))continue
   fallback??=[eye.clone(),target]
   right.set(dir.z,0,-dir.x).normalize().multiplyScalar(offset)
   up.crossVectors(dir,right)
   const edge=target.clone()
   if([right,up].every(v=>seen(eye,edge.copy(target).add(v))&&seen(eye,edge.copy(target).sub(v))))return [eye,target]
  }
  if(fallback)return fallback
 }
 return [center.clone().addScaledVector(direction,dist),center]
}

