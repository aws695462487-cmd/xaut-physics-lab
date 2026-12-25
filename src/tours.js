import optics from './tourOptics.js'
import electric from './tourElectric.js'
import modern from './tourModern.js'
import {runTour} from './tourEngine.js'
const groups={1:optics,7:optics,23:optics,9:electric,17:electric,38:electric,28:modern,32:modern,36:modern}
export const partsFor=(id,v,t,p)=>groups[id](id,v,t,p)
export const demoFor=(id,v,t,p)=>runTour(p,partsFor(id,v,t,p))
// Match a changing checklist (including per-reading counters) to the first step that achieves each criterion.
export function targets(p,run){
 const result=[]
 for(const [i,step] of run.steps.entries()){
  const f=run.frames[step.end],s=structuredClone(f.s),o=p.evaluate(s)
  const checked=p.check(s,o,run.rows.slice(0,f.count))
  checked.forEach((r,j)=>{if(r[2]&&result[j]==null)result[j]=i})
 }
 return result
}
export function relevantStep(p,run,checks,rows){
 const firstBad=rows.findIndex(r=>!r.valid||!r.accurate)
 const missing=checks.findIndex(c=>!c[2])
 const target=missing>=0?targets(p,run)[missing]:null
 if(firstBad>=0){
  const entry=run.frames.find(f=>f.count===firstBad+1)
  if(entry)return Math.min(target??Infinity,entry.step)
 }
 return target??Math.max(0,run.steps.length-1)
}
export function actionText(action,p,f){
 if(!action)return '准备操作'
 const [k,x,y]=action
 if(k==='$take')return '记录第 '+f.count+' 行'
 if(k==='$wait')return '等待仪器响应　'+Number((x*f.sub).toFixed(2))+' s'
 if(k==='$wire'||k==='$remove')return (k==='$wire'?'接入　':'拔下　')+p.ports[x]+' ↔ '+p.ports[y]
 const c=p.controls[k]
 return (c.group?c.group+' · ':'')+c.label+'　'+(c.button?'按下':c.options?c.options[f.s[k]]:f.s[k]+(c.unit?' '+c.unit:''))
}

