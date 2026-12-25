import {$,$$,act,esc,btn,ib,tag,icon,meter,options,go,db,download,pad,date,clock,shuffled} from './core.js'
import {labs,course} from './course.js'
import makers from './makers.js'
import {companion} from './quiz.js'
import {relatedQuestions} from './related.js'
export const allTasks=course.flatMap(a=>makers[a.id]().variants.flatMap((variant,v)=>makers[a.id](v).tasks.map((task,t)=>({id:a.id,v,t,variant,task,route:[a.id,v,t].join('/')}))))
const names=['引导练习','独立操作','模拟考试','强化训练']
const series=['全部','未提交','有草稿','待查漏','已模考']
function detail(item){
 const {id,v,t,route}=item
 const results=db.attempts.filter(r=>r.id===id&&r.vi===v&&r.ti===t&&!r.assisted)
 const best=Math.max(-1,db.labBest?.[route]??-1,...results.map(r=>r.score))
 const exams=Math.max(-1,db.labExamBest?.[route]??-1,...results.map(r=>r.mode===2?r.score:-1))
 const draft=names.flatMap((_,i)=>db.drafts[route+'/'+i]?[i]:[]).sort((i,j)=>(db.drafts[route+'/'+j].date||0)-(db.drafts[route+'/'+i].date||0))
 const last=results[0]
 const misses=last?[...last.checks.filter(a=>!a[2]).map(a=>a[0]),...(last.marks[1]<20?['记录质量']:[]),...(last.marks[2]<20?['结果计算']:[])]:[]
 return {...item,best,exams,draft,last,misses}
}
export function progress(el,param){
 const rows=allTasks.map(detail)
 const tests=[()=>true,q=>q.best<0,q=>!!q.draft.length,q=>!!q.misses.length,q=>q.exams>=0]
 let mode=0,id=labs[param]?+param:0,which=0
 const goal=rows.filter(q=>q.best>=0).length
 const stat=rows.filter(q=>q.exams>=0).length
 let visible
 el.innerHTML='<div class="heading"><div><div class="over">三维实验室　/　任务进度</div><h1>实操任务清单</h1><p>按设备和测量任务逐项查漏。示范接手与恢复现场的成绩单独保留。</p></div><div class="row wrap">'+btn('回实验室','exit','','ArrowLeft')+btn('导出进度','export','','Download')+'</div></div>'+
 '<section class="panel taskProgress"><div><span>已提交</span><strong>'+goal+'<small> / '+rows.length+' 组</small></strong>'+meter(goal,rows.length)+'</div><div><span>已模考</span><strong>'+stat+'<small> / '+rows.length+' 组</small></strong>'+meter(stat,rows.length)+'</div><div><span>设备布置已练</span><strong>'+new Set(rows.filter(q=>q.best>=0).map(q=>q.id+'/'+q.v)).size+'<small> / '+new Set(rows.map(q=>q.id+'/'+q.v)).size+' 种</small></strong><small>同一布置提交任一任务</small></div></section>'+
 '<div class="taskFilters"><div class="row wrap"><select id="taskLab" aria-label="筛选实验"><option value="0">全部实验</option>'+course.map(a=>'<option value="'+a.id+'" '+(id===a.id?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select><select id="taskMode" aria-label="开始任务时的练习模式">'+options(names,0)+'</select><div class="grow"></div>'+btn('从列表抽一组','random','soft','Shuffle')+'</div><div id="taskTabs" class="row wrap"></div></div>'+
 '<div id="taskCollection"></div><p class="footnote">每项的最高分包括引导、独立、模考和强化模式下的自行提交。待查漏列出最近 80 次实操中本任务最后一次丢分的项目。草稿列表仅含单项练习，已开考的联考请从模拟考试页返回。</p>'
 function line(q){
  const key=q.route
  const label=q.draft.includes(mode)?'继续'+names[mode]:names[mode]
  const cols='<div class="taskScore"><small>最高</small><b>'+(q.best<0?'—':q.best)+'</b></div><div class="taskScore"><small>模考最高</small><b>'+(q.exams<0?'—':q.exams)+'</b></div>'
  const drafts=q.draft.length?'<div class="taskDraft">'+q.draft.map(m=>btn('继续'+names[m],'start:'+key+':'+m,'plain','FileClock')).join('')+'</div>':''
  const issue=q.misses.length?'<div class="taskMiss">最近待查　'+esc(q.misses.join(' · '))+'</div>':''
  return '<div class="taskLine"><div class="taskText"><strong>'+esc(q.task)+'</strong>'+issue+drafts+'</div><div class="taskResults">'+cols+'</div><div class="taskCtas">'+(q.last?ib('最近复盘 · '+date(q.last.at),'report:'+q.last.at,'History'):'')+(__COURSE_PACK__?ib('配套笔试 '+relatedQuestions(key).length+' 题','quiz:'+key,'BookOpen'):'')+ib('分步示范','demo:'+key,'Play')+btn(label,'start:'+key+':'+mode,'soft')+'</div></div>'
 }
 function render(){
  const category=rows.filter(q=>!id||q.id===id)
  visible=category.filter(tests[which])
  $('#taskTabs').innerHTML=series.map((n,i)=>btn(n+' <small>'+category.filter(tests[i]).length+'</small>','filter:'+i,i===which?'on':'plain')).join('')
  $('[data-act="random"]',el).disabled=!visible.length
  let html=''
  for(const a of course){
   const sub=visible.filter(q=>q.id===a.id)
   if(!sub.length)continue
   const total=rows.filter(q=>q.id===a.id)
   html+='<article class="panel taskGroup"><div class="taskHeader"><img src="media/art/'+a.id+'.jpg" alt=""><div class="grow"><div class="over">实验 '+pad(a.id)+'</div><h2>'+esc(a.name)+'</h2></div><small>已交 '+total.filter(q=>q.best>=0).length+' / '+total.length+'</small></div>'
   for(const v of new Set(sub.map(q=>q.v))){
    const list=sub.filter(q=>q.v===v)
    html+='<section><h3>'+esc(list[0].variant)+'</h3>'+list.map(line).join('')+'</section>'
   }
   html+='</article>'
  }
  $('#taskCollection').innerHTML=html||'<div class="panel empty"><p>当前筛选条件下没有任务。</p>'+btn('查看全部','filter:0','soft')+'</div>'
 }
 function exportStatus(){
  const csv=[['实验号','实验','设备布置','任务','最高分','模考最高','最近提交','最近得分','最近待查','有草稿'],...rows.map(q=>[q.id,labs[q.id].name,q.variant,q.task,q.best<0?'':q.best,q.exams<0?'':q.exams,q.last?new Date(q.last.at).toLocaleString('zh-CN'):'',q.last?.score??'',q.misses.join('、'),q.draft.map(i=>names[i]).join('、')])]
  download('知衡-实操进度.csv','\ufeff'+csv.map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
 }
 $('#taskLab').onchange=e=>{id=+e.target.value;render()}
 $('#taskMode').onchange=e=>{mode=+e.target.value;render()}
 render()
 return act(el,action=>{
  const [k,v,m]=action.split(':')
  if(k==='filter'){which=+v;render()}
  if(k==='exit')go('labs')
  if(k==='report')go('report/'+v)
  if(k==='demo')go('demo/'+v+'/0/8/'+id)
  if(k==='quiz')companion(v,rows.find(q=>q.route===v).task)
  if(k==='start')go('lab/'+v+'/'+m)
  if(k==='random'&&visible.length)go('lab/'+shuffled(visible)[0].route+'/'+mode)
  if(k==='export')exportStatus()
 })
}

