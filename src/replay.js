import {$,$$,act,esc,ib,btn,tag,clock,pad,options,go,db,save,ask,icon,toast} from './core.js'
import {measured} from './needle.js'
import {benchNote} from './benchPicker.js'
import {clamp} from './physics.js'
import {station} from './scene.js'
import {watchScreen,lensHtml} from './lens.js'
import {labs} from './course.js'
import {references} from './library.js'
import makers from './makers.js'

export function traceOf(r){
 const rowsByStep=new Map(r.rows.filter(t=>t.step!=null).map((t,i)=>[t.step,t]))
 const steps=r.log.flatMap((l,i)=>{
  if(!l.s)return []
  const row=l.type==='row'?rowsByStep.get(l.step):null
  return [{...l,logIndex:i,row}]
 })
 if(!steps.length){
  for(const [i,row] of r.rows.entries())steps.push({t:row.t||0,text:'记录 #'+(i+1),type:'row',s:row.s,bad:!row.valid||!row.accurate,row})
 }
 steps.push({type:'submit',s:r.s,text:'提交时的仪器',t:Math.round(r.elapsed),bad:r.checks.some(x=>!x[2])})
 return steps
}
export function replay(el,[stamp,position]){
 const r=db.attempts.find(v=>v.at===+stamp)
 if(!r){el.innerHTML='<section class="panel empty">没有找到该次操作。<a href="#review">返回复盘本</a></section>';return}
 const {id,vi,ti}=r,p=makers[id](vi,ti),frames=traceOf(r)
 const $d=q=>$(q,el)
 let at=-1,raf,closed=false,playing=false,speed=1,until=0,shown,state,out
 const optionsFor=[['all','全部操作'],['wire','接线变化'],['row','采样记录'],['bad','待查记录与终态']].map(([key,title])=>{
  const n=frames.filter(f=>key==='all'||key==='bad'&&f.bad||f.type===key).length
  return '<option value="'+key+'" '+(n?'':'disabled')+'>'+title+'　'+n+'</option>'
 }).join('')
 el.innerHTML='<div class="lab tour replayLab"><header class="labtop">'+ib('回到实验复盘','exit','ArrowLeft')+'<div class="titleGroup"><small>操作回放　/　'+pad(id)+'</small><strong>'+esc(labs[id].name)+'</strong></div><div class="demoName">'+esc(p.variants[vi])+benchNote(r.s?.bench)+'　·　'+esc(p.tasks[ti])+'</div><div class="grow"></div>'+ib('录像与资料','ref','BookOpen')+btn('回到复盘','exit','','ClipboardCheck')+btn('从这里重练','rehearse','primary','MousePointer2')+'</header>'+
 '<div class="labbody"><div class="labLeft"><div id="stage"><div id="world"></div>'+
 '<div class="viewbar"><div class="glass row"><select aria-label="镜头" id="views">'+options(p.views.map(v=>v[0]),0)+'</select>'+ib('拉近','zoomIn','Plus')+ib('拉远','zoomOut','Minus')+ib('恢复全景','home','Scan')+'</div><div class="glass row">'+ib('全屏','full','Maximize')+ib('切换侧栏','fold','PanelRightClose')+'</div></div>'+
 lensHtml()+'<div id="bottomStage"><div id="screens"></div></div></div>'+
 '<section class="demoDeck"><div class="row between"><div class="actionLabel"><span id="tourAction"></span></div><small id="tourIndex"></small></div>'+
 '<div class="row"><div class="row tight">'+ib('上一个状态','prev','ChevronLeft')+ib('播放或暂停','toggle','Play','mainPlay')+ib('下一个状态','next','ChevronRight')+'</div>'+
 '<input id="scrub" type="range" min="0" aria-label="状态进度"><select id="speed" aria-label="回放速度">'+[.5,1,2,4].map(n=>'<option '+(n===1?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></div></section></div>'+
 '<aside class="labside tourAside"><div class="stepPick row between"><select id="traceKind" aria-label="筛选操作">'+optionsFor+'</select>'+btn('下个待查','bad','plain','Flag')+'</div>'+
 '<div id="demoBody"><div id="traceInfo"></div><div id="tourActions"></div></div>'+
 '<div class="demoFoot"><small>按步骤回看最近 300 次操作。连续调节已合并，采样显示按记录键时的状态。</small></div></aside></div></div>'
 function hover(h,e){
  const box=$d('#tip');box.hidden=!h
  if(!h)return
  const r=$d('#stage').getBoundingClientRect()
  box.textContent=h.kind==='port'?p.ports[h.key]:h.kind==='screen'?'放大观察':h.kind==='wire'?'实验导线':p.controls[h.key]?.label||''
  box.style.top=clamp(e.clientY-r.top-45,6,r.height-40)+'px'
  box.style.left=clamp(e.clientX-r.left+15,6,r.width-box.offsetWidth-6)+'px'
 }
 const stage=station($d('#world'),p,{readOnly:true,hover,pick(h){if(h.kind==='screen')scope.open(h.index)}})
 const scope=watchScreen(el,stage,id,vi)
 const noBad=!frames.some(f=>f.bad)
 $d('[data-act="bad"]').disabled=noBad
 function play(want){
  playing=!!want
  until=performance.now()+1200/speed
  $d('[data-act="toggle"]').innerHTML=icon(playing?'Pause':at===shown.length-1?'RotateCcw':'Play',21)
 }
 function display(index,auto=false){
  at=clamp(index,0,shown.length-1)
  const f=shown[at],wire=f.ends||[]
  state=structuredClone(f.s)
  out=measured(id,vi,ti,state,p.evaluate(state))
  stage.highlight(f.key||'',wire[0]||'',wire[1]||'')
  stage.draw(state,out,true);scope.update()
  $d('#scrub').value=at
  $d('#tourIndex').textContent=(at+1)+' / '+shown.length
  $d('#tourAction').textContent=clock(f.t)+'　'+f.text
  $d('[data-act="prev"]').disabled=at===0
  $d('[data-act="next"]').disabled=at===shown.length-1
  const alert=f.type==='submit'?r.checks.filter(v=>!v[2]).map(v=>v[0]+'　'+v[1]):[]
  const row=f.row
  const notes=[...new Set([...(f.issues||[]),...(out.issues||[]),...alert])]
  const focus=wire.length?wire.map((k,i)=>btn(esc(p.ports[k]),'jack:'+k,'plain','Focus')).join(''):f.key&&stage.k.hits.some(m=>m.userData.interaction?.key===f.key)?btn('定位这个控件','focus:'+f.key,'plain','Focus'):''
  const comparison=row?'<div class="traceTable"><div><b>记录量</b><b>填写</b><b>示数</b></div>'+p.columns.map((col,i)=>{
   const v=row.v[i],x=row.ref?.[i],ok=Number.isFinite(v)&&Number.isFinite(x)&&Math.abs(v-x)<=(p.tolerance?.[i]??1e-6)+1e-9
   return '<div class="'+(ok?'':'off')+'"><span>'+esc(col)+'</span><span>'+esc(v??'—')+'</span><span>'+esc(x??'—')+'</span></div>'
  }).join('')+'</div>':''
  $d('#traceInfo').innerHTML='<div class="row between">'+tag(({submit:'提交现场',control:'仪器调节',wire:'接线变化',row:'取样快照'})[f.type]||'仪器状态')+'<time>'+clock(f.t)+'</time></div>'+
    '<h3>'+esc(f.text)+'</h3>'+(focus?'<div class="row wrap">'+focus+'</div>':'')+
    '<div class="demoMeter">'+(out.readings||[]).map(([k,v])=>'<span>'+esc(k)+'<b>'+esc(v)+'</b></span>').join('')+'</div>'+
    comparison+(f.type==='row'&&!row?'<small>该行后来已删除。</small>':'')+
    (notes.length?'<details open><summary>当时的现象与待查项</summary>'+notes.map(v=>'<p>'+esc(v)+'</p>').join('')+'</details>':row?'<p class="traceOK">'+(row.valid&&row.accurate?'这行记录符合本次测量要求。':'检查取样条件和抄录单位。')+'</p>':'')
  $d('#tourActions .live')?.classList.remove('live')
  const item=$d('#ts'+at),list=$d('#tourActions')
  item.classList.add('live')
  if(item.offsetTop<list.scrollTop||item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,item.offsetTop-list.clientHeight*.35)
  play(auto&&at<shown.length-1)
 }
 function filter(kind,frame){
  $d('#traceKind').value=kind
  shown=frames.filter(f=>kind==='all'||kind==='bad'&&f.bad||kind===f.type)
  $d('#scrub').max=shown.length-1
  $d('#tourActions').innerHTML=shown.map((f,i)=>'<button data-act="show:'+i+'" id="ts'+i+'" class="'+(f.bad?'traceBad':'')+'"><span>'+clock(f.t)+'</span><b>'+esc(f.text)+'</b>'+(f.bad?icon('Flag',15):'')+'</button>').join('')
  display(Math.max(0,shown.indexOf(frame)))
 }
 async function resume(){
  play(false)
  const key=[id,vi,ti,3].join('/'),f=shown[at]
  const rows=f.type==='submit'?r.rows:f.step!=null?r.rows.filter(row=>row.step==null||row.step<f.step):r.rows.slice(0,Math.max(0,r.rows.indexOf(f.row)))
  if(!await ask('恢复到强化练习？','从 '+clock(f.t)+' 的状态接手，保留此前仍在表中的 '+rows.length+' 条记录。本轮不参与最佳成绩。'+(db.drafts[key]?'会替换此任务的强化草稿。':''),'恢复并操作')||closed)return
  db.drafts[key]={assisted:true,replay:clock(f.t)+'　'+f.text,date:Date.now(),s:structuredClone(f.s),rows:structuredClone(rows).map(row=>{delete row.step;return row}),log:[],answer:'',note:'',elapsed:0,issues:{},manual:null,undo:[],seen:[]}
  save(true);go('lab/'+key)
 }
 function view(i){stage.go(i);$d('#views').value=i}
 const off=act(el,a=>{
  const [k,v]=a.split(':')
  if(scope.onAction(k,v))return
  if(k==='exit')go('report/'+r.at)
  else if(k==='toggle'){if(at===shown.length-1&&!playing)display(0,true);else play(!playing)}
  else if(k==='prev'||k==='next'||k==='show')display(k==='show'?+v:at+(k==='next'?1:-1))
  else if(k==='bad'){
   const i=frames.indexOf(shown[at]),target=frames.find((f,j)=>j>i&&f.bad)||frames.find(f=>f.bad)
   if(target)filter('all',target)
  }else if(k==='focus'||k==='jack'){play(false);stage.focus(v,k==='jack')}
  else if(k==='ref'){play(false);references(id)}
  else if(k==='rehearse')resume()
  else if(k==='home')view(0)
  else if(k==='zoomIn'||k==='zoomOut')stage.zoom(k==='zoomIn'?.71:1.39)
  else if(k==='fold')$d('.labbody').classList.toggle('folded')
  else if(k==='full')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 })
 $d('#traceKind').onchange=e=>filter(e.target.value,shown[at])
 $d('#scrub').oninput=e=>display(+e.target.value)
 $d('#views').onchange=e=>view(+e.target.value)
 $d('#speed').onchange=e=>{speed=+e.target.value;play(playing)}
 function keys(e){
  if($('dialog[open]')||e.target.matches('select,input,textarea')||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key===' '&&!e.repeat){e.preventDefault();$d('[data-act=toggle]').click()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();display(at+(e.key==='ArrowRight'?1:-1))}
  else if(e.key==='Escape')scope.open(-1)
 }
 function tick(now){
  if(closed)return
  if(!document.hidden&&!$('dialog[open]')){
   if(playing&&now>=until)display(at+1,true)
   stage.draw(state,out,false,false)
  }
  raf=requestAnimationFrame(tick)
 }
 document.addEventListener('keydown',keys)
 filter('all',frames.find(f=>f.logIndex===Number(position))||frames.find(f=>f.bad)||frames[0])
 raf=requestAnimationFrame(tick)
 return ()=>{closed=true;cancelAnimationFrame(raf);off();document.removeEventListener('keydown',keys);scope.destroy();stage.destroy()}
}

