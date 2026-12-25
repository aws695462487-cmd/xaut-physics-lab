import {$,$$,act,ask,btn,clock,db,esc,go,ib,icon,meter,pad,save,shuffled,tag,toast} from './core.js'
import {labs,photoLabels,course} from './course.js'
import {details,catalog,byKey,inPhoto,near} from './realPhotos.js'
import {photoSurface,surfaceHtml} from './photoSurface.js'
const route=q=>'lab/'+[q.id,q.vi,0,0].join('/')
const jump=q=>btn('进三维实验','bench:'+q.key,'soft','FlaskConical')
const topic=id=>labs[id]?.name||'混合练习'
const titleFor=n=>'实拍 '+n+'　'+photoLabels[n]
const available=course.filter(l=>details.some(q=>q.id===l.id))
export function identify(el,params=[]){
 const data=db.identify??={stats:{}}
 const stats=data.stats
 const wrong=()=>details.filter(q=>stats[q.key]?.ok===false)
 const ready=()=>details.filter(q=>stats[q.key]?.ok===true).length
 let board,mark,activePhoto=+params[1],browse=params[0]==='atlas',q,s=data.run,closed=false
 let filter=+params[0]||0
 const qs=a=>$(a,el)
 function pool(group){
  if(group==='miss')return shuffled(wrong())
  if(group==='again')return shuffled(s.keys.filter((k,i)=>s.answers[i]?.ok===false).map(k=>byKey[k]))
  // Spread the first ten prompts over different devices. Prioritize the unseen, then misses.
  const rows=shuffled(details.filter(k=>!group||k.id===+group))
  const priority=k=>!stats[k.key]?0:stats[k.key].ok?2:1
  rows.sort((a,b)=>priority(a)-priority(b))
  const seen=new Set(),first=[],more=[]
  for(const r of rows){
   if(seen.has(r.photo))more.push(r)
   else{seen.add(r.photo);first.push(r)}
  }
  if(!Object.keys(stats).length&&!group){
   const i=first.findIndex(q=>q.photo===417)
   if(i>=0)first.splice(i,1,{...byKey['417-1']})
   first.sort((a,b)=>Number(b.photo===417)-Number(a.photo===417))
  }
  return [...first,...more].slice(0,10)
 }
 function start(group,rows=pool(group)){
  if(!rows.length){toast('目前没有待重练的部件。');return}
  s=data.run={keys:rows.map(r=>r.key),answers:[],i:0,title:['again','miss'].includes(group)?'错点重练':topic(group),group,finished:false}
  mark=null;save(true)
 }
 async function askRun(group){
  const rows=pool(group)
  if(!rows.length)return toast('目前没有待重练的部件。')
  if(s&&!s.finished&&s.answers.length<s.keys.length&&(mark||s.answers.length)&&!await ask('换一组实拍练习？','已确认的位置会记入掌握情况。当前这组尚未完成，将结束这一轮。','换一组'))return
  if(closed)return
  start(group,rows)
  if(browse||params[0])go('identify')
  else draw()
 }
 if(!browse&&!s)start(filter)
 function head(){
  const total=details.length
  return `<div class="heading phHeading"><div><div class="over">上机准备　/　${catalog.length} 张实拍</div><h1>实拍认机</h1><p>${ready()} / ${total} 处已答对　·　${wrong().length} 处待重练</p></div>
  <div class="row wrap">${browse?btn('返回点选练习','play','primary','Crosshair'):btn('部件图解','atlas','','Image')}<a href="实拍认机自测卡.pdf" class="btn phPrint" target="_blank" rel="noopener">${icon('Printer')}认机自测卡</a>
  <select aria-label="实拍练习范围" class="phGroup">${[0,...available.map(a=>a.id)].map(id=>`<option value="${id}" ${id===filter?'selected':''}>${id?topic(id):'全部实验'}</option>`).join('')}</select>
  ${btn('换一组','start','soft','Shuffle')+btn('重练错点','miss','','Target',wrong().length?'':'disabled')}</div></div>`
 }
 function numberStrip(){
  return '<div class="phNumbers '+(s.keys.length<=10?'short':'')+'">'+s.keys.map((key,i)=>{
   const a=s.answers[i]
   return `<button data-act="see:${i}" class="${a?a.ok?'phGood':'phBad':''} ${s.i===i?'phHere':''}" aria-label="第 ${i+1} 题${a?a.ok?'，正确':'，待复习':''}" ${i>s.answers.length?'disabled':''}>${i+1}</button>`
  }).join('')+'</div>'
 }
 function askUI(){
  const a=s.answers[s.i]
  const on=mark&&mark.x!=null
  const other=a?.x==null?null:inPhoto(q.photo).find(k=>k!==q&&near(k,a.x,a.y))
  const last=s.i===s.keys.length-1
  return `<div class="row between wrap"><b class="over">${esc(s.title)}</b><small>${pad(s.i+1)} / ${pad(s.keys.length)}</small></div>
   ${meter(s.answers.length,s.keys.length)}
   <div class="phTopic">${tag(topic(q.id))}</div>
   <h2>${esc(q.prompt)}</h2>
   ${a?`<div class="phFeedback ${a.ok?'':'phMiss'}" role="status">
     <b>${icon(a.ok?'CircleCheck':'Focus',18)}${a.ok?'找对了':a.x==null?'答案位置已标出':'再看绿色标记'}</b>
     ${!a.ok&&other?'<p>你选中了'+esc(other.title)+'。</p>':''}
     <h3>${esc(q.title)}</h3><p>${esc(q.why)}</p>
    </div><div class="row wrap phLinks">${btn('放大此处','locate','','ZoomIn')+jump(q)}</div>
    ${btn(last?'查看本轮结果':'下一题','next','primary wide',last?'ListChecks':'ArrowRight')}`:
   `<p class="phHint">在照片上点选位置，确认前可以改选。滚轮缩放，拖动查看细节。</p>
   ${btn(on?'确认这个位置':'请先点选照片','confirm','primary wide','Check',on?'':'disabled')}
   <div class="row between">${btn('不会，查看位置','reveal','plain','Eye')}<small>记入错点</small></div>`}
   <div class="phRound">${numberStrip()}<small>本轮答对 ${s.answers.filter(a=>a.ok).length} 处　·　已作答 ${s.answers.length} 处</small></div>`
 }
 function photoSelect(){
  return `<div class="row tight phPicker">${ib('上一张','prevPhoto','ChevronLeft')}
   <select aria-label="选择实拍照片">${catalog.map(n=>`<option value="${n}" ${n===activePhoto?'selected':''}>${esc(titleFor(n))}</option>`).join('')}</select>
   ${ib('下一张','nextPhoto','ChevronRight')}</div>`
 }
 function atlasUI(){
  const rows=inPhoto(q.photo)
  return '<div class="row between">'+tag(topic(q.id))+'<small>'+pad(catalog.indexOf(q.photo)+1)+' / '+catalog.length+'</small></div>'+photoSelect()+
   '<p class="sub">点照片中的编号或下方的部件名，查看用途和位置。</p><div class="phItems">'+rows.map(r=>`<button data-act="item:${r.key}" class="${r.key===q.key?'active':''}"><span>${r.index}</span>${esc(r.title)}${icon('ChevronRight',17)}</button>`).join('')+
   '</div><div class="phFeedback"><h3>'+esc(q.title)+'</h3><p>'+esc(q.why)+'</p></div><div class="row wrap phLinks">'+btn('放大此处','locate','','ZoomIn')+jump(q)+'</div>'
 }
 function roundEnd(){
  const n=s.answers.filter(a=>a.ok).length
  return `<section class="panel phEnd"><div class="row between wrap"><div><div class="over">${esc(s.title)}　/　本轮结果</div><h2>答对 ${n} / ${s.keys.length} 处</h2></div><div class="row wrap">${n<s.keys.length?btn('再练本轮错点','again','primary','RotateCcw'):''}${btn('下一组','start','soft','ArrowRight')}</div></div>
   <div class="phEndRows">${s.keys.map((k,i)=>{
    const r=byKey[k],ok=s.answers[i].ok
    return `<button data-act="see:${i}"><span class="${ok?'yes':'no'}">${icon(ok?'CircleCheck':'RotateCcw')}</span><img loading="lazy" src="media/photos/${r.photo}.jpg" alt=""><span><small>${topic(r.id)} · ${r.photo}</small><b>${esc(r.title)}</b></span>${icon('ChevronRight')}</button>`
   }).join('')}</div></section>`
 }
 function paint(){
  qs('.phCard').innerHTML=browse?atlasUI():askUI()
  if(browse){
   qs('.phPicker select').onchange=e=>showPhoto(+e.target.value)
   board.show(null,inPhoto(q.photo),q.key)
  }else{
   const a=s.answers[s.i]
   board.show(a||mark,a?[q]:[])
  }
 }
 function choose(x,y,key){
  if(browse){
   if(key){q=byKey[key];paint();return}
   const sel=inPhoto(q.photo).map(r=>[r,Math.hypot((x-r.x)/Math.max(r.rx,2.1),(y-r.y)/Math.max(r.ry,2.1))]).sort((a,b)=>a[1]-b[1])[0]
   if(sel?.[1]<=1.45){q=sel[0];paint()}
  }else if(!s.answers[s.i]){
   mark={x,y}
   board.show(mark)
   const ok=qs('[data-act=confirm]')
   if(ok?.disabled){ok.disabled=false;ok.innerHTML=icon('Check')+'确认这个位置'}
  }
 }
 function draw(){
  board?.destroy();board=null;mark=null
  if(!browse&&s.finished){el.innerHTML=head()+roundEnd();return}
  if(browse){if(!catalog.includes(activePhoto))activePhoto=417;q=inPhoto(activePhoto)[0]}
  else q=byKey[s.keys[s.i]]
  const title=titleFor(q.photo)
  el.innerHTML=head()+'<div class="phGrid">'+(browse?'':'<div class="phMobileAsk">'+esc(q.prompt)+'</div>')+surfaceHtml(title,browse)+'<section class="panel phCard"></section></div>'
  board=photoSurface(el,q.photo,choose)
  paint()
 }
 function evaluate(skip){
  if(browse||s.finished||s.i!==s.answers.length||!skip&&!mark)return
  const x=skip?null:mark.x,y=skip?null:mark.y
  const ok=near(q,x,y)
  s.answers.push({x,y,ok})
  const r=stats[q.key]??={right:0,wrong:0}
  r[ok?'right':'wrong']++;r.ok=ok;r.at=Date.now()
  save(true);paint()
  const totals=qs('.phHeading p')
  totals.textContent=ready()+' / '+details.length+' 处已答对　·　'+wrong().length+' 处待重练'
  qs('[data-act=miss]').disabled=!wrong().length
  if(!ok)board.home()
 }
 function showPhoto(n){go('identify/atlas/'+n)}
 function next(){
  if(browse||s.finished||!s.answers[s.i])return
  if(s.i===s.keys.length-1){s.finished=true;window.scrollTo(0,0)}
  else s.i++
  save();draw()
 }
 const off=act(el,a=>{
  if(board?.action(a))return
  const [k,arg]=a.split(':')
  if(k==='atlas')showPhoto(q?.photo||417)
  if(k==='play')go('identify')
  if(k==='miss'||k==='again')askRun(k)
  if(k==='start')askRun(+qs('.phGroup').value)
  if(k==='next')next()
  if(k==='locate')board.locate(q)
  if(k==='confirm'||k==='reveal')evaluate(k==='reveal')
  if(k==='bench')go(route(byKey[arg]))
  if(k==='item'){q=byKey[arg];board.home();paint()}
  if(k==='nextPhoto'||k==='prevPhoto')showPhoto(catalog[(catalog.indexOf(q.photo)+(k==='nextPhoto'?1:-1)+catalog.length)%catalog.length])
  if(k==='see'&&+arg<=s.answers.length){
   s.i=+arg;s.finished=false;save();draw();window.scrollTo(0,0)
  }
 })
 const keys=e=>{
  if($('dialog[open]')||e.target.closest('select,input,button,a,textarea')||e.repeat||e.isComposing)return
  if(browse){
   if(e.target.closest('.phFrame'))return
   if(['ArrowRight','ArrowLeft'].includes(e.key))qs('[data-act='+(e.key==='ArrowRight'?'nextPhoto':'prevPhoto')+']').click()
  }else if(!s.finished&&e.key==='Enter'){
   e.preventDefault()
   if(s.answers[s.i])next();else evaluate(false)
  }
 }
 const range=e=>{if(e.target.matches('.phGroup'))filter=+e.target.value}
 el.addEventListener('change',range)
 document.addEventListener('keydown',keys)
 draw()
 return ()=>{closed=true;board?.destroy();el.removeEventListener('change',range);document.removeEventListener('keydown',keys);off();save(true)}
}
