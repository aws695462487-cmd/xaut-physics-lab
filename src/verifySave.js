import {validBends} from './bend.js'
import {validClips} from './clipList.js'
import {validNeedle} from './needle.js'
import {benchOK} from './bench.js'
import {photoSaveOK} from './realPhotos.js'
import {migratePanel} from './physics.js'
import {cases} from './faults.js'
import makers from './makers.js'
import {recallIndex} from './recallOnly.js'
import {sets} from './examSet.js'
import {index} from './bank.js'
function ensure(v){if(!v)throw new Error('学习存档的数据结构不完整。')}
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
function plain(a){
 if(!obj(a))return
 for(const k of Object.keys(a))ensure(!['__proto__','constructor','prototype'].includes(k))
}
function routeValid(path){
 ensure(typeof path==='string'&&/^\d+\/\d+\/\d+\/2$/.test(path))
 const [id,v,t]=path.split('/').map(Number),make=makers[id]
 ensure(typeof make==='function'&&make().variants[v]&&make(v).tasks[t])
}
function ink(paths){
 return Array.isArray(paths)&&paths.every(v=>Array.isArray(v)&&['arrow','ellipse','axes','red','ruler','pen','rubber'].includes(v[0])&&Array.isArray(v[1])&&v[1].length>=2&&v[1].length%2===0&&v[1].every(Number.isFinite))
}
function paper(s){
 ensure(obj(s)&&Array.isArray(s.list)&&s.list.length>0&&s.list.length<=1000&&s.list.every(id=>Object.hasOwn(index,id)))
 ensure(Number.isInteger(s.i)&&s.i>=0&&s.i<s.list.length&&typeof s.title==='string'&&Number.isFinite(s.start))
 ensure([s.ans,s.marks,s.ink,s.order].every(obj))
 for(const id of s.list){
  const q=index[id]
  if(s.ink[id])ensure(ink(s.ink[id]))
  if(q.options)ensure(s.order[id]?.length===q.options.length&&s.order[id].every(j=>Number.isInteger(j)&&j>=0&&j<q.options.length))
 }
 if(s.printed!=null){
  ensure(s.printed===true&&Number.isInteger(s.bundle)&&obj(s.written))
  for(const [id,b] of Object.entries(s.written))ensure(s.list.includes(id)&&index[id].self&&typeof b==='boolean')
 }
 if(s.rubric){ensure(obj(s.rubric));for(const flags of Object.values(s.rubric))ensure(Array.isArray(flags)&&flags.every(v=>typeof v==='boolean'))}
 if(s.exam)ensure(Number.isFinite(s.end))
 if(s.pair){
  ensure(obj(s.pair)&&s.exam&&Number.isSafeInteger(s.start)&&Number.isFinite(s.pair.minutes)&&s.pair.minutes>0);routeValid(s.pair.route)
  const r=s.pair.result
  if(r)ensure([r.at,r.score,r.elapsed].every(Number.isFinite))
 }
 if(s.bundle!=null)ensure(Number.isInteger(s.bundle)&&s.bundle>=0&&s.bundle<11)
}
function lab(a,id,v,t,draft){
 if(a.coach){
  const c=a.coach
  ensure(Number.isSafeInteger(c.checked)&&c.checked>=0&&Array.isArray(c.messages)&&Array.isArray(c.pending))
  ensure([...c.pending,...c.messages].every(x=>obj(x)&&typeof x.text==='string'&&Number.isFinite(x.at)))
 }
 if(a.ticket)ensure(Number.isSafeInteger(a.ticket))
 const make=makers[id]
 ensure(typeof make==='function'&&[id,v,t].every(Number.isInteger)&&make().variants[v]&&make(v).tasks[t])
 const p=make(v,t)
 function state(s){
  ensure(obj(s)&&Array.isArray(s.wires)&&Number.isFinite(s.time))
  ensure(validNeedle(id,v,s.movement))
  ensure(s.bench==null||benchOK(s.bench))
  ensure((s.bench??0)===(a.s.bench??0))
  ensure(s.wires.every(w=>Array.isArray(w)&&w.length===2&&w.every(k=>Object.hasOwn(p.ports,k))))
  ensure(validBends(s))
  migratePanel(s,p)
  ensure(Object.keys(p.controls).every(k=>Number.isFinite(s[k])))
 }
 state(a.s)
 ensure(Array.isArray(a.rows)&&Array.isArray(a.log)&&typeof a.answer==='string')
 for(const line of a.log){
  ensure(obj(line)&&Number.isFinite(line.t)&&typeof line.text==='string')
  if(line.s)state(line.s)
  if(line.ends)ensure(Array.isArray(line.ends)&&line.ends.length===2&&line.ends.every(k=>Object.hasOwn(p.ports,k)))
  if(line.issues)ensure(Array.isArray(line.issues))
 }
 for(const r of a.rows){
  ensure(Array.isArray(r.v)&&r.v.length===p.columns.length&&r.v.every(n=>n==null||Number.isFinite(n))&&Array.isArray(r.issues))
  state(r.s)
 }
 if(draft){
  ensure(Array.isArray(a.undo)&&a.undo.every(u=>{state(u.s);return true}))
  if(a.manual){state(a.manual.s);ensure(Array.isArray(a.manual.v)&&a.manual.v.length===p.columns.length);if(a.manual.display)ensure(Array.isArray(a.manual.display)&&a.manual.display.every(x=>Array.isArray(x)&&x.length===2))}
 }else ensure(Array.isArray(a.marks)&&Array.isArray(a.checks)&&Array.isArray(a.issues)&&Number.isFinite(a.score)&&Number.isFinite(a.at))
}
export function verifySave(a){
 ensure(obj(a)&&a.version===1&&[a.stat,a.stars,a.notes,a.study,a.drafts,a.config,a.video].every(obj)&&Array.isArray(a.papers)&&Array.isArray(a.attempts))
 for(const k of [a,a.stat,a.stars,a.notes,a.study,a.drafts,a.config,a.video])plain(k)
 for(const [k,r] of Object.entries(a.stat))ensure(Object.hasOwn(index,k)&&obj(r)&&Number.isFinite(r.wrong)&&Number.isFinite(r.right))
 for(const v of Object.values(a.notes))ensure(typeof v==='string')
 for(const k of ['labTime','paperTime','speed'])if(a.config[k]!=null)ensure(Number.isFinite(a.config[k])&&a.config[k]>0)
 if(a.lastQuiz)ensure(typeof a.lastQuiz==='string'&&/^[\w-]+$/.test(a.lastQuiz))
 if(a.sheetHistory)ensure(Array.isArray(a.sheetHistory)&&a.sheetHistory.length<=45)
 for(const s of [...(a.sheetHistory||[]),...(a.sheetActive?[a.sheetActive]:[])]){
  paper(s);routeValid(s.route)
  const spec=sets.find(x=>x.code===s.code),[id,v,t]=s.route.split('/').map(Number)
  ensure(spec&&id===spec.id&&t===spec.t&&(id!==9||v===spec.v)&&s.profile===spec.profile&&spec.items.map(q=>q.key).join(',')===s.list.join(','))
  if(a.sheetActive!==s)ensure(obj(s.auto)&&Array.isArray(s.rows))
  ensure(typeof s.code==='string'&&/^[ABC][0-9]{2}$/.test(s.code)&&obj(s.pins)&&obj(s.flags)&&Number.isSafeInteger(s.start))
  for(const v of Object.values(s.pins))ensure(Array.isArray(v.readings)&&v.readings.every(z=>Array.isArray(z)&&z.length===2))
  if(s.rows)ensure(Array.isArray(s.rows)&&s.rows.every(r=>Array.isArray(r.v)))
 }
 if(a.paper)paper(a.paper)
 a.papers.forEach(paper)
 Object.values(a.study).forEach(paper)
 for(const [k,d] of Object.entries(a.drafts)){
  ensure(/^\d+\/\d+\/\d+\/(?:[0123]|2\/\d+)$/.test(k))
  if(k.split('/')[4])ensure(Number.isSafeInteger(d.ticket)&&+k.split('/')[4]===d.ticket)
  const [id,v,t]=k.split('/').map(Number)
  lab(d,id,v,t,true)
 }
 a.attempts.forEach(r=>lab(r,r.id,r.vi,r.ti,false))
 if(a.faultDrafts)for(const [k,r] of Object.entries(a.faultDrafts)){
  const c=cases[+k];ensure(!!c);lab(r,c.id,c.v,c.t,true)
 }
 for(const table of [a.labBest,a.labExamBest])if(table){
  ensure(obj(table))
  for(const [k,s] of Object.entries(table)){
   routeValid(k+'/2');ensure(Number.isFinite(s)&&s>=0&&s<=100)
  }
 }
 for(const collection of [a.corrections,a.correctionDrafts])if(collection){
  ensure(obj(collection))
  for(const [id,d] of Object.entries(collection)){
   ensure(Object.hasOwn(index,id)&&obj(d)&&d.id===id)
   ensure(Number.isFinite(d.at)&&Number.isFinite(d.from)&&[d.memo,d.why].every(k=>typeof k==='string'))
   ensure([d.revised,d.ans].every(v=>typeof v==='string'||Number.isInteger(v)))
   ensure(ink(d.ink)&&ink(d.drawing)&&Array.isArray(d.points)&&d.points.every(v=>typeof v==='boolean'))
  }
 }
 if(a.recall){
  const {session:s,scores}=a.recall
  const graded=v=>obj(v)&&typeof v.ok==='boolean'&&Number.isFinite(v.at)
  ensure(obj(scores))
  for(const [k,v] of Object.entries(scores))ensure(Object.hasOwn(recallIndex,k)&&graded(v))
  if(s){
   ensure(obj(s)&&Array.isArray(s.keys)&&s.keys.length>0&&s.keys.length<=100&&s.keys.every(k=>typeof k==='string'&&Object.hasOwn(recallIndex,k)))
   ensure(new Set(s.keys).size===s.keys.length&&typeof s.name==='string'&&typeof s.revealed==='boolean')
   ensure(Number.isFinite(s.at)&&Number.isFinite(s.elapsed)&&s.elapsed>=0)
   ensure(Array.isArray(s.answers)&&s.answers.length<=s.keys.length&&s.answers.every(v=>typeof v==='boolean'))
   if(s.lastIndex!=null)ensure(s.lastIndex>=0&&s.lastIndex===s.answers.length-1)
   if(s.previous!=null)ensure(graded(s.previous))
  }
 }
 if(a.clips!=null)ensure(validClips(a.clips))
 if(a.identify)ensure(photoSaveOK(a.identify))
 if(a.reading){
  ensure(obj(a.reading.stats)&&Array.isArray(a.reading.errors))
  for(const [k,r] of Object.entries(a.reading.stats))ensure(Number.isInteger(r.total)&&Number.isInteger(r.right))
  for(const e of a.reading.errors)ensure(['1','7','9','17','23','28','32','36','38'].includes(String(e.id))&&Number.isInteger(e.seed))
 }
 return true
}

