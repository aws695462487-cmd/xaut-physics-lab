import {btn,icon,esc,tag,clock,pad,date,meter,db,save,act,go,shuffled} from './core.js'
import {labs} from './course.js'
import {index,titles} from './bank.js'
import makers from './makers.js'

// 先等概率抽实验，再抽与短考时间相适应的版本和测量任务。
const pool=[
 ['1/0/0','1/0/1'],
 ['7/0/0','7/0/1','7/0/2','7/1/0','7/1/1','7/1/2'],
 ['9/0/0','9/1/0','9/2/0'],
 ['17/0/0','17/0/1','17/1/0','17/1/1'],
 ['23/0/3','23/1/3'],
 ['28/0/0','28/1/0'],
 ['32/0/0','32/1/0'],
 ['36/0/1'],
 ['38/0/0','38/0/1','38/1/0','38/1/1']
]
export function pairTicket(route){
 return {route:route||shuffled(shuffled(pool)[0])[0]+'/2',minutes:db.config.labTime||25}
}
export const pairKey=s=>s.pair.route+'/'+s.start
export const paperScore=s=>Math.round(100*s.list.filter(id=>s.marks[id]===true).length/s.list.length)
const waiting=s=>s.list.filter(id=>s.marks[id]==='wait')
export function savePair(record,ticket){
 const paper=db.papers.find(s=>s.start===ticket)
 if(!paper?.pair||paper.pair.result)return
 record.ticket=ticket
 const {at,score,elapsed,expired}=record
 paper.pair.result={at,score,elapsed,expired}
}
function detail(s){
 const [id,v,t]=s.pair.route.split('/').map(Number),bench=makers[id](v,t)
 const result=s.pair.result,draft=db.drafts[pairKey(s)]
 return {id,v,t,bench,result,draft,name:labs[id].name+' · '+bench.tasks[t], pending:waiting(s).length}
}
export function banner(){
 return '<section class="roundBanner"><div class="roundSign">'+icon('GraduationCap',26)+'</div><div class="grow"><h2>笔试与实操联考</h2><p>先答综合卷 '+(db.config.paperTime||40)+' 分钟，再抽一项实操 '+(db.config.labTime||25)+' 分钟。分场计时，交卷后对照两项成绩。</p></div>'+btn('开始整场模考','paired','primary','Play')+'</section>'
}
function historyRow(s){
 const {result,draft,pending,name}=detail(s)
 return '<div class="turn"><div class="grow"><b>'+esc(s.title)+'</b><small>'+date(s.start)+'　'+esc(name)+'</small></div><div class="turnMarks">笔试 '+paperScore(s)+(pending?'<small> 待核</small>':'')+'</div><div class="turnMarks">实操 '+(result?result.score:draft?'进行中':'待考')+'</div>'+btn(result?'两场成绩':'继续联考','route:round/'+s.start,'soft','ChevronRight')+'</div>'
}
export function roundHistory(){
 const rounds=db.papers.filter(s=>s.pair)
 if(!rounds.length)return ''
 return '<section class="panel roundHistory"><div class="row between"><h2>联考记录</h2><small>'+rounds.length+' 轮</small></div>'+rounds.slice(0,3).map(historyRow).join('')+(rounds.length>3?'<details><summary>更早的 '+(rounds.length-3)+' 轮</summary>'+rounds.slice(3).map(historyRow).join('')+'</details>':'')+'</section>'
}
export function pairedSummary(el,at,openPractice){
 const s=db.papers.find(x=>x.pair&&x.start===+at)
 if(!s){el.innerHTML='<div class="panel empty">未找到这份联考记录。<a href="#exams">返回考试中心</a></div>';return}
 const {id,v,t,bench,result,draft,pending,name}=detail(s)
 const report=result&&db.attempts.find(r=>r.at===result.at),score=paperScore(s)
 const missed=s.list.filter(id=>s.marks[id]===false),correct=s.list.filter(id=>s.marks[id]===true).length
 const written='<article class="panel"><div class="row between"><span class="over">01　笔试</span>'+tag(pending?pending+' 题待自评':'已提交',pending?'amber':'')+'</div><h2>'+esc(s.title)+'</h2><div class="score"><b>'+score+'</b> / 100</div>'+meter(score,100)+
   '<p>用时 '+clock(Math.round(s.duration/1000))+'　·　答对 '+correct+' / '+s.list.length+' 题'+(pending?'。待自评题暂未计分。':'')+'</p><div class="row wrap">'+(pending?btn('继续自评','pending','primary','SquareCheck'):'')+btn('回看试卷','paper','','BookOpen')+(missed.length?btn('重练错题','retry','soft','RotateCcw'):'')+'</div></article>'
 const practice='<article class="panel"><div class="row between"><span class="over">02　实操</span>'+tag(result?(result.expired?'已到时':'已提交'):draft?'进行中':'待开考',result?'':'amber')+'</div><h2>'+esc(name)+'</h2>'+
  (result?'<div class="score"><b>'+result.score+'</b> / 100</div>'+meter(result.score,100)+'<p>操作 '+clock(result.elapsed)+'　·　'+esc(bench.variants[v])+(report?'　·　记录 '+report.rows.length+' 行':'　·　已超出最近 80 次记录')+'</p>':'<img class="taskImage" src="media/art/'+id+'.jpg" alt=""><p>'+esc(bench.variants[v])+'　·　'+s.pair.minutes+' 分钟。'+(draft?'计时仍在继续，到时后返回将自动交卷。':'进入实验台后开始计时。独立操作，手填读数与结论。')+'</p>')+
  '<div class="row wrap">'+(result?(report?btn('查看实操复盘','report','soft','ClipboardCheck'):'')+btn('再练本题','train','','FlaskConical'):btn(draft?'返回实操考场':'进入实操考场','begin','primary','Play'))+'</div></article>'
 const trouble=[...new Set(missed.map(id=>index[id].lab))].map(l=>{
  const n=missed.filter(id=>index[id].lab===l)
  return '<button class="roundTarget" data-act="miss:'+l+'">'+tag(n.length+' 题','amber')+'<span><b>'+titles[l]+'</b><small>'+esc([...new Set(n.map(k=>index[k].topic))].join(' · '))+'</small></span>'+icon('ChevronRight')+'</button>'
 })
 if(report&&report.score<100)trouble.unshift('<button class="roundTarget" data-act="report">'+tag('实操','amber')+'<span><b>'+esc(name)+'</b><small>'+esc(report.checks.filter(c=>!c[2]).map(c=>c[0]).join(' · ')||'核对记录、计算与单位')+'</small></span>'+icon('ChevronRight')+'</button>')
 el.innerHTML='<div class="heading"><div><div class="over">联考　/　'+date(s.start)+'</div><h1>'+(result?'两场成绩':'继续联考')+'</h1><p>两项均按百分制独立记录。'+(pending?'自评后笔试成绩同步更新。':'')+'</p></div>'+btn('考试中心','back','','ArrowLeft')+'</div><section class="twocol roundCards">'+written+practice+'</section>'+
  (trouble.length?'<h2 class="sectionhead">本轮需要复习的内容</h2><article class="panel">'+trouble.join('')+'</article>':'')+
  '<p class="footnote">联考用于练习。实操与笔试的题量、时间和分值均为本系统设置。</p>'
 function openPaper(i){
  s.summary=i===undefined
  if(!s.summary)s.i=i
  save();go('quiz/past-'+s.start)
 }
 return act(el,action=>{
  const [k,labKey]=action.split(':')
  if(k==='begin')go('lab/'+pairKey(s))
  if(k==='report'&&result)go('report/'+result.at)
  if(k==='train')go('lab/'+[id,v,t,0].join('/'))
  if(k==='paper')openPaper()
  if(k==='pending')openPaper(s.list.indexOf(waiting(s)[0]))
  if(k==='miss')openPaper(s.list.findIndex(q=>index[q].lab===+labKey&&s.marks[q]===false))
  if(k==='retry')openPractice('retry',null,missed,'联考错题')
  if(k==='back')go('exams')
 })
}

