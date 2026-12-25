import {modelState,adj,linked} from './physics.js'
// Replay one ordered sequence with the same controls, time constants and wiring used on the bench.
export function runTour(p,parts){
 const s=modelState(p),rows=[],frames=[],steps=[]
 let seq=0,seconds=0
 function capture(step,action,sub=1){
  frames.push({s:structuredClone(s),count:rows.length,step,action,sub,n:seq,seconds})
 }
 function requireTest(test,why){
  if(!test)throw new Error('动作 '+seq+' · '+why)
 }
 for(const [step,part] of parts.entries()){
  const start=frames.length
  capture(step,null,0)
  requireTest(part.actions?.length,'缺少步骤')
  for(const action of part.actions){
   seq++
   const [k,x,y]=action
   if(k==='$take'){
    const o=p.evaluate(s)
    requireTest(o.valid&&o.values.length===p.columns.length&&o.values.every(Number.isFinite),'采样无效 '+o.values.join()+' '+(o.issues||[]).join(' '))
    rows.push({v:[...o.values],ref:[...o.values],s:structuredClone(s),valid:true,accurate:true,t:Math.round(seconds),issues:[...o.issues||[]],example:true})
   }else if(k==='$wait'){
    requireTest(x>0&&Number.isFinite(x)&&x<=240,'等待时间')
    for(let j=0;j<Math.ceil(x/.05);j++){
     const dt=Math.min(.05,x-j*.05)
     if(dt<1e-10)break
     s.time+=dt
     p.tick?.(s,dt)
     if((j+1)%10===0 && x-(j+1)*.05>1e-7)capture(step,action,(j+1)*.05/x)
    }
   }else if(k==='$wire'||k==='$remove'){
    requireTest(p.ports[x]&&p.ports[y]&&x!==y,'端子不存在 '+x+' 与 '+y)
    const add=k==='$wire'
    requireTest(add!==linked(s,x,y),'接线状态有误 '+action.join(' '))
    const arr=add?[...s.wires,[x,y]]:s.wires.filter(([a,b])=>!(a===x&&b===y||a===y&&b===x))
    adj(s,p,'wires',arr)
   }else{
    const c=p.controls[k]
    requireTest(c&&Number.isFinite(x),'找不到控件或数值错误 '+k+' '+x)
    if(!c.button)requireTest(x>=(c.min??0)-1e-7&&x<=(c.options?c.options.length-1:c.max)+1e-7,'调节超量程 '+k+' '+x)
    adj(s,p,k,x)
   }
   seconds+=k==='$wait'?x:1
   capture(step,action)
  }
  steps.push({...part,start,end:frames.length-1})
 }
 const o=p.evaluate(s),checks=p.check(s,o,rows),curve=p.analyze(rows)
 return {s,steps,frames,rows,checks,curve,count:seq}
}

