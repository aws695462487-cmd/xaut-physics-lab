import {$,$$,btn,icon,ib,esc,tag,pad,options,clock,fmt,save,db,modal,act,ask,toast,go} from './core.js'
import {station} from './scene.js'
import {clamp} from './physics.js'
import {watchScreen,lensHtml} from './lens.js'
import {demoFor,actionText} from './tours.js'
import {play,references} from './library.js'
import {labs,videos} from './course.js'
import {recordTable} from './labReview.js'
import {chart} from './plot.js'
import makers from './makers.js'

export function demo(el,params){
 const [id,v=0,t=0,requested=0,origin=0]=params.map(Number)
 if(!makers[id]||!Number.isInteger(v)||!makers[id]().variants[v]||!Number.isInteger(t)||!makers[id](v).tasks[t]){go('labs');return}
 const p=makers[id](v,t),a=labs[id],{steps,frames,rows,curve,count}=demoFor(id,v,t,p)
 const $d=x=>$(x,el)
 const task=[id,v,t].join('/')
 const from=origin===6&&/^[\w-]+$/.test(params[5])?'quiz/'+params[5]:origin===7?'sprint/play':origin===8?'progress'+(labs[params[5]]?'/'+params[5]:''):null
 const viewing=options(p.views.map(x=>x[0]),0)
 let playing=true,deadline=0,current=-1,group=-1,speed=1,raf,closing=false,state,out,beginTime
 const target=clamp(requested|0,0,steps.length-1)
 el.innerHTML='<div class="lab tour"><header class="labtop">'+ib(from?'返回来源':'返回实验','exit','ArrowLeft')+'<div class="titleGroup"><small>分步示范　/　'+pad(id)+'</small><strong>'+a.name+'</strong></div><div class="demoName">'+esc(p.variants[v])+'　·　'+esc(p.tasks[t])+'</div><div class="grow"></div>'+ib('打开学习资料','ref','BookOpen')+btn(from?origin===6?'回到题目':origin===7?'回到抽背':'回到清单':'返回实验台','exit','',from?'ArrowLeft':'SlidersHorizontal')+btn('从本步练','takeover','primary','MousePointer2')+'</header>'+
 '<div class="labbody"><div class="labLeft"><div id="stage"><div id="world"></div>'+
 '<div class="viewbar"><div class="glass row"><select aria-label="镜头" id="views">'+viewing+'</select>'+ib('拉近','zoomIn','Plus')+ib('拉远','zoomOut','Minus')+ib('恢复全景','home','Scan')+'</div><div class="glass row">'+ib('查看示范数据','sheet','Table2')+ib('全屏','full','Maximize')+ib('切换步骤栏','fold','PanelRightClose')+'</div></div>'+
 lensHtml()+'<div id="bottomStage"><div id="screens"></div></div></div>'+
 '<section class="demoDeck"><div class="row between"><div class="actionLabel"><span id="tourAction"></span></div><small id="tourIndex"></small></div>'+
 '<div class="row"><div class="row tight">'+ib('前一动作','prev','ChevronLeft')+ib('播放或暂停','toggle','Pause','mainPlay')+ib('后一动作','next','ChevronRight')+'</div>'+
 '<input id="scrub" type="range" min="0" max="'+(frames.length-1)+'" aria-label="示范进度"><select id="speed" aria-label="示范速度">'+[.5,1,1.5,2,4,8].map(x=>'<option '+(x===1?'selected':'')+' value="'+x+'">'+x+'×</option>').join('')+'</select></div></section></div>'+
 '<aside class="labside tourAside"><div class="stepPick row between">'+ib('上一步','before','ChevronLeft')+'<select id="stepPick" aria-label="示范步骤">'+options(steps.map((x,i)=>pad(i+1)+'　'+x.title),target)+'</select>'+ib('下一步','after','ChevronRight')+'</div>'+
 '<div id="demoBody"><div id="tourStep"></div><div id="demoValues"></div><div id="tourActions"></div></div>'+
 '<div class="demoFoot"><small>示范只供观察。可从当前步骤开始前的状态接手练习。</small></div></aside></div></div>'
 function hover(h,e){
  const tip=$d('#tip');tip.hidden=!h
  if(!h)return
  const r=$d('#stage').getBoundingClientRect()
  tip.textContent=h.kind==='port'?p.ports[h.key]:h.kind==='screen'?'放大视窗':h.kind==='wire'?'示范导线':actionText([h.key,state?.[h.key]],p,{s:state})
  tip.style.top=clamp(e.clientY-r.top-44,6,r.height-40)+'px';tip.style.left=clamp(e.clientX-r.left+15,6,r.width-tip.offsetWidth-6)+'px'
 }
 const stage=station($d('#world'),p,{readOnly:true,hover,pick(h){if(h.kind==='screen')scope.open(h.index)}})
 const scope=watchScreen(el,stage,id,v)
 function setPlay(want){
  playing=!!want;deadline=performance.now()+310
  $d('[data-act=toggle]').innerHTML=icon(want?'Pause':current===frames.length-1?'RotateCcw':'Play',22)
 }
 function view(j){stage.go(j);$d('#views').value=j}
 function setGroup(i){
  group=i
  const part=steps[i],clip=videos.find(f=>f.id===part.clip[0]),title=clip?.chapters.find(c=>c[0]===part.clip[1])?.[1]
  $d('#stepPick').value=i
  $d('[data-act=before]').disabled=i===0
  $d('[data-act=after]').disabled=i===steps.length-1
  $d('#tourStep').innerHTML='<div class="over">示范 '+pad(i+1)+' / '+pad(steps.length)+'</div><h2>'+esc(part.title)+'</h2><p>'+esc(part.text)+'</p>'+
    '<div class="row wrap">'+(__COURSE_PACK__?btn('课堂 '+clock(part.clip[1]),'clip','soft','Play','title="'+esc(title)+'"'):'')+btn('重放这步','again','plain','RotateCcw')+'</div>'
  let actions=''
  for(let j=part.start+1;j<=part.end;j++){
   const f=frames[j]
   if(f.sub!==1)continue
   actions+='<button data-act="point:'+j+'" id="op'+f.n+'"><span>'+pad(f.n)+'</span><b>'+esc(actionText(f.action,p,f))+'</b></button>'
  }
  $d('#tourActions').innerHTML=actions
  $d('#demoBody').scrollTop=0
  view(part.view??0)
  scope.open(part.screen??-1)
 }
 function select(j){
  current=clamp(j|0,0,frames.length-1)
  const f=frames[current],act=f.action,was=group
  state=structuredClone(f.s);beginTime=performance.now()
  out=p.evaluate(state)
  if(was!==f.step)setGroup(f.step)
  const [kind,x,y]=act||[]
  const wire=kind==='$wire'||kind==='$remove'
  stage.highlight(!kind||kind.startsWith('$')?'':kind,wire?x:'',wire?y:'')
  stage.draw(state,out,true);scope.update()
  $d('#scrub').value=current
  $d('#tourAction').textContent=act?actionText(act,p,f):steps[f.step].title
  $d('#tourIndex').textContent=f.n+' / '+count+'　·　'+f.count+' 行'
  const active=$d('#op'+f.n)
  $d('#tourActions .live')?.classList.remove('live')
  if(active){
   active.classList.add('live')
   const host=$d('#tourActions')
   if(active.offsetTop<host.scrollTop||active.offsetTop+active.offsetHeight>host.scrollTop+host.clientHeight)host.scrollTop=Math.max(0,active.offsetTop-host.clientHeight*.35)
  }
  $d('#demoValues').innerHTML=(f.count?'<button class="demoSample" data-act="sheet"><small>第 '+f.count+' 行 · 查看表格</small><strong>'+rows[f.count-1].v.map((v,i)=>esc(p.columns[i])+'　'+esc(v)).join('<br>')+'</strong></button>':'')+
   '<div class="demoMeter">'+(out.readings||[]).map(([k,v])=>'<span>'+esc(k)+'<b>'+esc(v)+'</b></span>').join('')+'</div>'
  if(current===frames.length-1){
   setPlay(false)
   $d('#demoValues').insertAdjacentHTML('afterbegin','<div class="demoComplete"><strong>示范完成</strong>'+btn('看计算与作图','sheet','primary','LineChart')+'</div>')
  }
  const length=steps[group].actions.length
  const period=act?kind==='$wait'?320:wire?1250:length>30?275:length>14?525:970:1500
  deadline=performance.now()+(period+(current===steps[group].end?1400:0))/speed
 }
 function jumpStep(i,auto){
  if(!steps[i])return
  setPlay(auto);select(steps[i].start)
 }
 function sheet(){
  setPlay(false)
  const n=frames[current].count,done=current===frames.length-1
  if(!n)return toast('示范尚未记录第一行数据，可拖动时间轴查看后续步骤。')
  const data=rows.slice(0,n)
  const c=done?curve:p.analyze(data)
  const d=modal('示范记录 · '+a.name,'<p>这些是模拟仪表的示例值，实际操作请按自己的读数计算。</p>'+recordTable(p,data,{exam:true})+chart(c.plot)+'<p class="pre">'+esc(c.text)+'</p>'+(Number.isFinite(c.result)?'<h3>'+esc(c.label)+'　'+fmt(c.result,7)+'</h3>':'')+'<div class="row end">'+btn('继续观察','close','soft')+'</div>','tableDialog')
 }
 async function takeover(){
  setPlay(false)
  const key=task+'/3',part=steps[group],f=frames[part.start]
  const msg=group?'从「'+part.title+'」前的状态开始，保留前 '+f.count+' 行示范数据。':'从本机初始状态开始。'
  if(!await ask('进入分步强化？',msg+'示范会单独标记，不计入个人最佳成绩。'+(db.drafts[key]?'将替换本任务未交的强化草稿，其他模式不受影响。':''),'开始操作'))return
  if(closing)return
  db.drafts[key]={s:structuredClone(f.s),rows:structuredClone(rows.slice(0,f.count)),log:[],answer:'',note:'',elapsed:0,issues:{},manual:null,undo:[],seen:[],date:Date.now(),training:{step:group,title:part.title,shared:f.count}}
  save(true);go('lab/'+key)
 }
 const off=act(el,(a)=>{
  const [k,v]=a.split(':')
  if(scope.onAction(k,v))return
  if(k==='exit')go(from||'lab/'+task+'/'+(origin===3?3:0))
  if(k==='toggle'){
   if(!playing&&current===frames.length-1)jumpStep(0,true)
   else setPlay(!playing)
  }
  if(k==='before'||k==='after'||k==='again')jumpStep(k==='again'?group:group+(k==='before'?-1:1),true)
  if(k==='next'||k==='prev'||k==='point'){setPlay(false);select(k==='point'?+v:current+(k==='next'?1:-1))}
  if(k==='clip'){setPlay(false);play(...steps[group].clip)}
  if(k==='ref'){setPlay(false);references(id)}
  if(k==='sheet')sheet()
  if(k==='takeover')takeover()
  if(k==='home')view(0)
  if(k==='zoomIn'||k==='zoomOut')stage.zoom(k==='zoomIn'?.71:1.39)
  if(k==='fold')$d('.labbody').classList.toggle('folded')
  if(k==='full')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 })
 $d('#stepPick').onchange=e=>jumpStep(+e.target.value,true)
 $d('#speed').onchange=e=>{speed=+e.target.value;deadline=performance.now()+300}
 $d('#scrub').oninput=e=>{setPlay(false);select(+e.target.value)}
 $d('#views').onchange=e=>view(+e.target.value)
 function keys(e){
  if($('dialog[open]')||e.target.matches('select,input,textarea')||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key===' '&&!e.repeat){e.preventDefault();$d('[data-act=toggle]').click()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setPlay(false);select(current+(e.key==='ArrowRight'?1:-1))}
  else if(e.key==='Escape')scope.open(-1)
 }
 function tick(now){
  if(closing)return
  if(!document.hidden&&!$('dialog[open]')){
   if(playing&&now>=deadline)select(current+1)
   const live=id===7&&state.scope||id===17&&state.power||id===28&&state.run
   if(live)state.time=frames[current].s.time+Math.max(0,now-beginTime)/1000
   stage.draw(state,out,false,live)
   if(live)scope.update()
  }
  raf=requestAnimationFrame(tick)
 }
 document.addEventListener('keydown',keys)
 jumpStep(target,true);raf=requestAnimationFrame(tick)
 return ()=>{closing=true;cancelAnimationFrame(raf);off();document.removeEventListener('keydown',keys);scope.destroy();stage.destroy()}
}

