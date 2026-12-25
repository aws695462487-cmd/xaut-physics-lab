import {$,btn,esc,clock,save,toast} from './core.js'
import {index} from './bank.js'
import spec from '../assistant.json'

const bridge=globalThis.window?.chrome?.webview
const inFlight=new WeakSet()
function updateReview(store){
 for(const el of document.querySelectorAll('.coachReport'))if(el.store===store)el.redraw()
}
export function mountReportCoach(el,record){
 const store=record.coach,node=document.createElement('details')
 node.className='panel coachReport';node.store=store;node.open=true
 node.redraw=()=>{
  const busy=inFlight.has(store),pending=store.pending.length
  node.hidden=!busy&&!pending&&!store.messages.length
  node.innerHTML=`<summary>AI 助教复盘　·　已检查 ${store.checked} 项${busy?'　正在核对…':pending?'　还有 '+pending+' 项未核对':''}</summary><div>${store.messages.map(m=>`<p><b>${clock(m.at)}　${m.who==='me'?'我的问题':m.who==='error'?'连接提示':m.provider==='external'?'外部助教':'Codex'}</b>${esc(m.text)}</p>`).join('')}</div>`
  const list=node.lastElementChild;list.scrollTop=list.scrollHeight
 }
 ;($('.deskSummary',el)||$('.heading',el)||el.firstElementChild).after(node)
 node.redraw()
}
const providerKey='zhiheng.provider.v1'
const pref=external=>external?'zhiheng.external.monitor.v1':'zhiheng.codex.monitor.v1'
let mode='pending',request=null,serial=Date.now(),lastAutomatic=0
function receive(e){
 if(typeof e.data!=='string'||!e.data.startsWith('coach:'))return
 const [,id,status,...rest]=e.data.split(':')
 if(id==='prepared'){if(status!=='ok')toast('无法准备本地助教目录，请检查写入权限。');return}
 if(id==='status'){mode=status;window.dispatchEvent(new Event('coachready'));return}
 if(request&&+id===request.id){
  const r=request;request=null;clearTimeout(r.timeout);r.resolve([status==='ok',rest.join(':')])
 }
}
bridge?.addEventListener('message',receive)
bridge?.postMessage('coach:status')
function askNative(payload,external,ping=false){
 return new Promise(resolve=>{
  const id=++serial
  const timeout=setTimeout(()=>{if(request?.id===id){request=null;resolve([false,'检查超时，请确认助教状态后重新发送。'])}},118000)
  request={id,resolve,timeout}
  try{bridge.postMessage('coach:'+id+':'+(ping?'ping':(external?'external:':'')+JSON.stringify(payload)))}
  catch(e){clearTimeout(timeout);request=null;resolve([false,'请重新打开桌面应用。'])}
 })
}
export function mountCoach(root,{read,p,d,id,vi,ti,exam,sheet,name,task}){
 const box=document.createElement('aside'),toggle=$('.coachBtn',root)
 const store=d.coach??={messages:[],pending:[],checked:0}
 let closed=false,timer=0,failure='',sending=false,queued='',finishing=false,notice=false
 let external=localStorage.getItem(providerKey)==='external',testing=false,connected=false
 const provider=()=>external?'external':'codex'
 if((store.provider||'codex')!==provider())store.pending=[]
 store.provider=provider()
 const online=()=>!!bridge&&(external||['ready','auto'].includes(mode))
 const enabled=()=>online()&&(localStorage.getItem(pref(external))??(!external&&mode==='auto'?'yes':'no'))==='yes'
 const pane=$('.labbody',root)
 box.className='coachDrawer';box.hidden=true
 box.innerHTML=`<header><strong>AI 实验助教</strong>${btn('收起','hide','plain')}</header>
 <div class="agentLine"><select aria-label="选择 AI 助教"><option value="codex">Codex</option><option value="external">外部 Agent</option></select>
 <div class="agentConnect">${btn('复制接入指令','copyAgent','soft')}${btn('测试连接','testAgent','plain')}</div></div>
 <label class="coachAuto"><input type="checkbox">全程检查<span></span></label><p class="coachPrivacy">联网时分批发送本实验的题干、操作、设置、读数、作答文字、笔记与提问。使用本机 Codex 额度。不会上传视频、试卷文件或完整存档。</p>
 <div class="coachThread"></div><div class="coachStatus" role="status"></div><footer>
 <div class="row wrap">${btn('我哪里做错了？','diagnose','soft')}${btn('检查刚才的操作','check','plain')}</div>
 <textarea rows="2" maxlength="800" placeholder="例如，为什么 CH2 只有一条直线？" aria-label="向助教提问"></textarea>
 <div class="row between"><small>Enter 发送 · Shift + Enter 换行</small>${btn('发送','send','primary')}</div></footer>`
 pane.append(box)
 const field=$('footer textarea',box),auto=$('input',box),chat=$('.coachThread',box),status=$('.coachStatus',box)
 const select=$('select',box),connect=$('.agentConnect',box),privacy=$('.coachPrivacy',box)
 const codexNotice=privacy.textContent
 const testButton=$('[data-act=testAgent]',box)
 select.value=provider()
 function prepare(){
  if(external)bridge?.postMessage('coach:prepare')
  privacy.textContent=external?'先复制指令发给能读写本机文件的 Agent，再测试连接。提问或全程检查时，本机同一账户下的程序可读题干、操作、读数、笔记和文字答案。只接入信任的助教。':codexNotice
  connect.hidden=!external
 }
 prepare()
 select.onchange=()=>{
  if(sending||testing||request){select.value=provider();return toast('请先等待或取消当前请求。')}
  clearTimeout(timer);failure='';queued='';external=select.value==='external'
  store.provider=provider();localStorage.setItem(providerKey,provider());store.pending=[];connected=false
  prepare();draw();save(true)
 }
 async function copyAgent(){
  try{await navigator.clipboard.writeText(spec.prompt);toast('已复制，请粘贴给本机 Agent，再点测试连接。')}
  catch{
   const area=document.createElement('textarea');area.value=spec.prompt;area.readOnly=true
   area.setAttribute('aria-label','接入指令，按 Ctrl+C 复制')
   connect.after(area);area.focus();area.select()
   area.onblur=()=>area.remove();toast('请按 Ctrl+C 复制选中文字。')
  }
 }
 async function ping(){
  if(testing){bridge.postMessage('coach:cancel');return}
  if(sending||request||!bridge)return toast('请在桌面版空闲时测试。')
  clearTimeout(timer);testing=true;failure='';draw()
  const [ok,reply]=await askNative({},true,true)
  testing=false;connected=ok;failure=ok?'':reply
  if(ok)toast('已收到外部助教回复 · '+reply.slice(0,65))
  draw();schedule()
 }
 function draw(){
  if(closed)return
  auto.checked=enabled();auto.disabled=!online()||testing
  select.disabled=sending||testing
  testButton.textContent=testing?'取消测试':sending&&external?'取消请求':'测试连接'
  const title=external?'外部助教':'Codex'
  for(const b of box.querySelectorAll('footer button'))b.disabled=testing||!online()
  $('.coachAuto span',box).textContent=online()?'已检查 '+store.checked+' 项':'未连接'
  toggle.textContent=testing?'连接中…':sending?'检查中…':notice?'助教 · 新反馈':failure?'助教 · 待重试':enabled()?title+' · 全程':'AI 助教'
  toggle.classList.toggle('hot',notice)
  status.textContent=!bridge?'在线检查需在桌面版知衡中使用。':testing?'等待外部 Agent 回应，测试不会发送实验数据。':!external&&mode==='missing'?'未检测到 Codex CLI，可切换到外部 Agent。':sending?(queued?'正在检查，已排队你的问题…':'正在核对操作和仪器状态…'):failure||(!online()?'正在连接本机 Codex…':enabled()?'全程检查已开启 · 待核对 '+store.pending.length+' 项':external?(connected?'已收到外部助教回执，可提问或开启全程检查。':'等待接入 · 请先测试连接。'):'自动检查已关闭，仍可主动提问。')
  if(box.hidden)return
  chat.innerHTML=store.messages.map(m=>`<div class="${m.who==='me'?'fromMe':'fromAI'}"><small>${m.who==='me'?'我':m.who==='error'?'连接提示':m.provider==='external'?'外部助教':'Codex'}　${clock(m.at)}</small><p>${esc(m.text)}</p></div>`).join('')||'<p class="coachEmpty">可询问当前接线、波形、读数和数据处理。系统会附上此刻的仪器状态，手绘内容需用文字说明。</p>'
  chat.scrollTop=chat.scrollHeight
 }
 function toggleBox(){box.hidden=!box.hidden;notice=false;draw();if(!box.hidden)field.focus()}
 function schedule(){
  clearTimeout(timer)
  if(closed||sending||testing||!enabled()||!store.pending.length||failure)return
  const first=store.pending[0].time||Date.now()
  timer=setTimeout(()=>send(''),Math.max(500,Math.min(8500,30000-(Date.now()-first)),lastAutomatic+24000-Date.now()))
 }
 function action(text,type='act',key,continuous=false){
  if(!enabled()||closed)return
  const at=Math.floor(d.elapsed),last=store.pending.at(-1)
  if(!inFlight.has(store)&&last&&key&&last.key===key&&(continuous||at===last.at)){
   last.end=text;last.at=at
  }else store.pending.push({at,time:Date.now(),text,key,type})
  schedule()
  if(!box.hidden)$('.coachStatus',box).textContent=sending?'正在检查，新的操作将由下一批核对。':'已记录 '+store.pending.length+' 项操作'
 }
 function log(who,text,at){
  store.messages.push({who,text,at,provider:provider()})
  if(store.messages.length>24)store.messages.shift()
 }
 function payload(question,batch){
  const {state,o,checks}=read(),port=k=>p.ports?.[k]||k
  const controls=Object.entries(p.controls).filter(([k,v])=>!v.hidden&&!v.button).map(([k,v])=>[v.group,v.label,v.options?.[state[k]]??state[k],v.unit||''])
  return {判定:'目镜物镜清晰度和寻峰按教学容差检查，以模型实际判定为准。范围内视为合格，不要求精确落在中心或峰值；不得用示范目标替代卷面要求。',实验:name,设备:p.variants[vi],任务:task,要求:sheet?'按卷面作答。仅要求留存的操作题无需额外测量或完成其他步骤。':p.goal,状态:exam?'模拟考试，提示排查，不透露答案':'练习',
   卷面:sheet?.list.map(k=>[index[k].topic,index[k].q,String(sheet.ans[k]||'').slice(0,380),sheet.pins[k]?.ok]),
   接线:state.wires.map(w=>w.map(port)),面板:controls,读数:o.readings,模型观察:o.issues,步骤:checks.map(c=>[c[0],!!c[2]]),
   表头:p.columns,最近记录:d.rows.slice(-12).map(r=>[r.v,r.accurate,r.valid]),结论:d.answer,笔记:(d.note||'').slice(0,400),
   过程:(batch.length?batch:d.log.slice(-24)).map(a=>[clock(a.at??a.t),a.text,a.end]),最近对话:store.messages.filter(m=>(m.provider||'codex')===provider()&&m.who!=='error').slice(-3).map(m=>m.text.slice(0,350)),问题:question||'逐项检查这批操作，指出最值得注意的具体问题。'}
 }
 async function send(question,force=false){
  if(!online()){draw();return}
  if(sending||request||inFlight.has(store)){
   if(question){if(queued)return toast('已有问题排队，请等本次答复。');queued=question;draw()}
   if(!sending){clearTimeout(timer);timer=setTimeout(()=>{const q=queued;queued='';if(!closed||finishing)send(q,finishing)},1800)}
   return
  }
  if(!question&&(!enabled()||!store.pending.length))return
  clearTimeout(timer);sending=true;failure=''
  const at=Math.floor(d.elapsed)
  const batch=store.pending.slice(0,72),packet=payload(question,batch);inFlight.add(store)
  if(!question)lastAutomatic=Date.now()
  if(question)log('me',question,at);updateReview(store)
  draw()
  const [ok,reply]=await askNative(packet,external).catch(()=>[false,'无法发送，请重试。'])
  sending=false;inFlight.delete(store)
  if(ok){
   store.pending=store.pending.filter(v=>!batch.includes(v))
   if(external)connected=true
   store.checked+=batch.length;log('ai',reply,at)
   if(!closed&&box.hidden){notice=true;toast('助教已检查 · 点顶部查看反馈',2600)}
  }else{
   failure=reply
   log('error',reply,at);if(!closed)notice=true
  }
  save(true);draw();updateReview(store)
  if(queued&&(!closed||finishing)){const q=queued;queued='';send(q)}
  else if(finishing&&enabled()&&ok&&store.pending.length)send('',true)
  else if(!closed)schedule()
 }
 auto.onchange=()=>{
  localStorage.setItem(pref(external),auto.checked?'yes':'no')
  if(!auto.checked){clearTimeout(timer);store.pending=[]}
  else{failure='';action('开启全程检查');schedule()}
  draw()
 }
 function submit(){const text=field.value.trim();if(!text||!online()||testing||text===spec.prompt)return;field.value='';send(text)}
 box.onclick=e=>{
  e.stopPropagation()
  const a=e.target.closest('[data-act]')?.dataset.act
  if(a==='copyAgent')copyAgent()
  if(a==='testAgent')sending?bridge.postMessage('coach:cancel'):ping()
  if(a==='hide')toggleBox()
  if(a==='diagnose')send('我哪里做错了？请指出具体操作和排查办法。')
  if(a==='check')send('请检查刚才的操作和当前读数。')
  if(a==='send')submit()
 }
 box.oninput=box.onchange=e=>e.stopPropagation()
 box.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}}
 window.addEventListener('coachready',draw);draw();schedule()
 return {action,toggle:toggleBox,seal(record){
  finishing=true;record.coach=store
  if(enabled()&&(store.pending.length||d.log.length||sheet&&Object.keys(sheet.ans).length)){store.pending.push({text:'结束本次实验，核对最后状态与提交数据',at:Math.round(d.elapsed)});if(!sending)send('',true)}
 },dispose(){if(testing)bridge?.postMessage('coach:cancel');closed=true;clearTimeout(timer);window.removeEventListener('coachready',draw)}}
}
