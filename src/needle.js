// A taut-band moving-coil head is a second-order angular oscillator with
// return spring, inertia and viscous damping. Readings below are normalized
// by full scale. The electrical network itself always sees the static burden.
import {clamp} from './physics.js'
const names={g:'检流计',a:'微安表',r:'右表头'}
const channels=(id,v)=>id===38?['r','l']:id===9?(v?['a','b']:['g','u','i']):null
const limits={g:[-1.03,1.03],a:[-1.03,1.03],b:[-1.03,1.03],r:[-.015,1.015],l:[-.015,1.015],u:[-.02,1.02],i:[-.02,1.02]}
const target=(key,o)=>({r:o.pointer,l:o.micro/100,g:o.n/25,u:o.U/15,i:o.I/.5,a:o.raw/o.full,b:o.ig/100})[key]
const cap=(key,x)=>clamp(x,...limits[key])
const epsilon=k=>k==='a'?.0016:k==='g'?.00035:.0005
const snap=x=>Math.round(x*1e6)/1e6
// Exact damped step response for the interval of a held input. A mechanical
// stop removes most kinetic energy. Independent of browser frame rate.
export function advance(key,x,v,goal,dt){
 if(dt<=0)return [x,v]
 const alpha=key==='g'?8.3:key==='a'?9.5:11.2
 const wd=key==='g'?11.8:key==='a'?12.4:13
 const y=x-goal,decay=Math.exp(-alpha*dt),cs=Math.cos(wd*dt),sn=Math.sin(wd*dt)/wd
 const to=goal+decay*(y*cs+(v+alpha*y)*sn)
 const speed=decay*(v*cs-(alpha*v+(alpha*alpha+wd*wd)*y)*sn)
 const bounded=cap(key,to)
 return [bounded,to===bounded?speed:-.08*speed]
}
export function validNeedle(id,v,head){
 if(head==null)return true
 const keys=channels(id,v)
 return !!keys&&typeof head==='object'&&!Array.isArray(head)&&Object.entries(head).every(([k,pair])=>keys.includes(k)&&Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite)&&pair[0]===cap(k,pair[0])&&Math.abs(pair[1])<100)
}
// Render the actually observed value on the instrument, in the enlarged
// capture and at the same point in the replay. Never alter the ideal out.
export function measured(id,v,t,s,o){
 const head=s.movement
 if(!head)return o
 const keys=channels(id,v)
 if(!keys)return o
 const a={...o,readings:o.readings.map(r=>r.slice()),values:o.values.slice(),issues:o.issues.slice()}
 for(const key of keys){
  if(!head[key])continue
  const x=head[key][0]
  if(key==='g'){
   a.n=x*25;a.reading=+clamp(a.n,-25,25).toFixed(2);a.values[3]=a.reading;a.bal=false
   a.readings[0][1]=(a.reading*2).toFixed(1);a.readings[1][1]=a.reading.toFixed(2)
  }
  if(key==='u'){a.U=x*15;a.readings[2][1]=a.U.toFixed(2)+' V'}
  if(key==='i'){a.I=x*.5;a.readings[3][1]=a.I.toFixed(3)+' A'}
  if(key==='b')a.ig=x*100
  if(key==='a'){
   a.raw=x*o.full;a.i=Math.round(clamp(a.raw,-o.full,o.full));a.values[2]=a.i
   a.readings[0][1]=Math.abs(a.raw)>o.full+.5?(a.raw>0?'正向':'反向')+'超量程':a.i+' μA'
  }
  if(key==='l')a.micro=x*100
  if(key==='r'){
   a.pointer=x;a.values[t===2?1:0]=+clamp(5*x,0,5).toFixed(2)
   a.readings[0][1]=x<-.002?'反偏':x>1.0024?'超过满偏':x.toFixed(3)+' mA'
  }
 }
 if(head[keys[0]]){
  a.valid=false;a.swing=true
  a.issues.unshift(names[keys[0]]+'指针还在摆动。等指针稳定后再取数，经过零点不代表已经调零。')
 }
 return a
}
export function movingCoil(id,v,t,enabled=true){
 const keys=channels(id,v)
 let previous=null
 return (s,out,ramp=false)=>{
  if(!keys)return out
  if(!enabled){delete s.movement;return out}
  const next={},step={},changed=previous?.s===s
  const dt=changed?Math.max(0,s.time-previous.time):0
  for(const key of keys){
   const goal=cap(key,target(key,out))
   const before=changed?previous.next[key]:goal
   let [x,speed]=s.movement?.[key]||[before,0]
   if(dt>0&&(x!==before||speed))[x,speed]=advance(key,x,speed,before,dt)
   // Room heating is time-compressed. Follow its slow physical drift quasi-statically,
   // but keep the free oscillation caused by a manual switch or a change of range.
   if(ramp&&out.ntc&&key==='a'&&dt>0)x=cap(key,x+goal-before)
   if(Math.abs(x-goal)>epsilon(key)||Math.abs(speed)>14*epsilon(key))step[key]=[snap(x),snap(speed)]
   next[key]=goal
  }
  previous={s,time:s.time,next}
  if(Object.keys(step).length)s.movement=step
  else delete s.movement
  return measured(id,v,t,s,out)
 }
}
