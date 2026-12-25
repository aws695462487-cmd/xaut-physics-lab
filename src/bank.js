import {t1,t2} from 'course-data'
import {db,shuffled,num,clock} from './core.js'
import {labs,ids} from './course.js'
export const types={N:'计算',S:'简答',D:'作图'}
export const rawBank=[],index={}
const cnt={}
// Only questions that explicitly assess rounding require a specific final decimal place.
const rounded=new Set(['0-1','0-2','0-4','0-5','17-11','23-13','32-12','32-13'])
let lab
for(const str of [t1,t2]){
 for(const l of str.trim().split(/\r?\n/)){
  if(!l.trim())continue
  if(l[0]==='['){lab=+l.slice(1,-1);continue}
  const [type,topic,q,a,reason,source,fig]=l.split('|'),n=cnt[lab]=(cnt[lab]||100)+1
  const id=lab+'-'+n
  const split=a.split(';')
  const obj={id,lab,n,type,topic,q,a,reason,source,fig}
  if(type==='N'){
   obj.a=+split[0];obj.tol=+split[1];obj.unit=split[2]||'';obj.display=split[0]
   if(id==='17-109'||topic==='修约'||topic==='有效数字'&&split[2]!=='位')obj.places=(obj.display.split('.')[1]||'').length
  }
  if(type==='M'){obj.options=split;obj.a=0}
  if(type==='T'){obj.options=['对','错'];obj.a=a==='对'?0:1}
  if(type==='F'){obj.equivalent=split;obj.a=split[0]}
  if(type==='D'||type==='S')obj.self=true
  rawBank.push(obj);index[id]=obj
 }
}
rawBank.sort((a,b)=>a.source.localeCompare(b.source))
export const titles={...Object.fromEntries(ids.map(i=>[i,labs[i].name])),0:'误差与有效数字'}
export const byLab=id=>rawBank.filter(x=>x.lab===+id)
export const wrongList=()=>rawBank.filter(x=>db.stat[x.id]?.last===false)
export const starred=()=>rawBank.filter(x=>db.stars[x.id])
export const dueList=()=>rawBank.filter(x=>db.stat[x.id]?.due<=Date.now())
export const correctList=()=>rawBank.filter(x=>db.stat[x.id]?.last===true)
export const weakList=()=>shuffled(rawBank).sort((a,b)=>priority(b)-priority(a)).slice(0,15)
function priority(x){
 const r=db.stat[x.id]
 if(!r)return 2
 return (r.last?0:4)+(r.due<=Date.now()?2:0)+Math.min(2,r.wrong*.4)+(db.stars[x.id]?.25:0)
}
export const bundles=[
 [17,'示波器 A · 半波整流','17-101 17-102 17-103 17-104 38-103',0,0],
 [17,'示波器 B · 全波整流','17-105 17-106 17-107 17-108 17-109',0,1],
 [7,'声速 A · 驻波','7-101 7-102 7-103 32-104 38-102',1,0],
 [7,'声速 B · 相位比较','7-104 7-105 7-106 23-103 32-104',1,1],
 [23,'光栅 · 双游标','23-101 23-102 23-103 23-104 7-106',0,3],
 [9,'电桥 · 等臂平衡','9-101 9-102 9-103 9-104 1-101',0,0],
 [28,'夫兰克–赫兹 · 寻峰','28-101 28-102 28-103 28-104 28-105',0,0],
 [32,'光电效应 · 伏安曲线','32-101 32-102 32-103 32-104 32-105',1,0],
 [36,'电子和场 · 临界点','36-101 36-102 36-103 36-104 9-104',0,1],
 [38,'改装 A · 毫安表','38-101 38-102 38-103 17-108 23-104',0,0],
 [38,'改装 B · 伏特表','38-101 38-102 38-104 17-103 17-107',0,1]
].map(([id,title,str,v,t])=>({id,title,list:str.split(' '),route:[id,v,t,2].join('/')}))
export function paperList(){
 const unique=new Map(rawBank.filter(x=>x.source.startsWith('05.')).map(x=>[x.q,x.id]))
 return shuffled([...unique.values()]).slice(0,20)
}
function numericInput(x,answer){
 let s=String(answer??'').normalize('NFKC').trim().replace(/[−–]/g,'-')
 const u=String(x.unit||'').normalize('NFKC').replaceAll('−','-')
 const scale=/^10(-?\d+) (.+)$/.exec(u)
 let shift=0
 if(scale&&s.endsWith(scale[2])){
  // A full SI result with its unit, or the coefficient followed by the printed unit.
  if(s.endsWith(u)&&/\s$/.test(s.slice(0,-u.length)))s=s.slice(0,-u.length)
  else {s=s.slice(0,-scale[2].length);shift=+scale[1]}
 }else if(u&&s.endsWith(u))s=s.slice(0,-u.length)
 s=s.trim().replace(/\s*[×*]\s*10\s*\^?\s*/g,'e')
 const v=num(s)
 if(v==null)return {}
 const [m,e]=s.toLowerCase().split('e')
 return {value:v/10**shift,places:(m.split('.')[1]||'').length-Number(e||0)+shift}
}
export const numericValue=(x,answer)=>numericInput(x,answer).value??null
export function precisionHint(x,answer){
 if(x.places==null||typeof answer!=='string')return null
 const {value,places}=numericInput(x,answer)
 if(value==null||Math.abs(value-x.a)>x.tol+1e-10||places===x.places)return null
 return {title:'检查修约后的末位',text:'按题目指定的单位，结果应'+(x.places?'保留 '+x.places+' 位小数':'修约到个位')+'。末尾的零也表示精度，参考写法为 '+x.display+'。'}
}
export function judge(x,answer){
 if(answer==null||String(answer).trim()==='')return false
 if(x.options)return x.a===answer
 if(x.type==='N'){
  const v=numericValue(x,answer)
  return v!=null&&Math.abs(v-x.a)<=x.tol+1e-10&&!precisionHint(x,answer)
 }
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s。]/g,'')
 if(x.type==='F')return x.equivalent.some(v=>norm(v)===norm(String(answer)))
 return null
}
export function sources(x){
 const s=x.source
 if(s==='w')return ['题库第 1 页 · 查看回忆原图','report:'+(x.lab||17)+':-1']
 if(s.includes('.')){
  const [file,page]=s.split('.')
  return [({'05':'试卷照片','19':'考试回忆','12':'绪论练习'})[file]+' · '+file+' 第 '+page+' 页','pdf:'+file+':'+page]
 }
 if(s[0]==='r'){
  const page=+s.slice(1),a=labs[x.lab]||Object.values(labs).find(q=>q.pages.includes(page))
  return ['报告第 '+page+' 页 · 配套练习','report:'+a.id+':'+Math.max(0,a.pages.indexOf(page))]
 }
 const [id,time]=s.replace('+','').split('.')
 return ['录像 '+clock(+(time||0))+' · '+(s.endsWith('+')?'配套练习':'操作关联'),'video:'+id+':'+(time||0)]
}
export function stats(qs){
 const done=qs.filter(x=>db.stat[x.id]),right=done.filter(x=>db.stat[x.id].last===true),bad=done.filter(x=>db.stat[x.id].last===false)
 return {all:qs.length,count:done.length,ok:right.length,wrong:bad.length}
}

