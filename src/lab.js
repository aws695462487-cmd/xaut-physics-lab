import {mountTaskPage} from './taskPage.js'
import {mountDesk,sealSheet} from './examDesk.js'
import {mountCoach} from './coach.js'
import {movingCoil,measured} from './needle.js'
import {holdPanel} from './hold.js'
import {challenge} from './faults.js'
import {companion} from './quiz.js'
import {savePair} from './round.js'
import {troubleshoot} from './repair.js'
import {worksheet} from './worksheet.js'
import {isReconstruction} from './course.js'
import {compareController,preferred} from './compare.js'
import {watchScreen,lensHtml} from './lens.js'
import {$,$$,btn,icon,ib,esc,tag,pad,pct,options,clock,fmt,num,save,db,modal,act,ask,toast,download,clickTone,go} from './core.js'
import {migratePanel,adj,linked,clamp,net} from './physics.js'
import {demoFor,targets} from './tours.js'
import {references,mediaAction,bindPractice} from './library.js'
import {station,cordColors} from './scene.js'
import {labs,ids} from './course.js'
import {chart} from './plot.js'
import makers from './makers.js'
import {showLabReport,recordTable,exportRows} from './labReview.js'
import {matchBends} from './bend.js'
export const modes=['引导练习','独立操作','模拟考试','强化训练']
import {benchName,benchHint,chooseBench,emptyState,nextBench} from './benchPicker.js'
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const clone=x=>structuredClone(x)
function markRow(p,r){
 r.accurate=r.v.every((x,i)=>Number.isFinite(x)&&Number.isFinite(r.ref[i])&&Math.abs(x-r.ref[i])<=(p.tolerance?.[i]??1e-6)+1e-9)
 return r
}
export function lab(el,params,fault=null){
 const [labKey,variant='0',task='0',kind='0']=params
 const id=+labKey,make=makers[id],a=labs[id]
 if(!a||!make){el.innerHTML='<h2>请选择有效的实验</h2>';return}
 const vi=clamp(+variant||0,0,make().variants.length-1),ti=clamp(+task||0,0,make(vi).tasks.length-1),mode=fault?4:clamp(+kind||0,0,3)
 const route=[id,vi,ti,mode].join('/')
 const guide=mode===0||mode===3,exam=mode===2
 const ticket=exam&&Number.isSafeInteger(+params[4])&&+params[4]>0?+params[4]:0
 const paper=ticket&&db.papers.find(s=>s.start===ticket&&s.pair?.route===route)
 const key=ticket?route+'/'+ticket:route
 const sheet=ticket&&db.sheetActive?.start===ticket&&db.sheetActive?.route===route?db.sheetActive:null
 const p=make(vi,ti,sheet?.profile)
 let desk,coach
 if(ticket&&!paper&&!sheet&&!db.drafts[key]){go('exams');return}
 if(paper?.pair?.result){go('round/'+ticket);return}
 const problem=fault?challenge(fault,p):null
 let diagnosis,compare,practice
 db.faultDrafts??={}
 const d=fault?(db.faultDrafts[fault.n]??={...emptyState(p),s:structuredClone(problem.start)}):(db.drafts[key]??=emptyState(p,nextBench(mode)))
 let s=migratePanel(d.s,p),rows=d.rows
 if(!fault)db.last=key
 d.date=Date.now()
 if(ticket)d.ticket=ticket
 if(exam&&d.blind==null&&db.config.hideExamReadings)d.blind=true
 const limit=60*(paper?.pair?.minutes||db.config.labTime||25)
 if(sheet){d.began=sheet.start;d.finish=sheet.end}
 if(exam&&!d.finish){d.began=Date.now();d.finish=d.began+limit*1000}
 save(exam)
 const demo=guide?demoFor(id,vi,ti,p):null
 const links=demo?targets(p,demo):[]
 const exampleWires=demo?demo.steps.map((part,i)=>({part,i,pairs:demo.frames[part.end].s.wires})).filter(({pairs},i,a)=>pairs.length&&(!i||!same(a[i-1].pairs,pairs))):[]
 let wirePage=0
 const controls=Object.entries(p.controls).filter(([k,c])=>!c.hidden),ports=Object.entries(p.ports||{})
 const groups=[...new Set(controls.map(([,c])=>c.group||'调节'))]
 const label=k=>p.controls[k]?.label||p.ports?.[k]||k
 const portName=k=>p.ports?.[k]||k
 let tab=fault?'diagnosis':guide?'guide':'control',selected='',active='',snap,zoom=1,stage,tt=0,raf,closed=false,ending=false,stamp=0,lastCheck='',lastInfo='',lastGuide='',lastObs='',prevHover=null
 const meterReading=movingCoil(id,vi,ti,db.config.inertia!==false)
 let o=meterReading(s,p.evaluate(s)),check=p.check(s,o,rows)
 let curve=p.analyze(rows),seenIssues=new Set(),lastRecord=0
 const labRoute=(l,v,t,m)=>'lab/'+[l,v,t,m].join('/')
 const timeLeft=()=>Math.max(0,Math.ceil((d.finish-Date.now())/1000))
 const renderTop=()=>'<header class="labtop">'+ib(sheet?'保存并返回模拟考试':ticket?'返回联考':'回实验列表','exit','ArrowLeft','backBtn')+'<div class="titleGroup"><small>实验 '+pad(id)+'</small><strong>'+esc(a.name)+'</strong></div>'+
 (sheet?'<div class="deskIdent">'+esc(sheet.code+'　'+p.variants[vi])+'</div>'+btn('收起试卷','paperToggle','soft'):fault?'<div class="demoName">故障排查　/　'+esc(fault.title)+'</div>':'<div class="pickers"><select aria-label="设备版本" id="versions" '+(ticket||p.variants.length===1?'disabled':'')+'>'+options(p.variants,vi)+'</select><select aria-label="实验任务" id="tasks" '+(ticket?'disabled':'')+'>'+options(p.tasks,ti)+'</select><select aria-label="练习模式" id="modes" '+(ticket?'disabled':'')+'>'+options(ticket?[...modes.slice(0,2),'配套实操']:modes,mode)+'</select></div>')+(!__COURSE_PACK__&&exam?btn('任务单','paperToggle','soft'):'')+btn('AI 助教','coach','coachBtn')+'<div class="timer">'+icon('Timer')+'<b id="elapsed">00:00</b></div>'+
 (!exam&&!fault?(__COURSE_PACK__?btn('视频跟练','follow','soft','Play'):'')+ib('原理与公式','references','BookOpen'):'')+ib('操作说明','help','HelpCircle')+btn(fault?'检验修复':exam?'提交试卷':'结束与复盘',fault?'judge':'finish','primary','ClipboardCheck')+'</header>'
 const activeTabs=()=>[...(fault?[['diagnosis','排查','Search']]:[]),...(guide?[['guide','引导','Route']]:[]),['control','调节','SlidersHorizontal'],...(ports.length?[['port','接线','Plug']]:[]),...(fault?[]:[['data','记录','Table2'],['analysis','处理','ChartSpline']])]
 el.innerHTML='<div class="lab">'+renderTop()+'<div class="labbody"><div class="labLeft"><div id="stage"><div id="world"></div>'+
 '<div class="viewbar"><div class="glass row"><select aria-label="镜头" id="views">'+options((p.views||[['全景']]).map(x=>x[0]),0)+'</select>'+ib('拉近','zoomIn','Plus')+ib('拉远','zoomOut','Minus')+ib('恢复全景','home','Scan')+'</div><div class="glass row">'+ib('撤销操作','undo','Undo2')+ib('重置当前任务','reset','RotateCcw')+ib('全屏','full','Maximize')+ib('收起或打开侧栏','fold','PanelRightClose')+'</div></div>'+
 lensHtml()+
 '<div id="bottomStage"><div id="wirehelp" hidden></div><div id="dial" hidden></div><div id="screens"></div></div></div>'+
 '<div class="instrumentStrip">'+ib('切换辅助读数','blind',d.blind?'EyeOff':'Eye')+'<div id="readings"></div><div class="row">'+(fault?btn('排查笔记','tab:diagnosis','primary','Search'):ib('查看实验记录','tab:data','NotebookPen')+btn('记录读数','sample','primary','Plus','title="按 R 记录一次"'))+'</div></div></div>'+
 '<aside class="labside"><div class="goal"><div class="row between"><span class="over">'+(fault?'恢复目标':exam?'试题要求':'本次任务')+'</span>'+(mode===1?btn(benchName(s.bench)+' · 换台','bench','benchButton','Shuffle'):s.bench?'<small class="benchNow">'+benchName(s.bench)+'</small>':'')+'<small id="rowcount"></small></div><p>'+esc(fault?.goal||p.goal)+'</p></div><div class="labtabs">'+activeTabs().map(([x,t,i])=>btn(t,'tab:'+x,'plain',i)).join('')+'</div><div id="panel"></div></aside></div></div>'
 const $l=q=>$(q,el)
 const panel=$l('#panel')
 const body=$l('.labbody')
 if(sheet){
  $l('.lab').classList.add('deskLab')
  $l('.goal .over').textContent='实验台'
  $l('.goal p').textContent=id===17?'按卷面要求调出波形与图形，分别留存操作，无需额外抄录波形码。':id===1?'按卷面要求调节望远镜，完成后留存操作。':id===7&&sheet.list.some(k=>['7-108','7-105'].includes(k))?'按卷面要求调出 X-Y 图。记录类型选同向直线（2π），保持频率不变，沿一个方向连续测量。':id===28?'自动扫描后切换到手动测量，按卷面记录两峰的电压与板流。':id===9&&vi?'按卷面记录室温与定标数据。定标记 0，热敏记 1。':p.goal
 }
 function switchTo(l,v,t,m){
  save(true);go(__COURSE_PACK__&&m===2?'exams/'+l:labRoute(l,v,t,m))
 }
 if(!fault&&!sheet){
 $l('#versions').onchange=e=>{const v=+e.target.value;switchTo(id,v,Math.max(0,make(v).tasks.indexOf(p.tasks[ti])),mode)}
 $l('#tasks').onchange=e=>switchTo(id,vi,+e.target.value,mode)
 $l('#modes').onchange=e=>switchTo(id,vi,ti,+e.target.value)
 }
 $l('#views').onchange=e=>stage.go(+e.target.value)
 function shortValue(k,val=s[k]){
  const c=p.controls[k]
  if(!c)return ''
  if(c.button)return '按下'
  return c.options?c.options[val]??'—':String(val)+(c.unit?' '+c.unit:'')
 }
 function timed(){
  $l('#elapsed').textContent=clock(exam?timeLeft():d.elapsed)
  if(exam&&timeLeft()<=0){if(ending)$$('dialog.ask[open]').forEach(d=>d.close());else finish(true)}
 }
 function observe(){
  const text=d.blind?'<small>辅助读数已隐藏 · 请直接读表</small>':(o.readings||[]).map(([n,v])=>'<div><small>'+esc(n)+'</small><strong>'+esc(v)+'</strong></div>').join('')
  if(text!==lastObs){$l('#readings').innerHTML=text||'<small>从目镜或仪表直接读数</small>';lastObs=text}
 }
 function remember(text,type='act',changeKey,row,ends,continuous=false){
  coach?.action(text,type,changeKey,continuous)
  const now=d.elapsed,prev=d.log.at(-1)
  const step=(prev?.step||0)+1
  const line={t:Math.round(now),text,type,step}
  if(!fault)line.s=clone(row?.s||s)
  if(ends)line.ends=ends
  if(row){row.step=step;line.t=row.t;line.bad=!row.accurate||!row.valid}
  if(type==='row'||type==='wire')line.issues=[...(row?.issues||o.issues||[])]
  if(changeKey&&prev?.key===changeKey&&(continuous||!p.controls[changeKey]?.options&&!p.controls[changeKey]?.button&&now-(prev.when??prev.t)<.75)){
   Object.assign(prev,line,{when:now,step:prev.step??step})
  }else d.log.push({...line,key:changeKey,when:now})
  if(d.log.length>300)d.log.splice(0,d.log.length-300)
  d.date=Date.now();save()
 }
 function trackIssues(){
  for(const msg of o.issues||[])if(!seenIssues.has(msg))d.issues[msg]=(d.issues[msg]||0)+1
  seenIssues=new Set(o.issues||[])
 }
 function armUndo(k){
  if(d.undo.at(-1)?.key===k&&d.elapsed-d.undo.at(-1).at<.65&&k!=='wires'&&!p.controls[k]?.options&&!p.controls[k]?.button)return
  d.undo.push({key:k,at:d.elapsed,s:clone(s)});if(d.undo.length>24)d.undo.shift()
 }
 function change(k,val,continuing=false,count=1){
  const c=p.controls[k]
  if(!c||!Number.isFinite(val))return
  if(!c.button){
   const step=c.step||1,base=c.min??0
   const next=clamp(+(base+Math.round((val-base)/step)*step).toPrecision(12),base,c.options?c.options.length-1:c.max)
   if(next===s[k])return
  }
  const feedback=p.feedback?.(k,s)
  if(feedback){syncControls();toast(feedback);return}
  if(!continuing||d.log.at(-1)?.key!==k)armUndo(k)
  if(!adj(s,p,k,val))return
  if(c.button)for(let i=1;i<count;i++)adj(s,p,k,s[k]+1)
  refresh(true)
  const driven=c.button&&['up','down'].includes(k)?(id===28?['f','bias','ret','u'][s.sel]:'volts'):null
  remember(c.label+'　'+(driven?label(driven)+' '+shortValue(driven):shortValue(k)),'control',k,null,null,continuing)
  if(!continuing&&(c.button||c.options))clickTone()
 }
 function repeat(k,ms,first,direction=1){
  const c=p.controls[k]
  if(!c||ending||closed)return
  const fine=id===32&&s.span&&c.button
  const steps=id===23&&k==='angle'?(ms<1700?1:2):ms<1300?1:ms<2300?(fine?5:1):fine?35:c.button?1:5
  change(k,s[k]+direction*(c.button?1:steps*c.step),!first,steps)
 }
 let traceIndex=-1
 function traceWire(i){
  traceIndex=i;stage.trace(i)
  $$('.wireRow',panel).forEach((row,j)=>{
   row.classList.toggle('traced',i===j)
   $('button',row)?.setAttribute('aria-pressed',String(i===j))
  })
 }
 function dress(i,bend){
  if(!s.wires[i]||(!bend&&!s.bends?.[i]))return
  armUndo('wires')
  const bends=s.wires.map((pair,j)=>j===i?bend:s.bends?.[j]||null)
  if(bends.some(Boolean))s.bends=bends
  else delete s.bends
  traceWire(-1);stage.draw(s,o,true)
  remember((bend?'整理导线　':'恢复走线　')+s.wires[i].map(portName).join(' ↔ '),'act',null,null,s.wires[i])
  if(tab==='port')wirePanel()
 }
 function wireEdit(w,text,newPair=null){
  traceWire(-1)
  const ends=newPair||(w.length>s.wires.length?w.at(-1):s.wires.find(pair=>!w.includes(pair)))
  armUndo('wires');matchBends(s,w);adj(s,p,'wires',w);selected='';refresh(true);remember(text,'wire',null,null,ends);clickTone(230)
  if(tab==='port')wirePanel()
  showWire()
 }
 function connect(x,y){
  if(x===y||linked(s,x,y)){selected='';showWire();toast(x===y?'已取消选端':'这两个端子已相连，点导线可拔下。');return}
  wireEdit([...s.wires,[x,y]],'接线　'+portName(x)+' ↔ '+portName(y))
 }
 function repatch(i,from,to){
  const old=s.wires[i]
  if(!old||!old.includes(from)||to===from)return
  const next=old.map(key=>key===from?to:key)
  if(next[0]===next[1]||linked(s,...next)){toast('没有改接，已保留原接线。');return}
  const w=s.wires.slice()
  w[i]=next
  wireEdit(w,'改接　'+portName(from)+' → '+portName(to)+'　·　另一端 '+portName(next.find(k=>k!==to)),next)
 }
 function port(k){
  active='';$l('#dial').hidden=true
  if(selected)connect(selected,k)
  else {selected=k;showWire()}
 }
 function showWire(){
  const hint=$l('#wirehelp');hint.hidden=!selected
  hint.innerHTML=selected?icon('Link')+'<span>'+esc(portName(selected))+'　选择另一端</span>'+ib('取消接线','cancel','X'):''
  $$('[data-act^="port:"]',panel).forEach(b=>b.classList.toggle('pressed',b.dataset.act==='port:'+selected))
  mark()
 }
 function examplePanel(open){
  if(!exampleWires.length)return ''
  const {part,pairs}=exampleWires[wirePage]
  return '<details class="demoWire" '+(open?'open':'')+'><summary>查看示例接线</summary><p>选择一个阶段，对照两端。点两侧端子名即可动手接线。绿色对勾只表示两点导通，等效接法也可完成实验。</p>'+
    (exampleWires.length>1?'<select id="wirePage" aria-label="接线阶段">'+options(exampleWires.map(e=>pad(e.i+1)+'　'+e.part.title),wirePage)+'</select>':'')+
    pairs.map(([x,y])=>{
     const ok=net(s,x,y)
     return '<div class="examplePair '+(ok?'ok':'')+'">'+btn(esc(portName(x)),'port:'+x,selected===x?'pressed':'')+'<i>'+(ok?icon('Check',16):'↔')+'</i>'+btn(esc(portName(y)),'port:'+y,selected===y?'pressed':'')+'</div>'
    }).join('')+'<p>'+esc(part.text)+'</p>'+btn('看此步示范','demo:'+exampleWires[wirePage].i,'plain','Play')+'</details>'
 }
 function wirePanel(){
  const was=$('.demoWire[open]',panel),scroll=panel.scrollTop
  panel.innerHTML=examplePanel(!!was)+'<p class="sub">点两端接线，拖插头改接，Shift 拖动另接。拖线身可理线。点线名标亮两端，点 × 拔线。</p><div class="ports">'+ports.map(([k,n])=>'<div><button data-act="port:'+k+'" class="'+(selected===k?'pressed':'')+'"><i style="--plug:'+esc(stage?.k.ports[k]?.color?.isMaterial?'#8f9c9d':stage?.k.ports[k]?.color||'#474848')+'"></i>'+esc(n)+'</button>'+ib('定位端子','jack:'+k,'Focus')+'</div>').join('')+'</div><div class="row between"><h3>已接 '+s.wires.length+' 根线</h3>'+btn('全部拔下','unplug','plain danger')+'</div>'+
  '<div class="stack tight">'+s.wires.map(([x,y],i)=>'<div class="wireRow"><button data-act="trace:'+i+'" aria-pressed="false" title="跟踪这根导线"><em style="background:'+esc(p.wireColor?.(x,y)??cordColors[i%cordColors.length])+'"></em><span>'+esc(portName(x))+' ↔ '+esc(portName(y))+'</span></button>'+(s.bends?.[i]?ib('恢复走线','lay:'+i,'RotateCcw'):'')+ib('拔下','remove:'+i,'X')+'</div>').join('')+'</div>'
  traceWire(traceIndex)
  if($l('#wirePage'))$l('#wirePage').onchange=e=>{wirePage=+e.target.value;wirePanel()}
  panel.scrollTop=scroll
 }
 function ctrlHtml(k,mini=false){
  const c=p.controls[k],title=esc(c.label),id=esc(k)
  let content
  if(c.options)content='<select aria-label="'+title+'" data-val="'+id+'">'+(c.order?c.order.map(i=>'<option value="'+i+'"'+(s[k]===i?' selected':'')+'>'+esc(c.options[i])+'</option>').join(''):options(c.options,s[k]))+'</select>'
  else if(c.button)content=btn('按下','push:'+id,'soft')
  else content='<div class="numControl">'+ib('减一格','dec:'+id,'Minus')+'<input aria-label="'+title+'" type="number" data-val="'+id+'" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'" value="'+s[k]+'">'+(c.unit?'<small>'+esc(c.unit)+'</small>':'')+ib('加一格','inc:'+id,'Plus')+'</div>'
  return '<div class="control" data-key="'+id+'"><div class="row between"><label>'+title+'</label><div class="row tight">'+(stage&&stage.find(k)?ib('定位到仪器','focus:'+id,'Focus'):'')+(mini?ib('关闭精调','hideControl','X'):'')+'</div></div>'+content+(!c.options&&!c.button?'<input aria-label="'+title+' 滑动调节" data-range="'+id+'" type="range" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'" value="'+s[k]+'">':'')+(c.hint&&!exam?'<small>'+esc(c.hint)+'</small>':'')+'</div>'
 }
 function syncControls(){
  for(const x of $$('[data-val],[data-range]',el)){
   if(x===document.activeElement&&x.type==='number')continue
   const v=s[x.dataset.val||x.dataset.range]
   if(x.value!==String(v))x.value=v
  }
 }
 function adjustment(k,click=true){
  const c=p.controls[k]
  if(!c)return
  if(click&&c.button){change(k,(s[k]||0)+1);return}
  if(click&&c.options?.length===2)change(k,1-s[k])
  const dock=$l('#dial');active=k;dock.hidden=false;dock.innerHTML=ctrlHtml(k,true)
  mark()
 }
 function controlsPanel(){
  panel.innerHTML=groups.map((name,i)=>'<section class="group"><h3>'+esc(name)+'</h3>'+controls.filter(([,c])=>(c.group||'调节')===name).map(([k])=>ctrlHtml(k)).join('')+'</section>').join('')||'<p>直接操作场景内的器材。</p>'
 }
 function mark(){
  const next=guide?check.find(a=>!a[2])?.[3]:''
  stage?.highlight(active||next,selected)
 }
 function guidePanel(force=false){
  const current=check.findIndex(a=>!a[2]),count=check.filter(q=>q[2]).length
  const state=JSON.stringify([check,o.issues])
  if(!force&&state===lastGuide)return
  lastGuide=state
  const was=$('.diagnose[open]',panel),scroll=panel.scrollTop
  const ix=current<0?demo.steps.length-1:links[current]??0
  const intro=d.replay?'<section class="assist"><b>从操作回放接手</b><p>'+esc(d.replay)+'</p><p>已恢复当时的设置。此轮仅用于强化，不计入最佳成绩。</p></section>':d.training?'<section class="assist"><b>接手练习　'+esc(d.training.title)+'</b><p>'+esc(demo.steps[d.training.step]?.text)+'</p><p>已载入 '+d.training.shared+' 行示范数据，不计入最佳成绩。</p>'+btn('重看这步','demo:'+d.training.step,'soft','Play')+'</section>':''
  panel.innerHTML=intro+'<div class="row between"><b>操作检查</b><small>'+count+' / '+check.length+' 项满足</small></div><div class="steps">'+check.map(([title,text,ok,k],i)=>'<section class="'+(ok?'passed':current===i?'current':'')+'"><i>'+(ok?icon('Check',14):i+1)+'</i><div><strong>'+esc(title)+'</strong>'+(current===i||mode===3?'<p>'+esc(text)+'</p>'+(k&&stage?.find(k)?btn('定位','focus:'+k,'plain','Focus'):'')+(k&&p.controls[k]?btn('精调','edit:'+k,'plain','SlidersHorizontal'):''):'')+'</div></section>').join('')+'</div>'+
  '<div class="coachBtns">'+btn('分步示范','demo:0','soft','Play')+(ix>0&&current>=0?btn('只看这步','demo:'+ix,'','Focus'):'')+'</div>'+
  (current<0?btn('操作达标，填写结果','tab:analysis','primary wide','ArrowRight'):'')+
  '<details class="diagnose" '+(was||mode===3?'open':'')+'><summary>排查当前设置</summary>'+(o.issues?.length?o.issues.map(t=>'<p>'+esc(t)+'</p>').join(''):'<p>当前没有仪器告警。仍需核对题设与记录。</p>')+'</details>'+
  '<details><summary>原理与数据处理</summary><p>'+esc(p.theory)+'</p></details>'+'<div class="row wrap">'+btn('复习公式','references','','BookOpen')+(__COURSE_PACK__?btn('配套笔试','companion','soft','NotebookPen'):'')+'</div>'
  panel.scrollTop=scroll
 }
 function refresh(hard=false){
  const wasMoving=!!s.movement
  o=meterReading(s,p.evaluate(s),!hard)
  if(hard)trackIssues()
  if(wasMoving&&!s.movement)hard=true
  if(hard||tt>stamp+140){
   check=p.check(s,o,rows);stamp=tt
   if(tab==='guide')guidePanel()
   observe();syncControls();mark()
  }
  if(hard&&stage){stage.draw(s,o,true);scope.update()}
 }
 function showTab(x){
  if(tab==='compare')compare?.leave()
  if(tab==='port'&&x!=='port')traceWire(-1)
  if(x!=='data'&&lastSample)updateSample(null)
  tab=x
  $$('.labtabs button',el).forEach(b=>b.classList.toggle('active',b.dataset.act==='tab:'+x))
  if(x==='diagnosis')diagnosis.show()
  if(x==='guide')guidePanel(true)
  if(x==='control')controlsPanel()
  if(x==='compare')compare?.show()
  if(x==='port')wirePanel()
  if(x==='data')dataPanel()
  if(x==='analysis')analysisPanel()
  panel.scrollTop=0
 }
 function updateCount(){
  desk?.update(true)
  $l('#rowcount').textContent=fault?'故障 '+pad(fault.n+1):rows.length+' 条记录'
 }
 function analyze(){
  curve=p.analyze(rows)
  updateCount()
  if(tab==='analysis')analysisPanel()
  if(tab==='data')dataPanel()
  check=p.check(s,o,rows)
  if(tab==='guide')guidePanel(true)
  mark();save()
 }
 function sample(){
  if(ending||fault)return
  if(d.manual){body.classList.remove('folded');showTab('data');return}
  const r={v:[...o.values],ref:[...o.values],valid:!!o.valid,s:clone(s),t:Math.round(d.elapsed),issues:[...o.issues||[]]}
  if(guide&&!d.blind&&db.config.auto!==false){appendRow(r);return}
  r.display=d.blind?[]:structuredClone(o.readings||[])
  r.v=p.columns.map(()=>null)
  d.manual=r;body.classList.remove('folded');showTab('data');save()
  $('[data-manual]',panel)?.focus()
 }
 function appendRow(r){
  rows.push(markRow(p,r));d.manual=null
  if(rows.length>1000){rows.pop();toast('本表已记满 1000 行。请导出数据，或删除无需保留的行后再记。');return}
  const issue=!r.valid||!r.accurate
  remember('记录 #'+rows.length+'　'+r.v.map(x=>x??'—').join(' / '),'row',null,r)
  if(issue)d.log.at(-1).issues=[...r.issues,...(!r.accurate?['抄录值与当时的仪器输出不一致。']:[])]
  analyze();clickTone(790)
  if(!exam&&issue)toast('已保留第 '+rows.length+' 条原始记录，可在记录页查看原因。')
  else toast('已记入第 '+rows.length+' 行',1400)
 }
 let lastSample=null
 function updateSample(r){
  if(lastSample===r)return
  lastSample=r
  scope.capture(r?.t,r?copy=>{
   // Use the state at R, never the answer values. Restore the live kit after copying.
   const k=stage.k
   try{k.update(r.s,measured(id,vi,ti,r.s,p.evaluate(r.s)),r.s.time,true);copy()}
   finally{k.update(s,o,s.time,true)}
  }:null)
 }
 function dataPanel(){
  const r=d.manual
  updateSample(r)
  const recordType=id===7&&p.controls.stage?(r?'<p class="sub">本次记录类型　'+esc(shortValue('stage',r.s.stage))+'</p>':'<div class="manualStage">'+ctrlHtml('stage')+'</div>'):''
  panel.innerHTML=recordType+(r?'<div class="manual"><div class="row between"><h3>抄录快照 · '+clock(r.t)+'</h3>'+ib('取消记录','discard','X')+'</div><p class="sub">按取样瞬间的仪器状态填写。只填数值，保留正负号。'+(p.holdForEntry?'抄录期间暂停温度变化，考试计时继续。':'')+'</p>'+(!d.blind&&r.display?.length?'<div class="sampleReadouts">'+r.display.map(([label,value])=>'<span>'+esc(label)+' <b>'+esc(value)+'</b></span>').join('')+'</div>':'')+btn('查看取样画面','sampleView','soft sampleView','Camera')+'<div class="manualGrid">'+p.columns.map((c,i)=>'<label>'+esc(c)+'<input type="text" inputmode="decimal" autocomplete="off" data-manual="'+i+'" value="'+esc(r.v[i])+'"></label>').join('')+'</div><div class="row">'+(!exam&&!d.blind?btn('代抄示数','copyValues','plain'):'')+btn('写入表格','addManual','primary','Check')+'</div></div>':'')+
  (guide&&!d.blind?'<label class="checkBox"><input id="autoread" type="checkbox" '+(db.config.auto!==false?'checked':'')+'>按记录键直接抄入仪表读数</label>':'')+
  '<div class="row between"><h3>原始记录</h3>'+btn('展开','table','plain','Expand')+'</div>'+
  recordTable(p,rows,{reverse:true,edit:true,exam})+
  (!exam?'<p class="sub">保留错读和无效点供排查。点行号回到记录瞬间，可重新测量。</p>':'')+
  '<div class="row wrap">'+btn('处理数据','tab:analysis','soft','ChartSpline')+btn('工作纸','sheet','','Calculator')+(!exam?btn('导出 CSV','csv','plain','Download'):'')+'</div>'
 }
 function analysisPanel(){
  const a=curve
  panel.innerHTML='<h3>数据处理</h3>'+btn('数据工作纸与科学计算器','sheet','wide soft','Calculator')+(exam?'':chart(a.plot))+
   '<label class="blockLabel">提交数值 · '+esc(a.label||'实验结果')+'<input id="result" value="'+esc(d.answer)+'" placeholder="请输入计算结果" inputmode="decimal"></label>'+
   '<label class="blockLabel">计算过程与实验笔记<textarea id="memo" placeholder="公式、单位、有效数字及误差来源…">'+esc(d.note)+'</textarea></label>'+
   (exam?'<p class="sub">交卷后显示参考计算与错误分析。</p>':'<details '+(guide?'open':'')+'><summary>查看计算过程</summary><p>'+esc(a.text)+'</p>'+(Number.isFinite(a.result)?'<strong>'+esc(a.label)+'　'+fmt(a.result,7)+'</strong>':'')+'</details><details><summary>公式与仪器参数</summary><p>'+esc(p.theory)+'</p></details>')+
   '<div class="row wrap">'+btn('数据表','table','','Table2')+btn(sheet?'提交整卷':'结束与复盘','finish','primary','ClipboardCheck')+'</div>'
 }
 function removeRow(i){
  rows.splice(i,1);d.worksheet?.selected?.splice(i,1);remember('删除第 '+(i+1)+' 行');analyze()
 }
 function restoreRow(i){
  const r=rows[i]
  if(!r||exam)return
  armUndo('state');stage.cancelGesture();selected='';traceWire(-1);s=d.s=clone(r.s);refresh(true);showWire();showTab('control');remember('恢复第 '+(i+1)+' 行对应的仪器状态')
  if(!r.accurate||!r.valid)toast(r.issues[0]||'请再次核对示数和单位。')
 }
 function table(){
  const pop=modal('原始数据 · '+a.name,'','tableDialog')
  const out=$('.modalbody',pop)
  function render(){
   out.innerHTML=recordTable(p,rows,{edit:true,exam})+(!exam?'<div class="row end">'+btn('导出 CSV','csv','','Download')+'</div>':'')
  }
  render()
  act(pop,(action)=>{
   const [what,i]=action.split(':')
   if(what==='delete'){removeRow(+i);render()}
   if(what==='restore'&&!exam){pop.close();restoreRow(+i)}
   if(what==='csv')exportRows(a,p,rows)
  })
 }
 function tooltip(h,e){
  const box=$l('#tip');box.hidden=!h
  if(!h)return
  const r=$l('#stage').getBoundingClientRect()
  const lead=h.kind==='wire'?h.index:h.wire
  const path=lead!=null?s.wires[lead]?.map(portName).join(' ↔ '):''
  box.textContent=h.kind==='wire'?path+'　·　拖动理线，点击拔线':h.kind==='port'?(path&&!selected?portName(h.key)+'　·　拖动插头改接':portName(h.key)):h.kind==='screen'?(id===1&&h.index===1?'点击放大 · 上下拖动眼位':'点击放大观察'):label(h.key)+'　'+shortValue(h.key)
  box.style.left=Math.max(4,Math.min(r.width-box.offsetWidth-6,e.clientX-r.left+13))+'px'
  box.style.top=Math.max(6,e.clientY-r.top-42)+'px'
 }
 function pick(h){
  if(h.kind==='port')port(h.key)
  if(h.kind==='control'){
   const clicked=p.clickControl?.(s,h)
   if(Number.isFinite(clicked))change(h.key,clicked)
   else adjustment(h.key)
  }
  if(h.kind==='screen')viewScreen(h.index)
  if(h.kind==='wire')removeWire(h.index)
 }
 function removeWire(i){
  const w=s.wires[i]
  if(w)wireEdit(s.wires.filter((_,j)=>i!==j),'拔线　'+w.map(portName).join(' ↔ '))
 }
 const disposeHold=holdPanel(el,['up','down'],repeat)
 stage=station($l('#world'),p,{hover:tooltip,pick,connect,repatch,dress,adj:change,repeat,lost:()=>toast('三维画面已中断，进度已自动保存。请刷新页面恢复。')})
 const scope=watchScreen(el,stage,id,vi,id===1?n=>change('eyeShift',n):null,exam),viewScreen=scope.open
 if(__COURSE_PACK__&&!exam&&!fault){
  practice=bindPractice(id,preferred[id]?.[vi]??a.videos[0].id)
  compare=compareController(panel,id,vi,{views:p.views,value:()=>$l('#views').value,set:i=>{stage.go(i);$l('#views').value=i}},guide?()=>{const at=check.findIndex(q=>!q[2]);return demo.steps[at<0?demo.steps.length-1:links[at]??0]}:null)
  $l('#screens').insertAdjacentHTML('beforeend',btn('边看边做','tab:compare','glass','Camera'))
 }
 if(fault){
  diagnosis=troubleshoot(fault,p,d,problem,stage,el,()=>s,()=>{body.classList.remove('folded');showTab('diagnosis')})
 }
 function help(){
  modal('如何操作实验台','<div class="stack"><h3>视角与调节</h3><p>拖动空白处旋转，滚轮缩放，右键拖动平移，双击仪器外壳拉近。可从左上角切换特写。点旋钮打开精调，按住上下或左右拖动调节，Shift 可减速。点开关切挡。长按侧栏加减键或仪器上的电压上下键可连续调节。</p><h3>接线与观察</h3><p>依次点选两个插座或直接拖线。拖动线身移开挡住仪表的线，不改变接法。点按线身拔线。理线后可从接线列表恢复走线。拖动插头到另一个端子改接，松在空白处会放回。按住 Shift 拖动可在同一端子另接导线。悬停线身或点侧栏的线名可查找两端。点屏幕、数码管或左下角视窗放大，拖动视窗标题可移动，双击画面可放大或还原。手动记录时可以切换到取样画面，查看按下记录键时的读数。'+([7,17,28].includes(id)?'示波器放大窗内点尺子开启辅助线，拖线或用方向键精调。考试时需自行读格。':'')+(id===1?'在目镜内上下拖动可移动眼位，检查视差。':'')+'R 记录，Ctrl + Z 撤销最近的仪器调节，Esc 取消接线和浮窗。</p><h3>记录与模拟考</h3><p>左下角眼睛可隐藏辅助读数，关闭后从仪器上自行读数。引导可自动代抄，独立操作可按需代抄，考试须手动填写快照时的读数。模拟考试按 100 分练习，操作检查 60、记录质量 20、数值结论 20。操作未达标或数据不全时，后两项各至多 10 分。切走后考场倒计时仍继续。各设备、任务和模式分别保存。</p><h3>仿真说明</h3>'+([9,38].includes(id)?'<p>指针采用弹簧与阻尼模型，惯性和稳定时间为教学设定。偏转时观察指针回摆，静止后再读数。过早记录会保留瞬时示值，标作未稳定。可在「存档与设置」关闭惯性。</p>':'')+(s.bench?'<p>'+benchName(s.bench)+'　'+benchHint(id)+'参数在当前任务中固定。仪器初值和测量结果可能与标准示范不同。</p>':'')+'<p>'+esc(p.limitations)+'</p><small>设备依据教学示范与实拍重建。此处操作仅用于复习，真实实验须遵守课堂规程。</small></div>')
 }
 async function finish(expired=false){
  if(ending)return
  ending=true
  if(!expired){
   if(!await ask(sheet?'确认整卷交卷？':exam?'确认交卷？':'结束本次操作？',sheet?desk.message():(d.manual?'仍有一行未写入。':'')+(!d.answer.trim()?'还没有填写结论数值。':'')+'已记录 '+rows.length+' 行。提交后可以查看评分和操作回放。','提交并复盘')){ending=false;return}
  }
  if(closed)return
  check=p.check(s,o,rows);curve=p.analyze(rows)
  const n=check.filter(q=>q[2]).length,valid=rows.filter(r=>r.valid&&r.accurate).length
  const ans=num(d.answer),correct=Number.isFinite(curve.result)&&ans!=null&&Math.abs(curve.result-ans)<=(curve.tol??1e-6)+1e-12
  const ready=Number.isFinite(curve.result)&&n===check.length
  const marks=[Math.round(60*n/Math.max(1,check.length)),Math.round((ready?20:10)*valid/Math.max(rows.length,1)),correct?(ready?20:10):0]
  const record={id,vi,ti,mode,worksheet:d.worksheet,assisted:!!d.training||!!d.assisted||rows.some(r=>r.example),training:d.training,at:Date.now(),title:p.tasks[ti],variant:p.variants[vi],marks,score:marks.reduce((a,b)=>a+b),checks:check,expired,answer:d.answer,note:d.note,elapsed:d.elapsed,issues:o.issues,rows:clone(rows),log:d.log.slice(-300),s:clone(s)}
  coach?.seal(record)
  if(sheet)sealSheet(sheet,record)
  else if(ticket)savePair(record,ticket)
  db.attempts.unshift(record);db.attempts=db.attempts.slice(0,80)
  if(!record.assisted&&!sheet){
   const taskKey=[id,vi,ti].join('/')
   db.labBest??={};db.labBest[taskKey]=Math.max(db.labBest[taskKey]||0,record.score)
   if(exam){db.labExamBest??={};db.labExamBest[taskKey]=Math.max(db.labExamBest[taskKey]||0,record.score)}
  }
  delete db.drafts[key];save(true)
  $$('dialog[open]').forEach(x=>x.close())
  // A completed attempt must not become a fresh timer via the Back button.
  location.replace(sheet?'#sheet/'+sheet.start:'#report/'+record.at)
 }
 function reset(){
  if(fault){delete db.faultDrafts[fault.n];save(true);go('repair/'+fault.n);return}
  if(sheet)sheet.pins={}
  if(exam)db.drafts[key]={...emptyState(p,s.bench),coach:d.coach,ticket:d.ticket,blind:d.blind,finish:d.finish,elapsed:d.elapsed,began:d.began}
  else if(mode===1)db.drafts[key]={...emptyState(p,s.bench),blind:d.blind}
  else delete db.drafts[key]
  save(true);go('lab/'+key)
 }
 function undo(){
  const old=d.undo.pop()
  if(!old)return toast('暂无可撤销的调节')
  stage.cancelGesture();s=d.s=migratePanel(old.s,p);selected='';traceWire(-1);refresh(true);showWire();if(tab==='port')wirePanel()
  remember('撤销上一步调节')
 }
 function submitManual(){
  if(!d.manual)return
  const v=d.manual.v.map(num)
  if(v.some(x=>x==null)){toast('请把每一列都填成数字。');return}
  appendRow({...d.manual,v})
 }
 const off=act(el,async(action,b)=>{
  const [what,k]=action.split(':')
  if(what==='coach')coach.toggle()
  else if(what==='paperToggle')desk?.toggle()
  else if(what==='exit')go(sheet?'exams':fault?'faults':ticket?'round/'+ticket:exam?'exams':'labs')
  else if(what==='bench'&&mode===1)chooseBench(id,s.bench||0,n=>{
   if(closed)return
   db.drafts[key]={...emptyState(p,n),blind:d.blind}
   save(true);go('lab/'+key)
  },true)
  else if(what==='judge'&&fault)diagnosis.judge()
  else if(what==='reason'&&fault)diagnosis.reason()
  else if(what==='hint'&&fault)diagnosis.recordHint()
  else if(what==='finish')finish()
  else if(what==='tab'){body.classList.remove('folded');showTab(k)}
  else if(what==='demo'&&guide)go('demo/'+[id,vi,ti,+k,mode].join('/'))
  else if(what==='companion'&&guide)companion([id,vi,ti].join('/'),p.tasks[ti])
  else if(what==='follow')practice?.start()
  else if(what==='floatSide'&&practice){
   practice.start({id:+$l('#cpSource').value,second:$l('.cpPlayer video').currentTime,remake:isReconstruction($l('.cpPlayer video').src)})
   showTab('control')
  }
  else if(what==='references'&&!exam)references(id)
  else if(what==='reset'){
   if(await ask('重置当前实验？','仅重置此设备、任务和模式的操作及未提交数据。已完成的复盘保留。'+(exam?'考试计时不会重置。':''),'重置'))reset()
  }else if(what==='help')help()
  else if(what==='fold')body.classList.toggle('folded')
  else if(what==='full'){
   if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()
  }else if(what==='home'){stage.go();$l('#views').value='0'}
  else if(what==='zoomIn'||what==='zoomOut')stage.zoom(what==='zoomIn'?.71:1.39)
  else if(what==='focus'||what==='jack'){
   stage.focus(k,what==='jack')
   if(what==='focus'&&k==='offset'&&id===23&&s.item!==3)toast('台上还没有三棱镜，已定位到载物台。')
  }
  else if(what==='undo')undo()
  else if(scope.onAction(what,k))return
  else if(what==='hideControl'){active='';$l('#dial').hidden=true;mark()}
  else if(what==='edit')adjustment(k,false)
  else if(what==='port')port(k)
  else if(what==='cancel'){selected='';showWire()}
  else if(what==='trace')traceWire(traceIndex===+k?-1:+k)
  else if(what==='remove')removeWire(+k)
  else if(what==='lay')dress(+k,null)
  else if(what==='unplug'&&s.wires.length&&await ask('拔下所有导线？','可用撤销按钮恢复原来的接法。','全部拔下'))wireEdit([],'全部拔下')
  else if(what==='inc'||what==='dec'||what==='push')change(k,s[k]+(what==='dec'?-1:1)*(p.controls[k].step||1))
  else if(what==='blind'){
   d.blind=!d.blind;save();observe();b.innerHTML=icon(d.blind?'EyeOff':'Eye')
   b.title=d.blind?'显示辅助读数':'隐藏辅助读数'
   b.setAttribute('aria-label',b.title)
   if(tab==='data')dataPanel()
   toast(d.blind?'已隐藏辅助读数，请从仪器上读数并手填。':'已显示辅助读数。')
  }
  else if(what==='sample')sample()
  else if(what==='discard'){d.manual=null;save();dataPanel()}
  else if(what==='copyValues'&&!exam&&!d.blind){d.manual.v=[...d.manual.ref];dataPanel()}
  else if(what==='addManual')submitManual()
  else if(what==='delete')removeRow(+k)
  else if(what==='restore')restoreRow(+k)
  else if(what==='table')table()
  else if(what==='sheet')worksheet(p,rows,d,exam)
  else if(what==='csv')exportRows(a,p,rows)
 })
 el.oninput=e=>{
  const x=e.target
  if(x.dataset.range)change(x.dataset.range,+x.value)
  if(x.dataset.manual!=null&&d.manual)d.manual.v[+x.dataset.manual]=x.value
  if(x.id==='result'){d.answer=x.value;coach?.action('提交数值 '+x.value,'answer','result',true)}
  if(x.id==='memo'){d.note=x.value;coach?.action('编辑计算过程','answer','memo',true)}
  if(x.id==='autoread')db.config.auto=x.checked
  save()
 }
 const editValue=x=>{
  const k=x.dataset.val
  if(!k)return
  const n=num(x.value);if(n!==null)change(k,n);x.value=s[k]
 }
 el.onchange=e=>editValue(e.target)
 const keyboard=e=>{
  if($('dialog[open]'))return
  if(e.target.matches('input,select,textarea,video')){
   if(e.key==='Enter'&&e.target.matches('[data-val]')){editValue(e.target);e.target.blur()}
   if(e.key==='Enter'&&e.target.matches('[data-manual]')){
    const next=$l('[data-manual="'+(+e.target.dataset.manual+1)+'"]')
    if(next)next.focus();else submitManual()
   }
   return
  }
  if(e.key==='Escape'){selected=active='';showWire();viewScreen(-1);$l('#dial').hidden=true}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  if(!fault&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r'&&!e.repeat)sample()
 }
 document.addEventListener('keydown',keyboard)
 let last=performance.now(),counterTime=last,storeTime=last,lensTime=last,paintTime=last
 function loop(now){
  if(closed)return
  tt=now
  const elapsed=Math.max(0,(now-last)/1000),delta=Math.min(.25,elapsed)
  last=now
  if(now-counterTime>400){timed();counterTime=now}
  if(!document.hidden&&!$('dialog[open]')&&!ending){
   d.elapsed+=elapsed;s.time+=elapsed
   const hold=p.holdForEntry&&d.manual&&tab==='data'
   let changed=!hold&&p.tick?.(s,delta)
   if(!hold&&elapsed>delta&&p.tick)for(let rest=Math.min(elapsed-delta,2);rest>1e-5;rest-=.2)changed=p.tick(s,Math.min(.2,rest))||changed
   const live=changed||!!s.movement||id===7&&(s.scope||s.loose||s.mode&&s.on)||id===17&&s.power||id===28&&s.run
   if(changed||s.movement||live&&now-stamp>85)refresh()
   if(now-paintTime>=15||changed){stage.draw(s,o,false,live);paintTime=now}
   if(now-lensTime>40){
    scope.update()
    lensTime=now
   }
   if(now-storeTime>5000){save();storeTime=now}
  }
  raf=requestAnimationFrame(loop)
 }
 const visChange=()=>{last=performance.now()}
 document.addEventListener('visibilitychange',visChange)
 const inspect=()=>({state:s,o,checks:p.check(s,o,rows)})
 if(sheet)desk=mountDesk(el,sheet,p,d,{read:inspect,log:remember,answer:k=>coach?.action('修改卷面作答 '+k,'answer',k,true),measure:record=>record?sample():showTab('data')})
 if(!__COURSE_PACK__&&exam)desk=mountTaskPage(el,p,d,()=>showTab('data'),()=>showTab('analysis'))
 coach=mountCoach(el,{read:inspect,p,d,id,vi,ti,exam,sheet,name:a.name,task:p.tasks[ti]})
 updateCount();showTab(tab);timed();refresh(true)
 if(fault?.screen!=null)viewScreen(fault.screen)
 raf=requestAnimationFrame(loop)
 return ()=>{
  closed=true;desk?.dispose();coach?.dispose();off();disposeHold();el.onchange=el.oninput=null;document.removeEventListener('keydown',keyboard)
  document.removeEventListener('visibilitychange',visChange);practice?.dispose();compare?.leave();scope.destroy()
  cancelAnimationFrame(raf);stage.destroy();save(true)
 }
}

