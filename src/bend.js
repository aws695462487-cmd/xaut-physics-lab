import {Plane,Vector3} from 'three'
import {clamp} from './physics.js'

// A bend is a material coordinate and its displacement from the natural lay.
// Keep it separate from circuit connectivity and discard only reconnected leads.
export function validBends(s){
 return s.bends==null||Array.isArray(s.bends)&&s.bends.length===s.wires.length&&s.bends.every(b=>b==null||
  Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]>=.1&&b[0]<=.9&&b.slice(1).every(d=>Math.abs(d)<=260))
}
export function matchBends(s,next){
 if(!s.bends)return
 const bends=next.map(pair=>s.bends[s.wires.indexOf(pair)]||null)
 if(bends.some(Boolean))s.bends=bends
 else delete s.bends
}
export function bendPath(curve,bend){
 const [at,x,y,z]=bend
 const base=curve.points,dist=[0]
 for(let i=1;i<base.length;i++)dist.push(dist.at(-1)+base[i].distanceTo(base[i-1]))
 return base.map((p,j)=>{
  if(j<2||j>=base.length-2)return p.clone()
  const u=dist[j]/(dist.at(-1)||1)
  const w=u<=at?u/at:(1-u)/(1-at)
  const k=w*w*(3-2*w)
  return new Vector3(p.x+x*k,Math.max(3.2,p.y+y*k),p.z+z*k)
 })
}
export function grabCable(group,hit,camera){
 const {rest,line}=group.userData,curve=line.geometry.parameters.path
 let min=Infinity,at=.5
 for(let i=10;i<=90;i++){
  const d=hit.point.distanceToSquared(curve.getPointAt(i*.01))
  if(d<min){min=d;at=+(i*.01).toFixed(2)}
 }
 const start=curve.getPointAt(at)
 const plane=new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()),hit.point)
 const diff=rest.getPointAt(at).sub(start).add(hit.point)
 const slack=clamp(rest.getLength()*.36,32,240)*Math.sqrt(4*at*(1-at))
 return ray=>{
  const v=ray.intersectPlane(plane,new Vector3())
  if(!v)return
  const delta=v.sub(diff).clampLength(0,slack)
  return [at,...delta.toArray().map(n=>Math.round(n*10)/10)]
 }
}
export function settleBend(bend){
 const [at,x,y,z]=bend
 // Approximate the small drop after releasing a lifted section. Table and casing
 // collisions are resolved again when the final trajectory is built.
 return [at,x,y>0?Math.round(y*7.6)/10:y,z]
}
