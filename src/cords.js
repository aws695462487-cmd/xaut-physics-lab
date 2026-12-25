import * as T from 'three'
import {bendPath} from './bend.js'
import {clamp} from './physics.js'
const lerp=(a,b,t)=>a.clone().lerp(b,t)
// Build obstacles in the same world space as the plug ends. Omit screws, wires and labels.
export function cableBodies(root){
 const shapes=[],size=new T.Vector3()
 root.traverseVisible(o=>{
  if(!o.isMesh||!o.castShadow||o.userData.noCables)return
  const g=o.geometry
  if(!g||g.type==='TubeGeometry'||g.type==='TorusGeometry'||g.type==='PlaneGeometry')return
  if(!g.boundingBox)g.computeBoundingBox()
  const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld)
  b.getSize(size)
  if(Math.min(size.x,size.y,size.z)<7||Math.max(size.x,size.z)<26||size.x*size.y*size.z<7600)return
  if(b.max.y<3||shapes.some(k=>k.containsBox(b)))return
  b.expandByScalar(4.6)
  shapes.push(b)
 })
 return shapes.sort((a,b)=>a.min.y-b.min.y)
}
function crosses(nodes,obstacles){
 let score=0
 for(let i=1;i<nodes.length-1;i++){
  const p=nodes[i]
  for(const b of obstacles)if(b.containsPoint(p)){
   const a=b.min,c=b.max
   score+=1+Math.min(p.x-a.x,c.x-p.x,p.z-a.z,c.z-p.z,c.y-p.y)*.12
   break
  }
 }
 return score
}
function drape(a,b,left,right,order,lift){
 const d=left.distanceTo(right),pts=[a,left]
 const u=left.clone().sub(a).normalize(),v=right.clone().sub(b).normalize()
 const topA=u.y>.6,topB=v.y>.6,top=topA||topB
 const arc=clamp(d*.12,12,72),swing=Math.sin(order*2.18+1)*Math.min(36,d*.17)
 if(topA!==topB){
  const high=topA?left:right,low=topA?right:left,dir=topA?v:u
  const approach=low.clone().addScaledVector(dir,clamp(d*.05,4,20))
  const heel=lerp(approach,high,.16)
  heel.y=Math.max(high.y+arc*.23,approach.y+11)
  heel.z=approach.z+clamp(high.z-approach.z,4,14)
  const head=lerp(high,heel,.30)
  head.y=Math.max(high.y+11,head.y+6)
  const mid=lerp(heel,head,.48);mid.x+=swing*.36
  mid.y=Math.max(head.y,heel.y)-Math.min(24,d*.05)+lift
  pts.push(...(topA?[head,mid,heel,approach]:[approach,heel,mid,head]))
 }else{
  const c1=lerp(left,right,.19),c2=lerp(left,right,.81),middle=lerp(left,right,.5)
  if(top){
   c1.y=Math.max(left.y+7,c1.y);c2.y=Math.max(right.y+7,c2.y)
   middle.y=.5*(c1.y+c2.y)-Math.min(34,d*.07)+lift
   c1.z+=.5*swing;middle.z+=swing;c2.z+=.5*swing
  }else{
   const front=u.z+v.z<0?-1:1
   c1.addScaledVector(u,16);c2.addScaledVector(v,16)
   middle.z+=front*(23+Math.abs(swing)*.48)
   c1.y=Math.max(5,left.y-arc*.38+lift*.36);c2.y=Math.max(5,right.y-arc*.38+lift*.36)
   middle.y=Math.max(4,middle.y-d*.27-14)+lift
  }
  pts.push(c1,middle,c2)
 }
 pts.push(right,b)
 return pts
}
// A light position-based pass removes intersections and rounds bends once whenever the wiring changes.
function conform(path,obstacles){
 const line=new T.CatmullRomCurve3(path),n=clamp(Math.ceil(line.getLength()/9.5),16,130)
 const nodes=line.getSpacedPoints(n)
 const origin=nodes.map(p=>p.clone()),avg=new T.Vector3()
 const bounds=new T.Box3().setFromPoints(nodes).expandByScalar(30)
 const blocks=obstacles.filter(b=>bounds.intersectsBox(b))
 for(let it=0;it<20;it++)for(let step=1;step<n;step++){
  const i=it%2===0?step:n-step
  const x=nodes[i]
  if(i>1&&i<n-1){
   avg.lerpVectors(nodes[i-1],nodes[i+1],.5)
   x.lerp(avg,.60).lerp(origin[i],.035)
  }
  x.y=Math.max(3.1,x.y)
  for(const box of blocks){
   if(!box.containsPoint(x))continue
   const a=box.min,b=box.max
   const r=[b.y-x.y,x.x-a.x,b.x-x.x,x.z-a.z,b.z-x.z]
   const face=r.indexOf(Math.min(...r))
   if(face===0)x.y=b.y+.25
   else if(face===1)x.x=a.x-.25
   else if(face===2)x.x=b.x+.25
   else if(face===3)x.z=a.z-.25
   else x.z=b.z+.25
  }
 }
 return new T.CatmullRomCurve3(nodes)
}
export function softCord(path,obstacles,idx,custom=false){
 let best=path,collisions=crosses(new T.CatmullRomCurve3(path).getSpacedPoints(56),obstacles)
 if(collisions>0&&!custom){
  for(const lift of [0,34,85,150]){
   const option=drape(path[0],path.at(-1),path[1],path.at(-2),idx,lift)
   const score=crosses(new T.CatmullRomCurve3(option).getSpacedPoints(56),obstacles)
   if(score<collisions){collisions=score;best=option}
   if(!collisions)break
  }
 }
 const curve=conform(best,obstacles)
 const count=clamp(Math.ceil(curve.getLength()/7),32,160)
 return new T.TubeGeometry(curve,count,2.28,10,false)
}

const pos=a=>a.getWorldPosition(new T.Vector3()),mix=lerp
export function bendCable(group,bend){
 const {rest,line,blocks}=group.userData
 const path=bend?conform(bendPath(rest,bend),blocks):rest
 const geom=new T.TubeGeometry(path,clamp(Math.ceil(path.getLength()/7),32,160),2.28,10,false)
 line.geometry.dispose()
 line.geometry=geom
}
export function assembleCords(k,plugin,m,cords,cordColors,bends){
  const obstacles=cableBodies(k.root),crowded={},tallies={}
  for(const pair of m)for(const key of pair) crowded[key]=(crowded[key]||0)+1
  for(let [idx,[id1,id2]] of m.entries()){
   const a=k.ports[id1],b=k.ports[id2],g=k.group(cords)
   g.userData.interaction={kind:'wire',index:idx}
   const color=plugin.wireColor?.(id1,id2)??cordColors[idx%cordColors.length]
   function plug({obj,r},key,target){
    const dir=new T.Vector3(0,0,1).transformDirection(obj.matrixWorld),base=pos(obj),n=tallies[key]||0
    tallies[key]=n+1
    const coax=!!plugin.ports?.tx||['ch1','ch2','out','sync','ext'].includes(key)&&('ch1' in k.ports)
    const end=k.group(g,...base.toArray())
    end.userData.interaction={kind:'port',key,wire:idx}
    end.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir)
    // Stackable banana plugs use side exits when a terminal carries more than one cable.
    const stack=crowded[key]>1,level=Math.min(n,4)*r*2.72
    if(stack)end.position.addScaledVector(dir,level)
    const metal=k.mat('#a5a6a4',.78,.25)
    k.cyl(end,0,0,1.70*r,r*.61,.75*r,metal,'z')
    k.cyl(end,0,0,2.91*r,r*.9,2.32*r,coax?metal:color,'z',coax?24:32)
    for(const t of [1.9,2.25,3.84])k.cyl(end,0,0,t*r,r*.97,r*.16,coax?metal:color,'z',32)
    if(stack){
     k.cyl(end,0,0,4.11*r,r*.46,r*.13,'#1f2829','z')
     const side=pos(target.obj).sub(base).projectOnPlane(dir)
     if(side.length()<.1)side.set(1,0,0)
     side.normalize()
     const shoulder=k.group(end,0,0,3.05*r)
     const local=side.clone().applyQuaternion(end.quaternion.clone().invert())
     shoulder.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),local)
     k.cyl(shoulder,0,0,1.22*r,.55*r,1.18*r,color,'z')
     const out=end.position.clone().addScaledVector(dir,3.05*r)
     return [out.clone().addScaledVector(side,1.59*r),out.clone().addScaledVector(side,3.2*r).addScaledVector(dir,1.9*r)]
    }
    k.cyl(end,0,0,4.36*r,r*.69,1.1*r,color,'z')
    for(let j=0;j<3;j++)k.cyl(end,0,0,(4.91+j*.27)*r,(.63-j*.062)*r,.34*r,color,'z',24)
    return [base.clone().addScaledVector(dir,5.42*r),base.clone().addScaledVector(dir,7*r)]
   }
   const [p,q]=plug(a,id1,b),[v,u]=plug(b,id2,a)
   const mid=mix(q,u,.5),l=q.distanceTo(u)
   let forward=Math.max(q.z,u.z)+Math.min(170,22+l*.19)+idx%4*12
   mid.y=Math.max(5,mid.y-Math.min(215,l*.32+28))
   mid.z=forward+Math.sin(idx)*10
   const left=mix(q,mid,.48),right=mix(u,mid,.48)
   left.z=right.z=forward-10
   for(const n of [left,right])n.y=Math.max(6,n.y-Math.min(35,l*.08))
   const d1=q.clone().sub(p).normalize(),d2=u.clone().sub(v).normalize()
   let route=[p,q,left,mid,right,u,v]
   const back=(d1.z<-.55||d2.z<-.55)&&Math.max(d1.z,d2.z)<.6
   if(back){
    const rear=Math.min(q.z,u.z)-44-idx%4*8
    const bend=(n,dir,other)=>{
     const m=n.clone()
     if(dir.y>.52){m.y+=14;m.z=rear+27}
     else {m.z=rear;m.y+=clamp((other.y-n.y)*.20,-28,28)}
     return m
    }
    const l=bend(q,d1,u),r=bend(u,d2,q),center=mix(l,r,.5)
    center.z=rear-10;center.y-=Math.min(34,l.distanceTo(r)*.08)
    route=[p,q,l,center,r,u,v]
   }else if(d1.y>.55&&d2.y>.55){
    const apex=mix(q,u,.5);apex.y=Math.max(q.y,u.y)+18+Math.min(70,l*.18)
    apex.z+=Math.min(36,l*.17)*Math.cos(idx)
    route=[p,q,mix(q,apex,.58),apex,mix(u,apex,.58),u,v]
   }else if(d1.y>.55||d2.y>.55){
    const top=d1.y>.55?q:u,other=d1.y>.55?u:q,pt=top.clone()
    pt.y+=12;pt.z+=Math.min(50,Math.abs(other.z-top.z)*.35+16)
    const bend=pt.clone();bend.z=forward;bend.x=mid.x
    route=d1.y>.55?[p,q,pt,bend,right,u,v]:[p,q,left,bend,pt,u,v]
   }
   const custom=plugin.route?.(id1,id2,p,q,u,v)
   const cable=new T.Mesh(softCord(custom||route,obstacles,idx,!!custom),k.mat(color,.06,.44))
   cable.castShadow=cable.receiveShadow=true
   cable.userData.cordGeom=true;g.userData.line=cable;g.userData.material=cable.material;g.add(cable)
   g.userData.rest=cable.geometry.parameters.path
   g.userData.blocks=obstacles
   if(bends?.[idx])bendCable(g,bends[idx])
  }
  return obstacles
}


