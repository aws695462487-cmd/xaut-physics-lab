import {$,icon,btn,tag,esc,clock,db,pad,save,meter,act,ask,go,shuffled,date} from './core.js'
import {chapters,cards,recallIndex} from './recallOnly.js'
import {diagram} from './diagrams.js'
import {titles} from './bank.js'
import {relatedExperiment} from './related.js'
import {mediaAction} from './library.js'

const diagrams={'1_2':'lever','7_2':'sound','9_0':'bridge','17_0':'rect','38_0':'ammeter','38_1':'voltmeter','38_2':'cal','23_2':'grating','28_2':'fh','32_1':'iv','32_2':'photo','36_1':'mag'}
export const pdfLink='<a class="btn" target="_blank" rel="noopener" href="考前速查.pdf">'+icon('FileText')+'速查 PDF</a>'
const finish=s=>s&&s.answers.length===s.keys.length
function count(item,bag){return item.filter(q=>bag[q.key]?.ok).length}
function entryName(q){return q.id?pad(q.id)+'　'+titles[q.id]:'通用基础'}
export function where([source,sec]){
 if(['05','19','12'].includes(source))return [({'05':'原卷','19':'回忆','12':'绪论'})[source]+' P'+sec,'pdf:'+source+':'+sec]
 return source==='r'?['报告第 '+sec+' 页',sec===7?'report:1:3':'report:32:5']:source==='w'?['回忆题原页','report:17:-1']:['课堂 '+clock(sec),'video:'+source+':'+sec]
}
export function sprint(el,active){
 db.recall??={scores:{}}
 const manager=db.recall,scores=manager.scores
 let s=manager.session
 let last=performance.now(),playing=active==='play'&&!!s,timer
 const missed=()=>cards.filter(q=>scores[q.key]?.ok===false)
 const todo=()=>s&&!finish(s)
 const addTime=()=>{
  const now=performance.now()
  if(playing&&todo()&&!document.hidden&&!$('dialog[open]'))s.elapsed+=Math.min(1.5,Math.max(0,(now-last)/1000))
  last=now
  const t=$('#elapsedRecall')
  if(t&&s)t.textContent=clock(s.elapsed)
 }
 function menu(){
  const total=count(cards,scores),review=missed().length
  el.innerHTML='<div class="heading"><div><div class="over">主动回忆</div><h1>考前冲刺</h1><p>每张先口述，再核对。记不住的会留在待巩固里。</p></div><div class="row wrap"><a class="btn soft" href="#clips">'+icon('Play')+'课堂快练</a>'+pdfLink+btn('速查手册','handbook','','NotebookTabs')+'</div></div>'+
   (s?'<section class="panel resume"><div><h3>'+esc(s.name)+'　'+s.answers.length+' / '+s.keys.length+'</h3><p>'+date(s.at)+' 开始　·　用时 '+clock(s.elapsed)+'</p></div>'+btn(todo()?'继续这轮':'回看小结','play','soft','ArrowRight')+'</section>':'')+
   '<section class="recallLead"><div><span class="over">限时建议　/　每张 1 分钟</span><h2>100 张卡，回想九个实验</h2><p>覆盖仪器操作、物理判据和数据处理。时间只作参考，慢一点也能继续。</p><div class="row wrap">'+btn('全套 100 张','start:all','goldBtn','Play')+btn('快练 9 张','start:ten','heroLink','Shuffle')+(review?btn('待巩固 '+review,'start:weak','heroLink','Target'):'')+'</div></div><div class="recallTotal"><span>已记住</span><div><strong>'+total+'</strong> / 42</div>'+meter(total,42)+'</div></section>'+
   '<div class="row between sectionhead"><h2>按实验抽背</h2><small>原卷、回忆与绪论</small></div><div class="practicegrid">'+chapters.map(([id,title,items])=>{
    const part=cards.filter(q=>q.id===id),n=count(part,scores)
    return '<button class="practiceCard" data-act="start:'+id+'"><div class="row between"><span class="over">'+entryName(part[0])+'</span>'+icon('ArrowUpRight')+'</div><h3>'+esc(title)+'</h3><small>'+items.map(q=>q[0]).join(' · ')+'</small>'+meter(n,part.length)+'<small>已记住 '+n+' / '+part.length+'</small></button>'
   }).join('')+'</div>'
 }
 async function begin(key){
  if(todo()&&!await ask('开始另一轮抽背？','之前标记为待巩固的内容会保留，当前这轮的顺序和进度会重置。','新开一轮'))return
  const weight=q=>scores[q.key]?scores[q.key].ok?0:10:4
  const list=key==='all'?shuffled(cards):key==='weak'?shuffled(missed()):key==='ten'?shuffled(chapters.map(([id])=>shuffled(cards.filter(q=>q.id===id)).sort((a,b)=>weight(b)-weight(a))[0])):cards.filter(q=>q.id===+key)
  if(!list.length)return
  manager.session={at:Date.now(),name:({all:'全套抽背',weak:'待巩固',ten:'快速抽背'})[key]||titles[key],keys:list.map(q=>q.key),answers:[],elapsed:0,revealed:false}
  save(true);go('sprint/play')
 }
 function render(){
  if(!playing){menu();return}
  const i=s.answers.length,n=s.keys.length,pending=s.keys.slice(0,i).filter((v,j)=>!s.answers[j]).map(k=>recallIndex[k])
  const top='<div class="heading compact"><div><div class="over">考前冲刺　/　建议 '+n+' 分钟</div><h1>'+esc(s.name)+'</h1></div>'+btn('抽背目录','back','','ArrowLeft')+'</div>'
  if(finish(s)){
   el.innerHTML=top+'<section class="panel recallDone"><div class="row between">'+tag('抽背完成')+'<small>用时 '+clock(s.elapsed)+'</small></div><div class="score"><b>'+(n-pending.length)+'</b> / '+n+' 张记住</div>'+meter(n-pending.length,n)+'<p>'+(pending.length?'以下内容还需巩固。点开问题回看要点。':'本轮全部记住了，可以去做一套限时模拟考。')+'</p>'+pending.map(q=>'<details><summary>'+esc(q.q)+'</summary><p>'+esc(q.answer)+'</p></details>').join('')+'<div class="row wrap mtop">'+(missed().length?btn('重练待巩固','start:weak','primary','RotateCcw'):btn('模拟考试','exam','primary','Timer'))+btn('再抽 9 张','start:ten','','Shuffle')+btn('改上一张','undo','plain','Undo2')+'</div></section>'
   return
  }
  const q=recallIndex[s.keys[i]],[sname,source]=where(q.ref)
  const field=s.revealed?
   '<div class="recallAnswer"><b>核对要点</b><p>'+esc(q.answer)+'</p>'+(diagrams[q.key]?'<div class="recallFig">'+diagram(diagrams[q.key],true)+'</div>':'')+'<div class="row wrap">'+btn(sname,source,'plain',source.startsWith('video')?'Play':'FileText')+(q.task?btn('看这一步','demo','plain','Play')+btn('去做实操','bench','plain','FlaskConical'):'')+btn('配套笔试','theory','plain','BookOpen')+'</div></div><div class="recallButtons">'+btn('还需巩固　1','mark:0','','RotateCcw')+btn('记住了　2','mark:1','primary','Check')+'</div>':
   '<div class="tryRecall">'+icon('Lightbulb',22)+'<p>先用自己的话说出答案。<br>遇到公式，顺手写下符号的含义和单位。</p></div>'+btn('核对答案　空格','flip','primary wide','Eye')
  el.innerHTML=top+'<section class="panel recallTest"><div class="row between"><span class="over">'+entryName(q)+'</span><div class="row">'+icon('Timer',16)+'<time id="elapsedRecall">'+clock(s.elapsed)+'</time><small>'+pad(i+1)+' / '+pad(n)+'</small></div></div>'+meter(i,n)+'<div class="recallQuestion">'+tag(q.topic)+'<h2>'+esc(q.q)+'</h2></div>'+field+'<div class="row wrap between recallFooter"><small>记住 '+(i-pending.length)+'　/　待巩固 '+pending.length+'</small>'+(i&&s.lastIndex===i-1?btn('改上一张','undo','plain','Undo2'):'')+'</div></section>'
 }
 function change(action){
  const [k,v]=action.split(':')
  if(k==='play')return go('sprint/play')
  if(k==='back')return go('sprint')
  if(k==='exam')return go('exams')
  if(k==='handbook')return go('handbook')
  if(k==='start')return begin(v)
  if(!s)return
  const q=recallIndex[s.keys[s.answers.length]]
  if(k==='demo'&&q?.task){const target=relatedExperiment(q);if(target)return go('demo/'+target.route+'/'+target.step+'/7')}
  if(k==='bench'&&q?.task)return go('lab/'+q.task+'/0')
  if(k==='theory')return go('quiz/'+q.id)
  if(['pdf','video','report'].includes(k))return mediaAction(action)
  if(k==='flip'&&!s.revealed&&q)s.revealed=true
  else if(k==='mark'&&s.revealed&&q){
   const ok=v==='1'
   s.previous=scores[q.key]||null;s.lastIndex=s.answers.length
   scores[q.key]={at:Date.now(),ok};s.answers.push(ok);s.revealed=false
  }else if(k==='undo'&&s.answers.length&&s.lastIndex===s.answers.length-1){
   s.answers.pop()
   const id=s.keys[s.answers.length]
   if(s.previous)scores[id]=s.previous
   else delete scores[id]
   s.revealed=true;delete s.lastIndex
  }else return
  save(true);render();if(k!=='flip')window.scrollTo(0,0)
 }
 function keys(e){
  if(!playing||!todo()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('dialog[open]'))return
  if(e.key===' '&&!s.revealed){e.preventDefault();change('flip')}
  if(['1','2'].includes(e.key)&&s.revealed){e.preventDefault();change(e.key==='1'?'mark:0':'mark:1')}
 }
 const stop=act(el,change)
 document.addEventListener('keydown',keys)
 render()
 if(playing)timer=setInterval(addTime,500)
 return ()=>{stop();clearInterval(timer);document.removeEventListener('keydown',keys);save(true)}
}

