import {$,$$,btn,icon,ib,esc,tag,pad,pct,clock,fmt,date,save,db,modal,act,ask,toast,download,go} from './core.js'
import {mountReportCoach} from './coach.js'
import {benchName,benchNote,enterLab,benchHint} from './benchPicker.js'
import {labFile} from './portable.js'
import {labs} from './course.js'
import {chart} from './plot.js'
import {companion} from './quiz.js'
import {references} from './library.js'
import {worksheet} from './worksheet.js'
import {demoFor,relevantStep} from './tours.js'
import makers from './makers.js'
export function recordTable(p,rows,{reverse=false,edit=false,exam=false}={}){
 if(!rows.length)return '<div class="empty dashed">还没有数据。调整仪器后，点「记录读数」或按 R。</div>'
 let indexes=rows.map((_,i)=>i)
 if(reverse)indexes.reverse()
 return '<div class="scrollTable"><table><thead><tr><th>#</th>'+p.columns.map(v=>'<th>'+esc(v)+'</th>').join('')+(edit?'<th></th>':'')+'</tr></thead><tbody>'+indexes.map(i=>{
  const r=rows[i]
  const bad=!exam&&(!r.valid||!r.accurate)
  return '<tr class="'+(bad?'warn':'')+'"><td>'+(r.example?'<small>示范</small>':'')+(!exam?btn(i+1,'restore:'+i,'cellink'):(i+1))+'</td>'+r.v.map((v,j)=>'<td>'+esc(v??'—')+(!exam&&!r.accurate&&r.ref&&v!==r.ref[j]?'<small>原示数 '+esc(r.ref[j]??'无')+'</small>':'')+'</td>').join('')+(edit?'<td>'+ib('删除此行','delete:'+i,'Trash2')+'</td>':'')+'</tr>'+(bad?'<tr class="warn"><td colspan="'+(p.columns.length+(edit?2:1))+'">'+esc(!r.valid?r.issues?.[0]||'未达到记录条件':'读数不符，请核对量程和单位。')+'</td></tr>':'')
 }).join('')+'</tbody></table></div>'
}
export function exportRows(lab,p,rows){
 if(!rows.length)return toast('请先记录测量数据。')
 const csv=[['序号','时刻 / s',...p.columns,'满足记录条件','读数核对','异常说明'],...rows.map((r,i)=>[i+1,r.t,...r.v,r.valid?'是':'否',r.accurate?'一致':'待查',r.issues.join('。')])]
 download(lab.name+benchNote(rows[0]?.s?.bench)+'-原始数据.csv','\ufeff'+csv.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
export function showLabReport(el,stamp){
 const r=db.attempts.find(x=>x.at===+stamp)
 if(!r){el.innerHTML='<div class="empty">没有找到该次记录。<a href="#review">查看复盘本</a></div>';return}
 const {id,vi,ti,rows}=r,a=labs[id],p=makers[id](vi,ti,r.profile),result=p.analyze(rows)
 const demo=demoFor(id,vi,ti,r.profile?makers[id](vi,ti):p),weak=relevantStep(p,demo,r.checks,rows)
 const misses=r.checks.filter(c=>!c[2]),bad=rows.filter(q=>!q.valid||!q.accurate),modes=['引导练习','独立操作','模拟考试','强化训练']
 const problems=[...new Set([...bad.flatMap(a=>a.issues),...r.issues,...(!rows.length?['没有提交测量记录。']:[]),...(bad.some(a=>!a.accurate)?['至少一行抄录数据与仪器示数不符，核对单位、探头倍率和读数位数。']:[])])]
 el.innerHTML='<div class="heading"><div><div class="over">'+modes[r.mode]+(r.assisted?' · 含示范或恢复现场，未计入最佳成绩':'')+'　/　'+date(r.at)+(r.expired?'　已到时':'')+'</div><h1>'+a.name+' · 实验复盘</h1><p>'+esc(r.variant)+benchNote(r.s?.bench)+'　/　'+esc(r.title)+'　/　操作 '+clock(r.elapsed)+'</p></div><div class="row wrap">'+(r.sheet?btn('回整卷复盘','sheetReview','soft','FileText'):'')+(r.ticket&&db.papers.some(s=>s.start===r.ticket&&s.pair)?btn('两场成绩','round','soft','ClipboardCheck'):'')+btn('操作回放','replay','soft','History')+btn('同题重考','redo','','RotateCcw')+btn('针对性强化','train','primary','Target')+'</div></div>'+
 (r.sheet?'<p class="callout">以下是完整实验的技能诊断。卷面仅按试题要求评分，请以整卷复盘为准。</p>':'')+'<section class="panel reportscore"><div class="score"><b>'+r.score+'</b> / 100</div>'+['操作检查','记录质量','数值结论'].map((n,i)=>'<div><small>'+n+'</small><strong>'+r.marks[i]+' / '+[60,20,20][i]+'</strong></div>').join('')+'<div><small>合格数据</small><strong>'+(rows.length-bad.length)+' / '+rows.length+' 行</strong></div></section>'+
 '<section class="twocol"><div class="stack"><article class="panel"><div class="row between"><h2>操作检查</h2>'+tag(misses.length?misses.length+' 项待练':'全部达标',misses.length?'amber':'')+'</div><p class="sub">'+esc(p.goal)+'</p>'+((misses.length||bad.length||r.marks[2]!==20)?'<section class="assist"><b>建议重练　'+esc(demo.steps[weak].title)+'</b><p>'+esc(demo.steps[weak].text)+'</p>'+btn('看示范并接手练习','train','soft','Play')+'</section>':'')+'<div class="stack">'+r.checks.map(([t,h,ok])=>'<div class="criterion '+(ok?'pass':'miss')+'">'+icon(ok?'CircleCheck':'TriangleAlert')+'<div><b>'+esc(t)+'</b>'+(!ok?'<p>'+esc(h)+'</p>':'')+'</div></div>').join('')+'</div><div class="row wrap mtop">'+btn('复习公式','ref','','BookOpen')+(__COURSE_PACK__?btn('练相关笔试','quiz','','BookOpen'):'') +btn('练习读数','read','','Crosshair')+btn('恢复结束现场','state','soft','History')+'</div></article>'+
 '<article class="panel"><h2>排查记录</h2>'+(problems.length?problems.map(t=>'<p class="callout">'+icon('Info')+esc(t)+'</p>').join(''):'<p>记录和最终状态没有附加告警。请继续核对有效数字和计算过程。</p>')+'<details><summary>操作时间线 · 最近 '+r.log.length+' 步</summary><div class="timeline">'+r.log.map((e,i)=>'<div><time>'+clock(e.t)+'</time>'+(e.s?'<button class="traceLink" data-act="replay:'+i+'">'+esc(e.text)+'</button>':'<span>'+esc(e.text)+'</span>')+'</div>').join('')+'</div></details></article></div>'+
 '<div class="stack"><article class="panel"><div class="row between wrap"><h2>计算与作图</h2>'+btn('打开工作纸','sheet','soft','Calculator')+'</div><p class="sub">'+esc(result.label)+'</p><div class="answerpair"><span>你的结果<b>'+esc(r.answer||'未填写')+'</b></span><span>按有效数据计算<b>'+(Number.isFinite(result.result)?fmt(result.result,7):'测点不足')+'</b></span></div>'+chart(result.plot)+'<p class="pre">'+esc(result.text)+'</p><details><summary>原理与误差</summary><p>'+esc(p.theory)+'</p><p>'+(r.s?.bench?benchHint(id):'')+esc(p.limitations)+'</p></details>'+(r.note?'<h3>你的笔记</h3><p class="pre">'+esc(r.note)+'</p>':'')+'</article>'+
 '<article class="panel"><div class="row between wrap"><h2>原始数据</h2><div class="row wrap">'+btn('导出 CSV','csv','plain','Download')+btn('下载实验报告','file','soft','Printer')+'</div></div><p class="sub">点行号恢复当时的仪器与接线，重新观察。原记录保持不变。</p>'+recordTable(p,rows)+'</article></div></section><p class="footnote">按练习规则计分。操作项等权，记录按合格行比例计算，结论依据有效数据计算。缺少可计算结果或操作检查未全通过时，记录和结论各至多 10 分。手写过程与笔记请自行核对。</p>'
 if(r.coach)mountReportCoach(el,r)
 return act(el,async action=>{
  const [what,index]=action.split(':')
  if(what==='sheetReview')return go('sheet/'+r.sheet)
  if(what==='round')return go('round/'+r.ticket)
  if(what==='replay')return go('replay/'+r.at+(index?'/'+index:''))
  if(what==='redo'){
   const k=[id,vi,ti,2].join('/')
   if(db.drafts[k]&&!await ask('已有一场未交卷的实操','此任务在'+benchName(db.drafts[k].s.bench)+'还有一份未交卷的实操。交卷后可以从本次复盘重考原台号。','继续未交卷实操'))return
   return enterLab(k,p,r.s?.bench||0)
  }
  if(what==='train')return go('demo/'+[id,vi,ti,weak,3].join('/'))
  if(what==='csv')return exportRows(a,p,rows)
  if(what==='file')return labFile(a,p,r,misses.length||bad.length||r.marks[2]!==20?demo.steps[weak]:null)
  if(what==='sheet'){if(r.worksheet?.exam)r.worksheet.exam=false;return worksheet(p,rows,r,false)}
  if(what==='quiz')return companion([id,vi,ti].join('/'),p.tasks[ti])
  if(what==='read')return go('reading/'+id)
  if(what==='ref')return references(id)
  if(what==='state'||what==='restore'){
   const k=[id,vi,ti,3].join('/')
   if(db.drafts[k]&&!await ask('恢复到强化训练？','将替换同一任务现有的强化训练草稿。','恢复'))return
   const snap=what==='restore'?rows[+index].s:r.s
   db.drafts[k]={assisted:true,date:Date.now(),s:structuredClone(snap),rows:structuredClone(what==='restore'?rows.slice(0,+index):rows).map(row=>{delete row.step;return row}),log:[],answer:'',note:'',elapsed:0,issues:{},manual:null,undo:[],seen:[]}
   save(true);go('lab/'+k)
  }
 })
}

