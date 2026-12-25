import {$,$$,btn,icon,esc,pad,clock,date,save,db,act,go,toast,ask,shuffled} from './core.js'
import {mountReportCoach} from './coach.js'
import {index,judge,sources} from './bank.js'
import {newSession,grade} from './quiz.js'
import {inkBar,mountInk,inkImage} from './ink.js'
import {mediaAction} from './library.js'
import {sets,groups,routeFor,sourceName,pinCheck,rowCheck,selectedRows} from './examSet.js'
import makers from './makers.js'
import qCurve from 'exam-curve'

const findSet=s=>sets.find(x=>x.code===s.code)
const label=x=>x.code+'　'+x.lab+' · '+x.title
const variant=x=>makers[x.id]().variants
const past=()=>db.sheetHistory||[]
const total=s=>Math.round(s.list.filter(k=>s.marks[k]===true).length*100/s.list.length)
const pending=s=>s.list.filter(k=>s.marks[k]==='wait').length
const markLabel=s=>pending(s)?pending(s)+' 题待自评':total(s)+' 分'
const hasInk=(s,k)=>s.ink[k]?.some(a=>a[0]!=='rubber')
const evidence=(s,q,rows)=>!!((!q.pin||s.pins[q.key])&&(!q.data||selectedRows(q.key,rows).length)&&(!q.written||String(s.ans[q.key]??'').trim()||hasInk(s,q.key)))
const count=(s,rows)=>findSet(s).items.filter(q=>evidence(s,q,rows)).length
const button=(a,title,c='')=>`<button type="button" class="btn ${c}" data-sheet="${a}">${title}</button>`
export function startSheet(number,which){
 if(db.sheetActive)return go('lab/'+routeFor(db.sheetActive))
 const x=sets[number]||shuffled(sets)[0]
 const s=newSession(label(x),x.items.map(q=>q.key),true,db.config.sheetMinutes||30)
 Object.assign(s,{code:x.code,route:[x.id,which??x.v,x.t,2].join('/'),pins:{},flags:{},profile:x.profile,scroll:0})
 db.sheetActive=s;save(true);go('lab/'+routeFor(s))
}
export function deskCenter(el,focus,printPapers){
 const s=db.sheetActive,old=Object.keys(db.drafts).filter(k=>k.split('/')[3]==='2'&&k!==(s&&routeFor(s)))
 let type=-1,lab=sets.some(x=>x.id===+focus)?+focus:0
 const history=past().map(r=>`<button class="paperHistory" data-act="past:${r.start}"><span>${esc(r.title)}<small>${date(r.start)} · ${clock(Math.round(r.duration/1000))}${r.expired?' · 到时收卷':''}</small></span><b>${markLabel(r)}　›</b></button>`).join('')
 el.innerHTML=`<div class="heading"><div><div class="over">全卷模拟　/　大学物理实验 Ⅰ</div><h1>模拟考试</h1><p>看题、操作、作图都在一张卷子上完成。计时和分值为练习设置。</p></div></div>
 <section class="deskHero"><div><small>${s?'未交试卷':'一张卷子 · 一个实验台'}</small><h2>${s?esc(s.title):'抽一套卷，按自己的顺序做'}</h2><p>${s?'已完成 '+count(s,db.drafts[routeFor(s)]?.rows||[])+' / '+s.list.length+' 题，离开考场后继续计时。':'9 个实验 · '+sets.length+' 套卷　｜　原卷保留题序，回忆与重组另列。'}</p></div>
 <div class="row wrap">${s?'':'<select id="sheetTime" aria-label="整卷时长">'+[15,20,25,30,40,45,60,90].map(n=>'<option value="'+n+'" '+(n===(db.config.sheetMinutes||30)?'selected':'')+'>'+n+' 分钟</option>').join('')+'</select>'}${btn(s?s.end<=Date.now()?'查看到时收卷':'继续作答':'随机抽卷','drawSheet','primary','Play')}</div></section>
 ${history?'<details class="panel deskHistory" '+(!s?'open':'')+'><summary>已交试卷 · '+past().length+'　'+(past().some(r=>pending(r))?'有待自评的题目':'')+'</summary><div>'+history+'</div></details>':''}
 <div class="deskFilter"><div class="row wrap">${['全部',...groups].map((g,i)=>btn(g,'filter:'+(i-1),i?'plain':'soft')).join('')}</div><select aria-label="按实验筛选" id="sheetLab"><option value="0">所有实验</option>${sets.slice(0,9).map(x=>'<option value="'+x.id+'">'+x.lab+'</option>').join('')}</select></div>
 <div class="deskCatalog"></div>
 <div class="row">${btn('纸笔模拟卷','printPapers','plain')}</div>
 <p class="footnote">原卷整理取自试卷照片第 5–14 页，重复页合并。考题回忆来自题库第 1 页与历年回忆，个别短题按同场考点合并。重组卷仅使用已有题目。题目出处可在交卷后逐题查看。</p>
 ${db.paper||old.length||db.papers.length?'<details class="panel deskHistory"><summary>此前的单项考试与记录</summary>'+(db.paper?btn('继续原笔试','old:quiz/mock'):'')+old.map(k=>btn('继续单项实操 · '+k.split('/')[0],'old:lab/'+k)).join('')+db.papers.map(r=>btn(esc(r.title),'old:'+(r.pair?'round/':'quiz/past-')+r.start)).join('')+'</details>':''}`
 const visible=()=>sets.filter(x=>(type<0||x.type===type)&&(!lab||x.id===lab))
 function render(){
  const items=visible()
  $('.deskCatalog',el).innerHTML=items.map(x=>{
   const prior=past().find(r=>r.code===x.code),options=variant(x),vs=x.id===9?[x.v]:options.map((_,i)=>i)
   return `<article class="deskCard"><header><b>${x.code}</b><small>${groups[x.type]}　·　${x.items.length} 题</small></header><h3>${x.lab}</h3><p>${x.title}</p><div>${vs.length>1?'<select aria-label="设备 '+x.code+'" data-equipment="'+x.code+'">'+vs.map(v=>'<option value="'+v+'" '+(v===x.v?'selected':'')+'>'+esc(options[v])+'</option>').join('')+'</select>':'<small>'+esc(options[x.v])+'</small>'}</div>
   <footer>${prior?btn(markLabel(prior),'past:'+prior.start,'plain'):'<small>'+(x.type===0?sourceName(index[x.items[0].key]):'尚未作答')+'</small>'}${btn(s?.code===x.code?'继续':'开卷','begin:'+x.number,'soft','ChevronRight')}</footer></article>`
  }).join('')||'<div class="panel empty">这个实验没有对应类别的卷子，请切换筛选。</div>'
 }
 render()
 $('#sheetLab',el).value=lab
 $('#sheetLab',el).onchange=e=>{lab=+e.target.value;render()}
 if(!s)$('#sheetTime',el).onchange=e=>{db.config.sheetMinutes=+e.target.value;save()}
 return act(el,(a,b)=>{
  const [k,n]=a.split(':')
  if(k==='filter'){type=+n;$$('.deskFilter button',el).forEach(t=>{t.classList.toggle('soft',t===b);t.classList.toggle('plain',t!==b)});render()}
  if(k==='past')go('sheet/'+n)
  if(k==='printPapers')return printPapers()
  if(k==='old')go(n)
  if(k==='drawSheet'||k==='begin'){
   if(s){if(k==='begin'&&sets[+n].code!==s.code)return toast('先交当前试卷，再开另一套。进度已保留。');return startSheet()}
   const x=k==='begin'?sets[+n]:shuffled(visible())[0]
   if(!x)return toast('当前筛选下没有试卷。')
   const v=+$('[data-equipment="'+x.code+'"]',el)?.value
   startSheet(x.number,Number.isInteger(v)?v:x.v)
  }
 })
}
function prompt(q,i){
 const x=index[q.key]
 return `<div class="deskPrompt"><b>${i+1}.</b><div><small>${[q.pin?'操作':q.data?'测量':'',q.draw?'作图':q.written?x.type==='N'?'计算':'笔答':''].filter(Boolean).join(' · ')}</small>${esc(x.q)}${q.key==='36-106'&&qCurve?'<img src="'+qCurve+'" alt="原卷所给阳极电流与励磁电流关系曲线">':''}</div></div>`
}
function dataTable(key,p,rows){
 const list=selectedRows(key,rows)
 if(!list.length)return '<div class="deskEmpty">实验台录入数据后，记录表会在这里同步。</div>'
 let header=p.columns,values=list.map(r=>r.v)
 if(key==='7-108'){header=['序号','Lᵢ / cm'];values=list.map((r,i)=>[i+1,+(r.v[1]/10).toFixed(4)])}
 return '<div class="deskTable"><table><thead><tr>'+header.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+values.map(row=>'<tr>'+row.map(n=>'<td>'+esc(n??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function article(s,q,i){
 const x=index[q.key],n=x.type==='N'
 return `<section class="deskQ" data-q="${q.key}"><button type="button" class="deskFlag" data-sheet="flag:${i}" title="标记待查">待查</button>${prompt(q,i)}
 ${q.pin?'<div class="deskOps">'+button('pin:'+i,'留存操作','soft')+'<small data-snapshot></small></div>':''}
 ${q.data?'<div data-rows></div><div class="deskOps">'+button('measure','记录读数','soft')+button('table','查表','plain')+'</div>':''}
 ${q.draw?inkBar():''}
 ${q.written?'<label class="deskField">'+(n?'<input type="text" inputmode="decimal" autocomplete="off" placeholder="填写数值"':'<textarea rows="'+(q.draw?2:3)+'" placeholder="'+(q.draw?'图注、公式或说明':'在此填写答案与计算过程')+'"')+' aria-label="第 '+(i+1)+' 题答案" data-answer="'+q.key+'"'+(n?' value="'+esc(s.ans[q.key]||'')+'"><span>'+esc(x.unit||'')+'</span>':'>'+esc(s.ans[q.key]||'')+'</textarea>')+'</label>':''}</section>`
}
export function mountDesk(root,s,p,d,api){
 const spec=findSet(s),host=$('.labbody',root),sheet=document.createElement('aside')
 sheet.className='examPage'
 sheet.setAttribute('aria-label','整张试卷')
 sheet.innerHTML=`<header class="deskHandle"><strong>${icon('FileText',16)} 试卷 ${spec.code}</strong>${button('small','A−','plain')}${button('large','A＋','plain')}${button('float','浮窗','soft')}${button('hide','收起','plain')}</header>
 <div class="deskJump">${spec.items.map((q,i)=>button('jump:'+i,i+1)).join('')}<small></small></div>
 <div class="deskScroll"><div class="deskTitle"><small>西安理工大学　·　大学物理实验（一）</small><h2>${spec.lab}　模拟试卷</h2><p>${groups[spec.type]}　｜　${Math.round((s.end-s.start)/60000)} 分钟　｜　满分 100</p></div>
 <div class="deskNote">操作题调好后点「留存操作」，测量题在实验台记录。笔答、作图直接写在卷上。${esc(spec.note||'')}</div>
 ${spec.items.map((q,i)=>article(s,q,i)).join('')}
 <footer>—　全卷共 ${s.list.length} 题　—</footer></div><div class="deskGrip" title="拖动调整卷面宽度"></div>`
 host.append(sheet)
 const scroll=$('.deskScroll',sheet),sections=$$('.deskQ',sheet),tab=$$('.deskJump button',sheet),handle=$('.deskHandle',sheet),grip=$('.deskGrip',sheet)
 const ui=db.config.deskUI??={},clamp=(n,a,b)=>Math.min(Math.max(a,n),Math.max(a,b))
 let hidden=false, floating=ui.floating??window.innerWidth<1150
 function layout(){
  const W=host.clientWidth,H=host.clientHeight,float=floating||W<970,side=Math.min(W-8,Math.max(302,Math.min(W*.44,W-740)))
  const width=float?clamp(ui.floatWidth||388,Math.min(300,W-8),W-8):clamp(ui.width||Math.round(W*.285),310,side)
  const h=float?clamp(ui.height||Math.round(H*.84),Math.min(240,H-8),H-8):H
  host.style.setProperty('--paperSpace',float||hidden?'0px':width+'px')
  sheet.hidden=hidden
  sheet.classList.toggle('deskFloat',float)
  sheet.style.width=width+'px';sheet.style.height=h+'px'
  sheet.style.left=(float?clamp(ui.x??12,0,W-width):0)+'px'
  sheet.style.top=(float?clamp(ui.y??14,0,H-h):0)+'px'
  scroll.style.fontSize=clamp(ui.size||15,13,22)+'px'
  const toggle=$('[data-sheet=float]',sheet)
  toggle.textContent=float?'停靠':'浮窗'
  toggle.disabled=W<970;toggle.title=W<970?'窗口宽度达到 970 像素时可左右并排':'切换浮窗与左右并排'
  const open=$('[data-act=paperToggle]',root)
  open.textContent=hidden?'展开试卷':'收起试卷'
 }
 function update(rowsChanged=false){
  spec.items.forEach((q,i)=>{
   const section=sections[i],pin=s.pins[q.key]
   if(q.pin)$('[data-snapshot]',section).textContent=pin?'已留存 '+clock(pin.at)+' · 可更新':'保存此刻仪器状态'
   if(q.data&&rowsChanged)$('[data-rows]',section).innerHTML=dataTable(q.key,p,d.rows)
   $('.deskFlag',section).classList.toggle('flagged',!!s.flags[q.key])
   tab[i].classList.toggle('answered',evidence(s,q,d.rows))
   tab[i].classList.toggle('flagged',!!s.flags[q.key])
  })
  $('.deskJump small',sheet).textContent='已答 '+count(s,d.rows)+' / '+s.list.length
 }
 function toggle(){hidden=!hidden;layout()}
 sheet.onclick=e=>{
  e.stopPropagation()
  const a=e.target.closest('[data-sheet]')?.dataset.sheet
  if(!a)return
  const [what,n]=a.split(':'),q=spec.items[n]
  if(what==='float'){ui.floating=floating=!floating;layout()}
  if(what==='hide')toggle()
  if(what==='small'||what==='large'){ui.size=clamp((ui.size||15)+(what==='small'?-1:1),13,22);layout()}
  if(what==='jump')scroll.scrollTop+=sections[n].getBoundingClientRect().top-scroll.getBoundingClientRect().top-8
  if(what==='flag')s.flags[q.key]=!s.flags[q.key]
  if(what==='measure'||what==='table'){
   if(floating&&host.clientWidth<970&&!hidden)toggle()
   host.classList.remove('folded');api.measure(what==='measure')
  }
  if(what==='pin'){
   const {state,o,checks}=api.read()
   s.pins[q.key]={at:Math.round(d.elapsed),ok:!!pinCheck(q.key,state,o,checks),state:structuredClone(state),readings:structuredClone(o.readings||[])}
   api.log('试卷第 '+(+n+1)+' 题 · 留存操作')
   toast('第 '+(+n+1)+' 题已留存，后续操作不会覆盖本次状态。')
  }
  update();save()
 }
 sheet.oninput=e=>{e.stopPropagation();const k=e.target.dataset.answer;if(k){s.ans[k]=e.target.value;api.answer(k);update();save()}}
 sheet.onkeydown=e=>e.stopPropagation()
 sections.forEach((section,i)=>{
  const q=spec.items[i]
  if(q.draw)mountInk(section,s.ink[q.key]??=[],()=>{api.answer(q.key);update();save()})
 })
 function drag(target,resize){
  target.onpointerdown=e=>{
   if(e.button!==0||e.target.closest('button')||(!resize&&!floating&&host.clientWidth>=970))return
   e.preventDefault();target.setPointerCapture(e.pointerId)
   const x=e.clientX,y=e.clientY,left=sheet.offsetLeft,top=sheet.offsetTop,w=sheet.offsetWidth,h=sheet.offsetHeight
   target.onpointermove=ev=>{
    const dx=ev.clientX-x,dy=ev.clientY-y
    if(resize){
     if(sheet.classList.contains('deskFloat')){ui.floatWidth=clamp(w+dx,300,host.clientWidth-left-2);ui.height=clamp(h+dy,235,host.clientHeight-top-2)}
     else ui.width=clamp(w+dx,310,host.clientWidth*.44)
    }else{ui.x=clamp(left+dx,0,host.clientWidth-w);ui.y=clamp(top+dy,0,host.clientHeight-h)}
    layout()
   }
   target.onlostpointercapture=()=>{target.onpointermove=null;save()}
  }
 }
 drag(handle,false);drag(grip,true)
 const observer=new ResizeObserver(layout);observer.observe(host)
 layout();update(true);scroll.scrollTop=s.scroll||0
 scroll.onscroll=()=>{s.scroll=scroll.scrollTop}
 return {toggle,update,dispose:()=>observer.disconnect(),message:()=>`全卷 ${s.list.length} 题，已答 ${count(s,d.rows)} 题，标记待查 ${Object.values(s.flags).filter(Boolean).length} 题。${d.manual?'仍有一行读数没有写入。':''}提交后试卷和实验台将一起封存。`}
}
export function sealSheet(s,record){
 if(s.done)return
 s.done=true;s.expired=!!record.expired;s.duration=Math.max(0,Math.min(s.end,Date.now())-s.start)
 s.record=record.at;s.rows=record.rows.map(r=>({v:r.v,valid:r.valid,accurate:r.accurate}))
 record.sheet=s.start;record.profile=s.profile
 s.auto={}
 for(const q of findSet(s).items){
  const k=q.key,question=index[k],pin=s.pins[k]
  if(q.pin||q.data){
   const ok=q.pin?!!pin?.ok:rowCheck(k,s.rows)&&(![23,28].includes(record.id)||Number.isFinite(makers[record.id](record.vi,record.ti).analyze(record.rows).result))
   s.auto[k]=ok
   if(!q.written){
    if(evidence(s,q,s.rows))s.ans[k]=q.pin?'已留存操作':'已记录 '+selectedRows(k,s.rows).length+' 行'
    grade(s,k,!evidence(s,q,s.rows)?false:q.pin?ok:'wait')
    continue
   }
  }
  grade(s,k,!evidence(s,q,s.rows)?false:question.self?'wait':judge(question,s.ans[k]))
 }
 db.sheetHistory=[s,...past()].slice(0,45)
 db.sheetActive=null
}
export function sheetResult(el,key){
 const s=past().find(r=>r.start===+key)
 if(!s){go('exams');return}
 const spec=findSet(s),[id,v,t]=s.route.split('/').map(Number),p=makers[id](v,t,s.profile)
 const record=db.attempts.find(a=>a.at===s.record)
 const state=k=>s.marks[k]===true?'正确':s.marks[k]===false?'需重练':'待自评'
 function card(q,i){
  const k=q.key,x=index[k],pin=s.pins[k],a=s.ans[k],source=sources(x)
  const complete=evidence(s,q,s.rows)
  return `<article class="panel deskResult" data-check="${k}"><div class="row between"><b class="deskStatus">${state(k)}</b>${btn(esc(sourceName(x))+' ↗','source:'+i,'plain')}</div>
   ${prompt(q,i)}${q.pin?'<p>'+(pin?'留存于 '+clock(pin.at)+'　'+esc(pin.readings.map(([a,b])=>a+' '+b).join(' · ')):'未留存操作')+'</p>':''}
   ${q.data?dataTable(k,p,s.rows):''}${q.draw?inkImage(s.ink[k]):''}
   ${q.written?'<p class="deskAnswer">你的答案　'+esc(a?a+(x.unit||''):hasInk(s,k)?'见上图':'未作答')+'</p>':''}
   ${s.auto[k]!=null?'<p class="deskHint">'+(q.data?'记录检查仅核对有效行和关键取点，曲线、结果与步骤请对照实测记录自评。':'仪器状态检查　')+(s.auto[k]?'符合检查条件':'未满足检查条件')+'</p>':''}
   <div class="deskRef"><b>参考　${esc((x.display??x.a)+(x.unit||''))}</b><p>${esc(x.reason)}</p></div>
   ${x.self&&complete&&(q.written||q.data)?'<div class="row end">'+btn('需重练','bad:'+i)+btn('符合要求','ok:'+i,'soft')+'</div>':''}</article>`
 }
 el.innerHTML=`<div class="heading"><div><div class="over">整卷复盘　/　${date(s.start)}${s.expired?' · 到时自动交卷':''}</div><h1>${esc(s.title)}</h1><p>用时 ${clock(Math.round(s.duration/1000))}　·　各题等权，操作留存和计算数值自动核对，文字、图形与测量题对照自评。</p></div>${btn('返回模拟考试','back','','ArrowLeft')}</div>
 <div class="deskSummary"><b></b><div class="row wrap">${record?btn('实操记录与回放','report','soft','ClipboardCheck'):''}${btn('再做这套','again','primary','RotateCcw')}</div></div>
 <div class="deskResults">${spec.items.map(card).join('')}</div>`
 if(record?.coach)mountReportCoach(el,record)
 const update=()=>{
  $('.deskSummary b',el).textContent=pending(s)?'暂得 '+total(s)+' 分　·　'+pending(s)+' 题待自评':'全卷 '+total(s)+' / 100'
  for(const box of $$('.deskResult',el)){
   const k=box.dataset.check,mark=s.marks[k]
   const item=$('.deskStatus',box);item.textContent=state(k);item.dataset.grade=String(mark)
   for(const b of $$('button[data-act^="ok:"],button[data-act^="bad:"]',box))b.setAttribute('aria-pressed',String(mark===(b.dataset.act.startsWith('ok:'))))
  }
 }
 update()
 return act(el,a=>{
  const [k,n]=a.split(':'),qid=s.list[+n]
  if(k==='back')go('exams')
  if(k==='report')go('report/'+s.record)
  if(k==='again'){if(db.sheetActive)return toast('已有未交卷的考试，请先返回模拟考试。');startSheet(spec.number,v)}
  if(k==='source')mediaAction(sources(index[qid])[1])
  if(k==='ok'||k==='bad'){grade(s,qid,k==='ok');update();save(true)}
 })
}
