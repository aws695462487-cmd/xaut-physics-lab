import makers from '../src/makers.js'
import {videos} from '../src/course.js'
import {runTour} from '../src/tourEngine.js'
import assert from 'node:assert/strict'
const groups={optics:[1,7,23],electric:[9,17,38],modern:[28,32,36]}
let good=0,bad=0,shots=0,reads=0,total=0
for(const key of process.argv[2]?[process.argv[2]]:Object.keys(groups)){
 const tour=(await import('../src/tour'+key[0].toUpperCase()+key.slice(1)+'.js')).default
 for(const id of groups[key])for(const [v] of makers[id]().variants.entries())for(const [t] of makers[id](v).tasks.entries()){
  const name=[id,v,t].join('/')
  try{
   const p=makers[id](v,t),parts=tour(id,v,t,p)
   assert(parts?.length>0,'缺步骤')
   const run=runTour(p,parts)
   assert(run.checks.every(x=>x[2]),'检查未过 '+run.checks.filter(x=>!x[2]).map(x=>x[0]).join('/'))
   assert(Number.isFinite(run.curve.result),'不能处理 '+run.curve.text)
   for(const [i,part] of parts.entries()){
    const [film,sec]=part.clip||[]
    assert(videos.some(w=>w.lab===id&&w.id===film&&w.chapters.some(c=>c[0]===sec)), '步骤 '+(i+1)+' 录像 '+film+' / '+sec)
    assert(part.title&&part.text,'文字缺失')
    assert(part.view==null||p.views?.[part.view],'视角 '+part.view)
   }
   if(!process.env.QUIET)console.log('OK',name,parts.length,'步骤',run.count,'操作',run.rows.length,'行',run.curve.result)
   good++;shots+=run.count;reads+=run.rows.length;total+=parts.length
  }catch(e){console.error('FAIL',name,e.message,e.stack?.split('\n')[1]);bad++}
 }
}
console.log({good,bad,steps:total,actions:shots,rows:reads})
if(bad)process.exitCode=1

