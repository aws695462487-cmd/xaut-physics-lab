import {fit} from './physics.js'
export const num=(label,group,min,max,step,unit='',value=0,drag=step)=>({label,group,min,max,step,unit,value,drag})
export const sel=(label,group,options,value=0)=>({label,group,options,value})
export const btn=(label,group)=>({label,group,button:true,value:0})
export const good=rows=>rows.filter(r=>r.valid&&r.accurate&&r.v.every(Number.isFinite))
export const unique=(a,i)=>[...new Map(a.map(v=>[v[i],v])).values()].sort((a,b)=>a[i]-b[i])
export const reg=p=>fit(p.map(q=>q[0]),p.map(q=>q[1]))
export function crossing(a,target=0){
 for(let i=1;i<a.length;i++){
 const [x,y]=a[i-1],[X,Y]=a[i]
 if(y!==Y&&(y-target)*(Y-target)<=0)return x+(X-x)*(target-y)/(Y-y)
 }
 return null
}
// Each prescribed net here has just two terminals. A third terminal is a
// bridge, even if every originally prescribed connection is still present.
export function inspectPairs(s,pairs){
 const connected=pairs.map(()=>false),crossed=[]
 for(const [a,b] of s.wires){
  const i=pairs.findIndex(([x,y])=>x===a&&y===b||x===b&&y===a)
  if(i<0)crossed.push([a,b])
  else connected[i]=true
 }
 return {connected,crossed,ok:!crossed.length&&connected.every(Boolean)}
}
export const circuit=(s,pairs)=>inspectPairs(s,pairs).ok
export const red='#b51d19',dark='#1b2026',blue='#174e97',green='#95ff71'
export function lamp(k,p,x,y,test,col=green,r=2){
 k.cyl(p,x,y,1,r+0.8,2,dark,'z')
 const dot=k.ball(p,x,y,2,r,dark)
 const off=dot.material,on=off.clone();on.color.set(col);on.emissive.set(col)
 return (s,o)=>dot.material=test(s,o)?on:off
}
export function ring(k,p,x,y,r,n=20){
 for(let i=0;i<=n;i++){
 const a=k.group(p,x,y,.35);a.rotation.z=2.42-4.84*i/n
 k.box(a,0,r+2,0,.45,i%5?2:4,.35,dark)
 }
}
