import {index} from './bank.js'
import {labs} from './course.js'
import makers from './makers.js'

// The first nine preserve the sequence in the photographed handouts.
// ! = retain instrument state, + = rows from the bench, * = graph, ? = written alongside action.
const specs=[
 ['17/0/6','半波整流与频率比','!17-110 !17-111 17-112'],
 ['7/1/1','相位比较法','!7-107 +?7-108 7-109 7-110'],
 ['28/0/0','自动扫描与手动寻峰','!28-106 +28-107 28-108 28-109'],
 ['23/0/3','自准直与一级衍射角','!23-105 !23-106 +?23-107 23-108'],
 ['1/0/0','标尺望远镜与密度','!1-102 1-103 1-104 1-105','空心圆柱尺寸按原题用符号列式，台上只模拟望远镜部分。'],
 ['9/1/1','箱式电桥与定标','9-105 +?9-106 +*9-107 9-108','记录类型 0 为标准箱，1 为热敏电阻。原卷只取室温点与定标点。'],
 ['36/0/1','磁控曲线与临界点','+*36-105 36-106 36-107 36-108'],
 ['32/0/0','577 nm 伏安特性','+32-106 *32-107 32-108 32-109','按原卷七个电压取点。电流按表头倍率换算后填写，单位为 μA。'],
 ['38/0/1','改装与校准电压表','38-105 !38-106 +*38-107 38-108'],
 ['17/1/0','半波与 1∶2','!17-101 !*17-102 17-103','回忆中的末道改错题缺少原数，未计入本卷。'],
 ['17/1/1','全波与 1∶3','!17-105 !*17-106 17-107 17-108 17-109'],
 ['17/0/7','全波与 3∶1','!17-114 !17-115 17-116 17-117'],
 ['7/0/0','驻波与逐差法','!7-101 +7-102 7-103'],
 ['7/1/1','相位差与声速','!7-104 +*7-105 7-106'],
 ['23/1/3','双游标读角','!23-101 !23-102 +?23-103 23-104'],
 ['9/0/0','自组等臂桥','9-101 !9-102 +9-103 9-104'],
 ['9/0/0','电桥与弹性模量','9-101 !9-102 +9-103 1-101'],
 ['28/1/0','双峰与桥路图','!28-101 +28-102 28-103 28-104','第 4 题回忆原文写作“惠更斯电桥”，本课按惠斯顿电桥作答。'],
 ['28/0/0','双峰与光电效应','!28-101 +28-102 28-103 28-105'],
 ['32/1/0','伏安曲线与逐差法','+32-101 *32-102 32-103 32-104','回忆原文的“402mm”存在单位疑误。按本台滤轮选 405 nm，记录电压与光电流。'],
 ['36/0/1','励磁电流与阳极电流','+36-101 *36-102 36-103','回忆未提供具体设定值，本台取 0.720 A、5 V。缺少原数的改错题不计入本卷。'],
 ['38/1/0','改装电流表','+*38-101 38-102 38-103','本卷选电流表改装，量程 5 mA。'],
 ['38/0/1','改装电压表','+*38-101 38-102 38-104','本卷选电压表改装，量程 5 V。'],
 ['1/0/0','望远镜与测量结果','!1-102 1-106 0-107 17-108'],
 ['7/0/1','六次测距与相位差','!7-107 +?7-108 7-111 0-108'],
 ['9/0/0','平衡测量与误差','9-105 !9-102 +9-103 17-113 0-109'],
 ['17/1/6','波形与有效数字','!17-110 !17-111 17-107 0-110 1-105'],
 ['23/0/3','狭缝与游标','!23-105 !23-102 +?23-107 7-106 0-112'],
 ['28/1/0','氩管与激发电位','!28-106 +28-107 28-110 36-110'],
 ['32/0/0','黄光与红限','+32-106 *32-107 32-110 0-102'],
 ['36/0/1','临界电流与改错','+*36-105 36-109 28-108 0-104'],
 ['38/1/1','电表与校准曲线','38-105 !38-106 +*38-107 17-117 0-101']
]
export const groups=['原卷整理','考题回忆','原题重组']
export const sets=(__COURSE_PACK__?specs:[]).map(([path,title,list,note],i)=>{
 const [id,v,t]=path.split('/').map(Number),type=i<9?0:i<23?1:2
 const items=list.split(' ').map(raw=>{
  const key=raw.replace(/^[!+*?]+/,''),q=index[key]
  if(!q)throw Error('未找到原题 '+key)
  const pin=raw.includes('!'),data=raw.includes('+'),draw=raw.includes('*')||(!pin&&!data&&q.type==='D')
  return {key,pin,data,draw,written:draw||raw.includes('?')||(!pin&&!data)}
 })
 return {path,title,id,v,t,note,items,type,number:i,code:'ABC'[type]+String(i-[0,9,23][type]+1).padStart(2,'0'),lab:labs[id].name,
  profile:items.some(x=>x.key==='32-106')?'yellow':items.some(x=>x.key==='36-105')?'magnet':''}
})
export function deskDevice(id,v,t,profile){
 return makers[id](v,t,profile)
}
export const routeFor=s=>s.route+'/'+s.start
export const sourceName=q=>q.source==='w'?'题库回忆 · 第 1 页':({'05':'试卷照片','19':'历年回忆','12':'绪论练习'})[q.source.slice(0,2)]+' · 第 '+q.source.split('.')[1]+' 页'
export const goodRows=rows=>rows.filter(r=>r.valid&&r.accurate)
export function selectedRows(key,rows){
 if(key==='9-106')return rows.filter(r=>r.v[0]===1)
 if(key==='9-107')return rows.filter(r=>r.v[0]===0)
 if(key==='7-108'||key==='7-105')return rows.filter(r=>r.v[0]===2)
 if(key==='7-102')return rows.filter(r=>r.v[0]!==0)
 return rows
}
export function pinCheck(key,s,o,c){
 const passed=i=>!!c[i]?.[2]
 if(['17-101','17-105','17-110','17-114'].includes(key))return o.valid&&!o.xy
 if(['17-102','17-106','17-111','17-115'].includes(key))return o.valid&&o.xy
 if(key==='1-102')return passed(0)&&passed(1)&&passed(2)
 if(key==='9-102')return passed(0)&&passed(1)
 if(key==='38-106')return passed(0)&&passed(1)
 if(key==='28-101'||key==='28-106')return passed(0)&&passed(1)&&(passed(2)||!!(s.run&&s.mode&&s.scope&&o.locked&&o.signal))
 if(key==='7-104')return passed(2)
 if(key==='7-101'||key==='7-107')return passed(0)&&passed(1)
 if(key==='23-101'||key==='23-105')return passed(0)
 if(key==='23-102'||key==='23-106')return passed(3)
 return false
}
export function rowCheck(key,rows){
 const a=goodRows(selectedRows(key,rows)),unique=i=>new Set(a.map(r=>r.v[i])).size
 if(key==='9-106')return a.some(r=>r.v[1]<=32)
 if(key==='9-107')return unique(1)>=5
 if(key==='9-103')return a.some(r=>r.v[0]===r.v[1])
 if(key.startsWith('23-'))return [-1,1].every(n=>a.some(r=>r.v[0]===n))
 if(key.startsWith('38-'))return [0,1,2,3,4,5].every(n=>a.some(r=>Math.abs(r.v[0]-n)<.06))
 if(key.startsWith('36-'))return unique(2)>=8
 if(key==='32-106')return [-1.5,-1,-.5,0,.5,1,1.5].every(n=>a.some(r=>Math.abs(r.v[1]-n)<.005))
 if(key.startsWith('32-'))return unique(1)>=3
 if(key.startsWith('7-'))return a.some((r,i)=>{
  const b=a.slice(i,i+6),dir=Math.sign((b[1]?.v[1]??0)-r.v[1])
  return b.length===6&&b.every(({v},j)=>v[2]===r.v[2]&&(!j||Math.abs((v[1]-b[j-1].v[1])*dir-346.1/v[2]*(v[0]===2?1:.5))<=.60))
 })
 if(key.startsWith('28-'))return unique(0)>=2
 return !!a.length
}
