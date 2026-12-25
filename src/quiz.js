import {$,$$,icon,btn,esc,tag,ib,clock,pad,db,save,modal,act,go,toast,ask,meter,pct,shuffled,date,clickTone,download} from './core.js'
import {course,labs,ids,photoLabels} from './course.js'
import {formula,mediaAction,references} from './library.js'
import {diagnose} from './numericCoach.js'
import {relatedExperiment,relatedQuestions} from './related.js'
import {editCorrection,correctionButton} from './corrections.js'
import {inkBar,mountInk} from './ink.js'
import {rawBank,types,titles,index,byLab,stats,starred,dueList,wrongList,weakList,paperList,bundles,judge,numericValue,precisionHint,sources} from './bank.js'
import {diagram} from './diagrams.js'
import {printOrder} from './printOrder.js'
import {rubrics} from './rubrics.js'
import {paperScore,pairTicket,pairKey} from './round.js'
export {paperScore}
const names={original:'试卷原题',intro:'绪论原题',wrong:'错题重练',stars:'我的收藏',weak:'薄弱强化',due:'到期复习',memory:'回忆考点',random:'随机一组',mock:'综合模拟卷',draw:'作图专项',math:'计算专项',image:'仪器识别',note:'带笔记的题'}
function label(k){return titles[k]||names[k]||'专项练习'}
function pool(k){
 if(Object.hasOwn(titles,k))return byLab(k)
 if(k==='wrong')return wrongList()
 if(k==='stars')return starred()
 if(k==='note')return rawBank.filter(x=>db.notes[x.id])
 if(k==='weak')return weakList()
 if(k==='due')return dueList()
 if(k==='draw')return rawBank.filter(x=>x.type==='D')
 if(k==='math')return rawBank.filter(x=>x.type==='N')
 if(k==='image')return rawBank.filter(x=>x.fig?.startsWith('p')&&/^p\d/.test(x.fig))
 if(k==='original')return rawBank.filter(x=>x.source.startsWith('05.'))
 if(k==='intro')return rawBank.filter(x=>x.source.startsWith('12.'))
 if(k==='memory')return rawBank.filter(x=>x.source==='w'||x.source.startsWith('19.'))
 if(k==='random')return shuffled(rawBank).slice(0,15)
 return []
}
const filled=(s,id)=>(s.printed===true&&s.written?.[id]===true&&!!index[id]?.self)||String(s.ans[id]??'').trim()!==''||!!s.ink[id]?.some(([tool])=>tool!=='rubber')
export function newSession(title,list,exam=false,mins=0){
 const s={title,list,exam,start:Date.now(),ans:{},ink:{},order:{},marks:{},i:0,summary:false,done:false}
 if(exam)s.end=s.start+mins*60000
 for(const id of list){
  const x=index[id]
  if(x?.options)s.order[id]=x.type==='T'?[0,1]:shuffled([0,1,2,3])
 }
 return s
}
export function companion(route,title){
 const ids=byLab(+route.split('/')[0]).map(x=>x.id)
 if(!ids.length)return go('quiz/'+route.split('/')[0])
 const k='bench-'+route.replaceAll('/','-'),s=db.study[k]
 if(!s||s.list.every(id=>typeof s.marks[id]==='boolean'))db.study[k]=newSession(title+' · 配套题',ids)
 resumeStudy(k)
}
export function newExam(bi=-1,combined=false,printed=false){
 const b=bundles[bi]
 const s=newSession(b?b.title:combined?'联考 · 综合笔试':'综合模拟卷',b?[...b.list]:paperList(),true,b?12:db.config.paperTime||40)
 if(b)s.bundle=bi
 if(b&&printed){
  s.printed=true;s.written={}
  s.title='纸笔 '+pad(bi+1)+' · '+b.title
  b.list.forEach((id,j)=>{if(index[id].options)s.order[id]=printOrder(bi,j,index[id])})
 }
 if(b||combined)s.pair=pairTicket(b?.route)
 db.paper=s;save(true);go('quiz/mock')
}
export async function startExam(bi=-1,combined=false,printed=false){
 settleExpiredPaper()
 if(db.paper&&!db.paper.done){
  if(!await ask('有未交的模拟卷','开始新卷会替换当前试卷和草稿。取消后仍可从模拟考试页继续。','换新卷'))return
 }
 settleExpiredPaper()
 newExam(bi,combined,printed)
}
function checklist(s,id){
 const points=rubrics[id]
 if(!points?.length)return ''
 const marks=s.rubric?.[id]||[]
 return '<div class="rubrics"><div class="row between"><b>自评要点</b><small class="rubricCount">已核对 '+marks.filter(Boolean).length+' / '+points.length+'</small></div>'+points.map((text,j)=>'<label><input type="checkbox" data-rubric="'+j+'" '+(marks[j]?'checked':'')+'><span>'+esc(text)+'</span></label>').join('')+'<small>勾选你答到的要点，等价表述也算。请自行判定整题是否答对。</small></div>'
}
function statCard(id){
 const qs=byLab(id),n=stats(qs),a=labs[id]
 return '<button class="practiceCard" data-act="start:'+id+'"><div class="row between"><span class="over">'+(id?'实验 '+pad(id):'通用基础')+'</span>'+icon('ArrowUpRight')+'</div><h3>'+titles[id]+'</h3><small>'+esc(a?.concept||'读数、作图与误差分析')+'</small>'+meter(n.ok,n.all)+'<div class="row between"><small>掌握 '+n.ok+' / '+n.all+'</small>'+(n.wrong?tag('待练 '+n.wrong,'amber'):'')+'</div></button>'
}
export function unfinishedStudy(){
 const active=k=>k&&Object.hasOwn(db.study,k)&&db.study[k]?.list.some(id=>typeof db.study[k].marks[id]!=='boolean')
 if(active(db.lastQuiz))return db.lastQuiz
 return Object.keys(db.study).filter(active).sort((a,b)=>db.study[b].start-db.study[a].start)[0]
}
export function resumeStudy(k=unfinishedStudy()){
 if(!k)return go('quiz')
 const s=db.study[k]
 if(s){
  if(s.summary||typeof s.marks[s.list[s.i]]==='boolean'){
   const idx=s.list.findIndex(id=>typeof s.marks[id]!=='boolean')
   if(idx>=0){s.i=idx;s.summary=false}
  }
 }
 go('quiz/'+k)
}
export function openPractice(key,focusId=null,list=null,title=label(key)){
 const prior=db.study[key]
 const fresh=()=>{
  const ids=list||pool(key).map(x=>x.id)
  if(!ids.length)return toast('这组暂时没有题目。')
  const s=db.study[key]=newSession(title,ids)
  s.i=Math.max(0,ids.indexOf(focusId))
  go('quiz/'+key)
 }
 const drafts=prior?.list.filter(id=>typeof prior.marks[id]!=='boolean'&&filled(prior,id))||[]
 if(!drafts.length)return fresh()
 const dialog=modal('上次练习还有草稿','<p>「'+esc(prior.title)+'」有 '+drafts.length+' 题已作答，尚未提交或自评。换新一组会清空本轮答题卡，已判分的掌握记录仍保留。</p><div class="row wrap end">'+btn('取消','close')+btn('换新一组','fresh')+btn('继续草稿','resume','primary')+'</div>')
 act(dialog,action=>{
  if(action==='fresh'){dialog.close();fresh()}
  if(action==='resume'){
   dialog.close()
   prior.summary=false
   prior.i=prior.list.indexOf(drafts.includes(focusId)?focusId:drafts.includes(prior.list[prior.i])?prior.list[prior.i]:drafts[0])
   go('quiz/'+key)
  }
 })
}
export function quizHub(el){
 const last=unfinishedStudy(),ongoing=last&&db.study[last]
 el.innerHTML='<div class="heading"><div><div class="over">笔试训练</div><h1>逐题练习</h1><p>'+rawBank.length+' 题 · 试卷照片 35 · 考试回忆 53 · 绪论练习 12 · 答案为参考解析</p></div><div class="row wrap">'+btn('随机 15 题','start:random','','Shuffle')+
  (ongoing?.list?.length&&!ongoing.done?btn('继续 · '+esc(ongoing.title),'resume:'+last,'primary','Play'):btn('薄弱强化','start:weak','primary','Target'))+'</div></div>'+
  '<div class="toolbar wrap"><label class="search">'+icon('Search')+'<input type="search" placeholder="搜题干、公式、知识点或个人笔记" aria-label="搜索题库"></label><select id="filterKind" aria-label="题型"><option value="">全部题型</option>'+Object.entries(types).map(([v,n])=>'<option value="'+v+'">'+n+'题</option>').join('')+'</select></div><div id="searchHits"></div>'+
  '<section id="categories"><div class="fastnav">'+[['original','试卷原题','FileText'],['intro','绪论练习','BookOpen'],['memory','回忆考点','FileText'],['math','计算专项','Calculator'],['draw','作图专项','PenTool'],['wrong','错题本','BookMarked'],['stars','收藏','Star'],['note','笔记','StickyNote'],['due','到期复习','Calendar']].map(([k,l,i])=>btn(l+' <small>'+pool(k).length+'</small>','start:'+k,'',i)).join('')+'</div>'+
  '<div class="row between sectionhead"><h2>分实验训练</h2><small>进度以最近一次判分为准</small></div><div class="practicegrid">'+[...ids,0].map(statCard).join('')+'</div></section>'
 let hits=[]
 function search(){
  const term=$('input',el).value.toLowerCase().trim(),type=$('#filterKind').value,active=term||type
  $('#categories').hidden=!!active
  hits=rawBank.filter(x=>(!term||[x.q,x.reason,x.topic,titles[x.lab],db.notes[x.id]].join(' ').toLowerCase().includes(term))&&(!type||type===x.type))
  $('#searchHits').innerHTML=active?'<div class="panel"><div class="row between"><h2>'+hits.length+' 道匹配题</h2>'+(hits.length?btn('整组练习','hit:0','soft','Play'):'')+'</div><div class="qList">'+hits.map((x,i)=>'<button data-act="hit:'+i+'">'+tag(types[x.type],'neutral')+'<span>'+esc(x.q)+'<small>'+titles[x.lab]+' · '+x.topic+'</small></span>'+icon('ChevronRight')+'</button>').join('')+'</div></div>':''
 }
 $('input',el).oninput=search;$('#filterKind').onchange=search
 return act(el,a=>{
  const [k,v]=a.split(':')
  if(k==='reading')go('reading')
  else if(k==='resume')resumeStudy(v)
  else if(k==='start'){
   if(['weak','due','wrong','stars','note','random'].includes(v))openPractice(v)
   else go('quiz/'+v)
  }else if(k==='hit'){
   openPractice('find',hits[+v]?.id,hits.map(x=>x.id),'检索结果')
  }
 })
}
export function grade(s,id,val){
 const prev=s.marks[id],now=s.exam&&prev==null?Math.min(Date.now(),s.end):Date.now()
 if(val===true&&!filled(s,id)||val===prev)return
 s.marks[id]=val
 s.markedAt??={};s.markedAt[id]??=now
 if(val==='wait')return
 const r=db.stat[id]??={right:0,wrong:0,repeat:0}
 const old=r.attempt===s.start
 if(typeof prev==='boolean')r[prev?'right':'wrong']=Math.max(0,r[prev?'right':'wrong']-1)
 r[val?'right':'wrong']++
 if(!old&&r.at>s.markedAt[id])return
 if(!old)r.before=r.repeat
 r.repeat=val?Math.min(6,(r.before||0)+1):0
 r.last=val;r.at=now;r.attempt=s.start
 if(!val){r.miss=s.ans[id]??'';r.why=s.why?.[id]||''}
 r.due=now+(val?[1,2,4,7,14,30][r.repeat-1]*86400000:600000)
}
function mark(s,id){
 const x=index[id]
 const z=!filled(s,id)?false:x.self?'wait':judge(x,s.ans[id])
 grade(s,id,z)
}
function examComplete(s){
 if(s.done)return
 s.done=true;s.summary=true;s.duration=Math.min(s.end,Date.now())-s.start
 s.list.forEach(id=>mark(s,id))
 db.papers.unshift(s)
 db.papers=db.papers.slice(0,36);db.paper=null;save(true)
}
export function settleExpiredPaper(){
 const s=db.paper
 if(!s||s.done||s.end>Date.now())return null
 examComplete(s)
 return s
}
export function quiz(el,key){
 if(!key)return quizHub(el)
 const archived=key.startsWith('past-')
 let s=archived?db.papers.find(q=>q.start===+key.slice(5)):key==='mock'?db.paper:Object.hasOwn(db.study,key)?db.study[key]:null
 if(!s&&key!=='mock'&&!archived){
  const ids=pool(key).map(x=>x.id)
  if(ids.length)s=db.study[key]=newSession(label(key),ids)
 }
 if(!s||!s.list.length){
  el.innerHTML='<div class="panel empty"><h2>'+esc(label(key))+'</h2><p>这组暂时没有题目。可以从分实验训练开始。</p>'+btn('返回题库','back','primary','BookOpen')+'</div>'
  return act(el,()=>go('quiz'))
 }
 if(!s.exam)db.lastQuiz=key
 let timer,closed=false
 const current=()=>index[s.list[s.i]],openExam=()=>s.exam&&!s.done
 function update(){
  if(!openExam())return
  const time=Math.max(0,Math.ceil((s.end-Date.now())/1000))
  const t=$('#qclock');if(t)t.textContent=clock(time)
  if(time<=0){
   $$('dialog[open]').forEach(d=>d.close());examComplete(s);render();history.replaceState(null,'','#quiz/past-'+s.start);toast('时间到，试卷已提交。')
  }
 }
 function getCount(){
  const right=s.list.filter(id=>s.marks[id]===true).length,wrong=s.list.filter(id=>s.marks[id]===false).length
  return {right,wrong,pending:s.list.filter(id=>s.marks[id]==='wait').length,filled:s.list.filter(id=>filled(s,id)).length,graded:right+wrong}
 }
 function numberGrid(){
  return '<div class="numbers">'+s.list.map((id,i)=>{
   const v=s.marks[id],state=v===true?'ok':v===false?'bad':v==='wait'?'waiting':filled(s,id)?'written':''
   return '<button class="'+state+(s.i===i&&!s.summary?' here':'')+'" data-act="jump:'+i+'">'+(i+1)+(v==='wait'?'*':'')+'</button>'
  }).join('')+'</div>'
 }
 function nav(){
  const n=getCount(),q=$('#quiznav')
  if(!q)return
  q.innerHTML='<div class="row between"><h3>答题卡</h3><small>'+(openExam()?n.filled+' 已填':n.graded+' 已判')+'</small></div>'+meter(openExam()?n.filled:n.graded,s.list.length)+numberGrid()+
  '<small>'+(openExam()?'深色已填写 · 交卷后看解析':'绿色已掌握 · 红色待练 · * 待自评')+'</small>'+
  (openExam()?'<div class="examTime">'+icon('Timer')+'<strong id="qclock">'+clock(Math.ceil((s.end-Date.now())/1000))+'</strong>'+btn('交卷','finish','primary')+'</div>':
   '<div class="row wrap mtop">'+btn('本轮小结','summary','soft','ClipboardList')+(!s.exam?btn('重练','again','plain','RotateCcw'):'')+'</div>')
 }
 function summary(){
  const n=getCount(),b=bundles[s.bundle]
  return '<div class="panel summary"><div class="over">'+(s.exam?'模拟考 · '+clock(Math.round(s.duration/1000)):'本轮练习')+'</div><h2>'+(n.pending?'还有 '+n.pending+' 题需自评':n.graded<s.list.length?'本轮进度':'本轮完成')+'</h2><div class="score"><b>'+(s.exam?paperScore(s):n.right)+'</b> / '+(s.exam?'100 分':s.list.length+' 题正确')+'</div><p>已掌握 '+n.right+' 题，答错 '+n.wrong+' 题。'+(n.pending?'待自评题暂未计分。':'')+'</p>'+
  Object.entries(types).map(([t,name])=>{const qs=s.list.filter(id=>index[id].type===t),ok=qs.filter(id=>s.marks[id]===true).length;return qs.length?'<div class="summaryType"><span>'+name+'</span>'+meter(ok,qs.length)+'<strong>'+ok+' / '+qs.length+'</strong></div>':''}).join('')+
  '<div class="row wrap mtop">'+(n.pending?btn('逐题自评','pending','primary','SquareCheck'):n.graded<s.list.length?btn('继续作答','continue','primary','Play'):'')+(n.wrong?btn('重练本轮错题','retry','soft','RotateCcw'):'')+btn('逐题回看','jump:0','','BookOpen')+(s.pair?btn(s.pair.result?'两场成绩':db.drafts[pairKey(s)]?'返回配套实操':'进入配套实操','bundle','primary',s.pair.result?'ClipboardCheck':'FlaskConical')+(s.pair.result?'':btn('联考进度','paired','plain','ListChecks')):b?btn('进入配套实操','bundle','primary','FlaskConical'):s.exam?btn('再考一卷','newpaper','primary','Shuffle'):'')+'</div></div>'
 }
 function render(){
  const x=current(),id=x.id,r=s.marks[id],locked=r!=null,ans=s.ans[id],ord=s.order[id],ex=openExam()
  save()
  const st=s.exam?'模拟考试':titles[key]?'分实验训练':'专项训练'
  el.innerHTML='<div class="heading compact"><div><div class="over">'+st+'　/　'+s.list.length+' 题</div><h1>'+esc(s.title)+'</h1></div><div class="row wrap">'+
  (!s.exam&&titles[key]?'<select id="kind" aria-label="按题型"><option value="">全部题型</option>'+Object.entries(types).filter(([k])=>byLab(key).some(q=>q.type===k)).map(([k,n])=>'<option value="'+k+'" '+(s.kind===k?'selected':'')+'>'+n+'</option>').join('')+'</select>'+btn('打乱','shuffle','','Shuffle'):'')+btn(s.exam?'考试中心':'返回题库','back','','ArrowLeft')+'</div></div>'+
  '<div class="quizGrid"><div id="quizmain"></div><aside class="panel" id="quiznav"></aside></div>'
  nav()
  document.dispatchEvent(new Event('progresschange'))
  if($('#kind'))$('#kind').onchange=e=>filterKind(e.target.value)
  const m=$('#quizmain')
  if(s.summary){m.innerHTML=summary();return}
  const target=locked?relatedExperiment(x):null
  const source=sources(x),showArt=x.fig&&!x.fig.startsWith('!')
  const pic=x.topic==='读图'&&x.source==='05.7'?'<img style="width:420px;max-width:100%" src="media/report/curve.jpg" alt="阳极电流与励磁电流关系图">':showArt?/^p\d/.test(x.fig)?'<button data-act="photo:'+x.lab+':'+labs[x.lab].photos.indexOf(+x.fig.slice(1))+'" class="questionImg"><img src="media/photos/'+x.fig.slice(1)+'.jpg" alt="仪器实拍">'+icon('Expand')+'</button>':diagram(x.fig):''
  const rightAns=x.options?'选项 '+('ABCD'[ord.indexOf(x.a)])+'　'+x.options[x.a]:String(x.display??x.a)+(x.unit?' '+x.unit:'')
  let html='<article class="panel question"><div class="row between"><div class="row wrap">'+tag(types[x.type]+'题')+'<small>'+titles[x.lab]+'　'+(s.i+1)+' / '+s.list.length+'</small></div><div class="row tight">'+ib('收藏本题','star','Star',db.stars[id]?'gold':'')+(!ex?ib('笔记','notes','StickyNote',db.notes[id]?'active':''):'')+'</div></div>'+
  '<div class="row wrap">'+tag(x.source==='w'?'考试回忆 · 20 第 1 页':source[0])+tag(x.topic,'neutral')+(ex?'':btn('核对原图',source[1],'plain','FileText'))+'</div><h2>'+esc(x.q)+'</h2>'+pic
  if(x.options){
   html+='<div class="choices">'+ord.map((opt,j)=>'<button data-act="choose:'+j+'" '+(locked?'disabled':'')+' class="'+(locked?(opt===x.a?'correct':opt===ans?'incorrect':''):opt===ans?'chosen':'')+'"><span>'+('ABCD'[j])+'</span><b>'+esc(x.options[opt])+'</b>'+(locked&&opt===x.a?icon('CircleCheck'):opt===ans?icon('CircleDot'):'')+'</button>').join('')+'</div>'
  }else{
   if(x.self){
    const draw=x.type==='D'||s.ink[id]!=null
    if(s.printed)html+='<label class="writtenFlag"><input id="writtenFlag" type="checkbox" '+(s.written?.[id]?'checked':'')+' '+(locked?'disabled':'')+'><span>本题已在纸上作答<small>交卷后对照纸面答案逐项自评。</small></span></label>'
    if(draw)html+=inkBar(locked)
    html+='<textarea id="response" rows="'+(draw?2:5)+'" '+(locked?'readonly':'')+' placeholder="'+(draw?'也可补充公式、单位与作图说明':'写出要点和推导，再对照解析自评')+'">'+esc(ans)+'</textarea>'
    if(!draw&&!locked)html+=btn('添加手绘','sketch','plain','PenTool')
   }else{
    html+='<div class="response"><input type="text" id="response" autocomplete="off" value="'+esc(ans)+'" placeholder="'+(x.type==='N'?'填写数值，可用科学计数法':'填写答案')+'" '+(locked?'readonly':'')+'><span>'+esc(x.unit)+'</span></div>'
   }
  }
  if(locked){
   const note=r===false&&x.type==='N'?precisionHint(x,ans)||diagnose(x,numericValue(x,ans)):null
   html+='<div class="explain '+(r===true?'correct':r===false?'incorrect':'waiting')+'"><div class="row between"><b>'+(r===true?'回答正确':r===false?'需要复习':'请对照要点自评')+'</b>'+tag(x.topic,'neutral')+'</div><p><strong>'+esc(rightAns)+'</strong></p>'+(x.fig?.startsWith('!')?diagram(x.fig.slice(1),true):'')+'<p>'+esc(x.reason)+'</p>'+
    (note?'<aside class="numberHint"><b>'+icon('Lightbulb',17)+' 可以先查这里　·　'+esc(note.title)+'</b><p>'+esc(note.text)+'</p></aside>':'')+
    (x.self&&filled(s,id)?checklist(s,id)+'<div class="row wrap">'+btn('未掌握','bad',r===false?'danger':'')+btn('已答对','ok',r===true?'soft':'primary')+'</div>':x.type==='F'&&r===false&&filled(s,id)?btn('等价写法，改判正确','ok','plain'):'')+
    '</div><div class="row wrap sources">'+btn(source[0],source[1],'plain',source[1].startsWith('video')?'Play':'FileText')+correctionButton(id)+(x.lab?btn('查公式','ref:'+x.lab,'plain','BookOpen'):'')+'</div>'+
   (target?'<div class="questionBench"><div class="grow"><small>对应操作　/　'+titles[target.route.split('/')[0]]+'</small><b>'+esc(target.label)+'</b></div><div class="row wrap">'+btn('看这一步','demo','soft','Play')+btn('动手做','lab','','FlaskConical')+'</div></div>':'')
   if(r===false){
    html+='<div class="why"><small>标记错因</small>'+['概念','读数','接线','公式','单位','粗心'].map(t=>btn(t,'why:'+t,s.why?.[id]===t?'soft':'plain')).join('')+'</div>'
   }
  }
  if(!ex&&db.notes[id])html+='<div class="myNote">'+icon('StickyNote')+'<span>'+esc(db.notes[id])+'</span></div>'
  if(!locked&&!ex)html+='<div class="row wrap" id="revealBlank"'+(filled(s,id)?' hidden':'')+'>'+btn('不会，查看解析','reveal','plain','BookOpen')+'<small>本题将记入错题本</small></div>'
  html+='<div class="pager">'+btn('上一题','prev','','ChevronLeft',s.i?'':'disabled')+'<div class="row">'+(!locked&&!ex?btn('提交答案','submit','primary','CornerDownLeft'):'')+
    (s.i===s.list.length-1?btn(ex?'交卷':'本轮小结',ex?'finish':'summary',ex||locked?'primary':''):btn('下一题','next',locked||ex?'primary':''))+'</div></div></article><small class="kbdTip">A–D 选择　·　← → 翻题　·　Enter 提交或继续　·　S 收藏</small>'
  m.innerHTML=html
  for(const c of $$('input[data-rubric]',m))c.onchange=()=>{
   s.rubric??={}
   const flags=s.rubric[id]??=rubrics[id].map(()=>false)
   flags[+c.dataset.rubric]=c.checked
   $('.rubricCount',m).textContent='已核对 '+flags.filter(Boolean).length+' / '+flags.length
   save()
  }
  function changed(){
   const reveal=$('#revealBlank',m)
   if(reveal)reveal.hidden=filled(s,id)
   nav();save()
  }
  if($('#writtenFlag')&&ex)$('#writtenFlag').onchange=e=>{s.written??={};s.written[id]=e.target.checked;changed()}
  if($('#response'))$('#response').oninput=e=>{s.ans[id]=e.target.value;changed()}
  if($('.padInk',m))mountInk(m,s.ink[id]??=[],changed,locked)
 }
 function filterKind(kind){
  const original=s.list[s.i]
  s.all??=pool(key).map(x=>x.id)
  s.list=s.all.filter(id=>!kind||index[id].type===kind)
  const keep=s.list.indexOf(original)
  s.i=keep===-1?Math.max(0,s.list.findIndex(id=>s.marks[id]==null)):keep
  s.kind=kind;s.summary=false;render()
 }
 function restart(shuffle=false,kind=s.kind){
  const from=titles[key]?pool(key).map(x=>x.id):s.list
  const next=newSession(s.title,shuffle?shuffled(from):[...from])
  if(titles[key]&&kind){
   const ids=next.list.filter(id=>index[id].type===kind)
   for(const k of ['ans','ink','marks','why','order','rubric','markedAt']){
    next[k]??={}
    for(const i of from)if(index[i].type!==kind&&s[k]?.[i]!==undefined)next[k][i]=s[k][i]
   }
   next.kind=kind;next.all=next.list;next.list=ids
  }
  s=db.study[key]=next;render()
 }
 function jump(i){
  s.i=Math.max(0,Math.min(s.list.length-1,i));s.summary=false
  render();window.scrollTo(0,0)
 }
 function next(){
  if(s.i<s.list.length-1)jump(s.i+1)
  else if(openExam())handle('finish')
  else {s.summary=true;render()}
 }
 async function handle(a){
  const [k,v]=a.split(':'),x=current(),id=x.id
  if(k==='back')go(s.exam?'exams':'quiz')
  if(k==='choose'&&s.marks[id]==null&&x.options&&+v<s.order[id].length){s.ans[id]=s.order[id][+v];clickTone(570);render()}
  if(k==='revise'&&!openExam()&&s.marks[id]!=null)editCorrection(x,s,()=>{if(!closed)render()})
  if(k==='star'){db.stars[id]=!db.stars[id];render()}
  if(k==='notes'){
   const d=modal('题目笔记','<p>'+esc(x.q)+'</p><textarea maxlength="2500" rows="6" placeholder="写下自己的理解或容易忘记的步骤…">'+esc(db.notes[id])+'</textarea><div class="row end mtop">'+btn('保存','keep','primary','Save')+'</div>')
   $('textarea',d).focus()
   $('[data-act=keep]',d).onclick=()=>{db.notes[id]=$('textarea',d).value.trim();d.close();render()}
  }
  if(k==='sketch'){s.ink[id]=[];render()}
  if(k==='why'){s.why??={};s.why[id]=v;if(db.stat[id]?.attempt===s.start)db.stat[id].why=v;render()}
  if(k==='jump')jump(+v)
  if(k==='prev')jump(s.i-1)
  if(k==='next')next()
  if(k==='reveal'&&!s.exam&&s.marks[id]==null&&!filled(s,id)){mark(s,id);render()}
  if(k==='submit'&&s.marks[id]==null&&!openExam()){
   if(!filled(s,id))return toast('请先作答。')
   mark(s,id);clickTone(s.marks[id]===false?220:760);render()
  }
  if((k==='ok'||k==='bad')&&!openExam()&&filled(s,id)&&s.marks[id]!=null&&(x.self||x.type==='F')){grade(s,id,k==='ok');render()}
  if(k==='summary'&&!openExam()){s.summary=true;render()}
  if(k==='pending')jump(s.list.findIndex(i=>s.marks[i]==='wait'))
  if(k==='continue')jump(s.list.findIndex(i=>s.marks[i]==null))
  if((k==='lab'||k==='demo')&&!openExam()&&s.marks[id]!=null){
   const target=relatedExperiment(x)
   if(target)go(k==='lab'?'lab/'+target.route+'/0':'demo/'+target.route+'/'+target.step+'/6/'+key)
  }
  if(k==='retry'){
   openPractice('retry',null,s.list.filter(id=>s.marks[id]===false),'本轮错题')
  }
  if(k==='bundle')go(s.pair?(s.pair.result?'round/'+s.start:'lab/'+pairKey(s)):'lab/'+bundles[s.bundle].route)
  if(k==='paired')go('round/'+s.start)
  if(k==='newpaper')startExam()
  if(k==='finish'&&openExam()){
   const n=s.list.length-getCount().filled
   if(await ask('提交模拟卷？',n?'还有 '+n+' 道未答，提交后未答题计错。':'提交后查看解析，简答和作图按要点自评。','交卷')){
    if(!closed){examComplete(s);render();history.replaceState(null,'','#quiz/past-'+s.start)}
   }
  }
  if(k==='again'||k==='shuffle'){
   if(!getCount().filled||await ask('开始新一轮？','本轮答题卡将清空，掌握记录、笔记与收藏保留。','开始'))restart(k==='shuffle')
  }
  if(['pdf','report','video','photo','ref'].includes(k))mediaAction(a)
 }
 const off=act(el,handle)
 function keyboard(e){
  if($('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||s.summary||e.repeat)return
  if(e.target.matches('input,textarea,select')){
   if(e.target.id==='response'&&e.target.tagName==='INPUT'&&e.key==='Enter'){e.preventDefault();handle(openExam()||s.marks[current().id]!=null?'next':'submit')}
   return
  }
  const z=e.key.toLowerCase()
  const a=z==='arrowleft'?'prev':z==='arrowright'?'next':z==='s'?'star':z==='enter'?(openExam()||s.marks[current().id]!=null?'next':'submit'):/^[a-d1-4]$/.test(z)?'choose:'+('abcd'.includes(z)?'abcd'.indexOf(z):+z-1):''
  if(a){e.preventDefault();handle(a)}
 }
 render()
 if(openExam()){update();timer=setInterval(update,500)}
 document.addEventListener('keydown',keyboard)
 return ()=>{closed=true;off();clearInterval(timer);document.removeEventListener('keydown',keyboard);save(true)}
}

