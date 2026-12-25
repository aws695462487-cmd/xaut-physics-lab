import {syncCaptions} from './captions.js'
import {$,$$,icon,btn,esc,tag,ib,clock,pad,db,save,modal,act,go,toast} from './core.js'
import {labs,course,photoLabels,videos,docs,sourceLink,isReconstruction} from './course.js'

export function imageView(id,index=0,report=false){
 const lab=labs[id]
 const entries=report?[...lab.pages.map(n=>['实验报告 · 第 '+n+' 页','media/report/01_'+n+'.jpg',sourceLink('01',n)]),['考试回忆 · 题库第 1 页','media/report/20_1.jpg',sourceLink('20',1)]]:lab.photos.map(n=>[photoLabels[n],'media/photos/'+n+'.jpg','media/photos/'+n+'.jpg'])
 if(!entries.length)return toast('本实验的设备细节请查看教学录像。')
 let ix=index<0?entries.length-1:index,scale=1,dx=0,dy=0,start
 const d=modal(lab.name+' · '+(report?'原页对照':'设备实拍'),'<div class="photoarea"><img draggable="false" alt=""></div><div class="photonav row">'+ib('上一张','prev','ChevronLeft')+'<span></span>'+ib('下一张','next','ChevronRight')+'<i></i>'+ib('缩小','out','Minus')+btn('适应窗口','fit','plain')+ib('放大','in','Plus')+'<a class="btn" target="_blank" rel="noopener">'+icon('ArrowUpRight')+'原件</a></div>','photoDialog')
 const im=$('img',d),area=$('.photoarea',d)
 function set(){im.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'}
 function reset(){scale=1;dx=dy=0;set()}
 function show(){
   reset();const [title,src,link]=entries[ix]
   im.src=src;im.alt=title;$('.photonav span',d).textContent=(ix+1)+' / '+entries.length+'　'+title;$('a',d).href=link
 }
 function zoom(r,x=0,y=0){
  const next=Math.max(1,Math.min(16,scale*r))
  dx=x+(dx-x)*next/scale;dy=y+(dy-y)*next/scale;scale=next
  if(scale<=1)reset();else set()
 }
 area.onwheel=e=>{e.preventDefault();const b=area.getBoundingClientRect();zoom(e.deltaY<0?1.18:1/1.18,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)}
 area.onpointerdown=e=>{start=[e.clientX-dx,e.clientY-dy];area.setPointerCapture(e.pointerId)}
 area.onpointermove=e=>{if(start){dx=e.clientX-start[0];dy=e.clientY-start[1];set()}}
 area.onpointerup=area.onpointercancel=()=>start=null
 area.ondblclick=()=>scale===1?zoom(2.3):reset()
 function handle(a){
  if(a==='prev'||a==='next'){ix=(ix+(a==='prev'?-1:1)+entries.length)%entries.length;show()}
  if(a==='fit')reset()
  if(a==='in'||a==='out')zoom(a==='in'?1.45:1/1.45)
 }
 d.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();handle(e.key==='ArrowLeft'?'prev':'next')}}
 act(d,handle);show()
}
export const angleFor=(id,t)=>id===9&&t>=8.64&&t<275.28?1:id===8&&t>=28.5?-1:0
let practice, pending
const equipment={1:1,2:1,4:1,8:1,11:1,12:1,13:1,15:2,19:1}
export function bindPractice(id,first){
 let dock
 function start(opts){
  if(!opts&&dock)return dock.expand()
  const side=$('.cpPlayer video')
  if(!opts&&side?.readyState&&!side.paused)opts={id:+$('#cpSource').value,second:side.currentTime,remake:isReconstruction(side.src)}
  side?.pause()
  dock?.close()
  dock=play(opts?.id??first,opts?.second,{...opts,remake:opts?.remake??true,onClose:()=>dock=null})
 }
 practice={id,start,pause:()=>dock?.pause()}
 if(pending?.lab===id)start(pending)
 pending=null
 const single=e=>{if(e.target.matches?.('.cpPlayer video'))dock?.pause()}
 document.addEventListener('play',single,true)
 return {start,dispose(){document.removeEventListener('play',single,true);dock?.close();practice=null}}
}
function floatPlayer(content,cleanup){
 const d=document.createElement('section')
 d.className='follow'
 d.setAttribute('aria-label','视频跟练')
 d.innerHTML='<div class="followBar"><strong title="拖动标题栏移动">'+icon('Move',15)+'视频跟练</strong>'+ib('播放或暂停','miniPlay','Play')+btn('分栏','dock','dockButton')+ib('缩小','smaller','Minus')+ib('放大','larger','Plus')+ib('收起或展开','compact','Minimize')+ib('关闭跟练','dismiss','X')+'</div>'+content+'<span class="followGrip" title="拖动调整大小"></span>'
 document.body.append(d)
 let width=Math.min(586,Math.max(338,innerWidth*.34)),x=14,y=($('#stage')?.getBoundingClientRect().top||0)+60
 const body=$('.labbody'),dockBtn=$('[data-act=dock]',d)
 let pinned=innerWidth>=1240
 function fit(){
  if(!d.isConnected)return
  const pin=pinned&&innerWidth>=1120&&innerHeight>=620&&!d.classList.contains('folded')
  const bar=body.getBoundingClientRect()
  dockBtn.hidden=innerWidth<1120||innerHeight<620
  dockBtn.textContent=pin?'浮窗':'分栏'
  d.classList.toggle('pinned',pin)
  body.style.paddingLeft=pin?Math.min(innerWidth-790,width)+'px':''
  if(pin){
   Object.assign(d.style,{left:'0',top:bar.top+'px',width:Math.min(innerWidth-790,width)+'px',height:bar.height+'px'})
   return
  }
  d.style.height=''
  width=Math.max(300,Math.min(width,innerWidth-16,Math.max(360,1.5*(innerHeight-170))))
  d.style.width=width+'px'
  d.style.left=(x=Math.max(0,Math.min(x,innerWidth-d.offsetWidth)))+'px'
  d.style.top=(y=Math.max(0,Math.min(y,innerHeight-d.offsetHeight)))+'px'
 }
 const ro=new ResizeObserver(fit)
 ro.observe(d);window.addEventListener('resize',fit)
 function fold(value){
  d.classList.toggle('folded',value)
  $('[data-act=compact]',d).innerHTML=icon(value?'Expand':'Minimize')
  fit()
 }
 d.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset.act
  if(k==='dock'){pinned=!pinned;fit()}
  if(k==='compact')fold(!d.classList.contains('folded'))
  if(k==='dismiss')close()
  if(k==='smaller'||k==='larger'){width=Math.max(310,Math.min(d.classList.contains('pinned')?innerWidth-790:innerWidth-16,d.offsetWidth+(k==='larger'?64:-64)));fit()}
 })
 for(const node of $$('.followBar,.followGrip',d)){
  node.onpointerdown=e=>{
   if(e.button||e.target.closest('button'))return
   e.preventDefault();node.setPointerCapture(e.pointerId)
   const left=d.offsetLeft,top=d.offsetTop,w=d.offsetWidth
   node.onpointermove=m=>{
    if(node.classList.contains('followGrip'))width=Math.max(310,w+m.clientX-e.clientX)
    else{pinned=false;x=left+m.clientX-e.clientX;y=top+m.clientY-e.clientY}
    fit()
   }
   node.onlostpointercapture=()=>node.onpointermove=null
  }
 }
 function close(){
  if(!d.isConnected)return
  ro.disconnect();body.style.paddingLeft='';window.removeEventListener('resize',fit);cleanup();d.remove()
 }
 fit()
 return Object.assign(d,{close,expand:()=>fold(false),pause:()=>$('video',d).pause()})
}
export function play(id,second,mini=null,initial3D=false){
 if(!mini)practice?.pause()
 let remake=!!(mini?.remake??initial3D),auto=true
 let v=videos.find(v=>v.id===+id)
 if(!v)return
 let offset=0,rate=Number(db.config.speed)||1,now=-1,loading=true,target=0
 const content=
 '<div class="player"><div class="film"><div class="boxVideo"><video playsinline preload="metadata"></video>'+btn('播放','toggle','bigPlay','Play')+'</div><div class="fsSwitch">'+btn('切换版本','switchEdition','soft')+'</div><div class="videoControls row">'+
 ib('播放或暂停','toggle','Play')+ib('后退 5 秒','back','Undo2')+ib('前进 5 秒','forward','Redo2')+'<time>00:00</time><input aria-label="播放进度" type="range" min="0" step="0.1"><time></time><select aria-label="播放速度">'+[.5,.75,1,1.25,1.5,1.75,2].map(n=>'<option value="'+n+'" '+(rate===n?'selected':'')+'>'+n+'×</option>').join('')+'</select>'+ib('旋转 90°','rotate','RotateCw')+ib('静音或恢复声音','mute','Volume2')+ib('全屏','full','Maximize')+'</div><div class="videoHint"></div></div><div class="segments"><select aria-label="切换录像">'+labs[v.lab].videos.map(a=>'<option value="'+a.id+'" '+(a.id===v.id?'selected':'')+'>'+esc(a.title)+'</option>').join('')+'</select><div class="edition">'+btn('三维复现','remade')+btn('课堂原片','original')+'</div>'+(mini?'<select class="chapterChoice" aria-label="选择章节"></select>':btn('边看边练','follow','primary','Play'))+'<div class="ch"></div></div></div>'
 const cleanup=()=>{
   storePosition();loading=true;video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();ro.disconnect();mini?.onClose()
 }
 const d=mini?floatPlayer(content,cleanup):modal('教学录像 · '+labs[v.lab].name,content,'cinema',cleanup)
 const $d=s=>$(s,d),video=$d('video'),box=$d('.boxVideo'),seek=$d('input'),toggle=$d('.videoControls [data-act=toggle]')
 function align(){
  const r=offset+(remake?0:angleFor(v.id,video.currentTime))
  const w=box.clientWidth,h=box.clientHeight,f=Math.abs(r)%2
  video.style.width=(f?h:w)+'px';video.style.height=(f?w:h)+'px';video.style.transform='translate(-50%,-50%) rotate('+r*90+'deg)'
 }
 const ro=new ResizeObserver(align);ro.observe(box)
 function storePosition(){
  if(loading||!video.getAttribute('src')||video.readyState<1)return
  const t=video.currentTime
  if(!Number.isFinite(t))return
  db.video[v.id]=t>v.duration-2?0:t;save()
 }
 function jump(t,resume=true){
  target=Math.max(0,Math.min(v.duration-.05,Number(t)||0))
  if(!video.readyState)return
  video.currentTime=target;loading=false
  if(resume)video.play().catch(()=>{})
 }
 function open(t,resume=true){
  auto=resume
  $d('.fsSwitch button').textContent=remake?'切换到课堂原片':'切换到三维复现'
  for(const b of $$('.edition button',d))b.setAttribute('aria-pressed',String((b.dataset.act==='remade')===remake))
  if(mini)$d('.chapterChoice').innerHTML=v.chapters.map(([s,a],i)=>'<option value="'+i+'">'+clock(s)+'　'+esc(a)+'</option>').join('')
  $d('.videoHint').hidden=!!mini
  // Snapshot before changing src. The old file can queue a zero-time event for the new id.
  target=t??db.video[v.id]??0;loading=true;now=-1;offset=0;video.src=remake?v.reconstruction:v.src;syncCaptions(video,v.id,remake);seek.max=v.duration
  seek.value=target;$d('time').textContent=clock(target);$d('.videoHint').textContent=v.title
  $d('time:last-of-type').textContent=clock(v.duration)
  $d('.ch').innerHTML=v.chapters.map(([s,a,b],i)=>'<button data-act="seek'+i+'" title="'+esc(b)+'"><time>'+clock(s)+'</time><span>'+esc(a)+'</span></button>').join('')
  video.playbackRate=rate;video.onloadedmetadata=()=>{video.playbackRate=rate;align();jump(target,auto)}
  video.onerror=()=>{if(!video.getAttribute('src'))return;$d('.videoHint').hidden=false;$d('.videoHint').textContent=remake?'三维复现暂不可用，请切换课堂原片。':'未能播放录像，请检查本机视频文件或解码支持。原文件为 '+v.file}
 }
 video.ontimeupdate=()=>{
  const t=video.currentTime
  if(loading||!video.getAttribute('src'))return
  seek.value=t;$d('time').textContent=clock(t);align()
  storePosition()
  let i=v.chapters.findLastIndex(a=>a[0]<=t+.1)
  if(now!==i){
   now=i
   if(mini)$d('.chapterChoice').selectedIndex=i
   $$('.ch button',d).forEach((b,j)=>b.classList.toggle('live',i===j))
   if(i>=0){$d('.videoHint').textContent=v.chapters[i][2];if(!mini||d.classList.contains('pinned'))$d('.live')?.scrollIntoView({block:'nearest'})}
   else $d('.videoHint').textContent=v.title
  }else if(i===-1)$d('.videoHint').textContent=v.title
 }
 video.onpause=()=>{if(mini)$d('[data-act=miniPlay]').innerHTML=icon('Play');toggle.innerHTML=icon('Play');$d('.bigPlay').hidden=false}
 video.onplay=()=>{$('.cpPlayer video')?.pause();if(mini)$d('[data-act=miniPlay]').innerHTML=icon('Pause');toggle.innerHTML=icon('Pause');$d('.bigPlay').hidden=true}
 seek.oninput=()=>video.currentTime=+seek.value
 $d('.videoControls select').onchange=e=>{video.playbackRate=rate=db.config.speed=+e.target.value;save()}
 $d('.segments select').onchange=e=>{storePosition();v=videos.find(a=>a.id===+e.target.value);open()}
 if(mini)$d('.chapterChoice').onchange=e=>jump(v.chapters[+e.target.value][0])
 video.onclick=()=>handle('toggle')
 function handle(a,b){
  if(a==='follow'){
   const opts={lab:v.lab,id:v.id,second:loading?target:video.currentTime,remake,muted:video.muted}
   video.pause()
   $$('dialog[open]').reverse().forEach(dialog=>dialog.close())
   if(practice?.id===v.lab)practice.start(opts)
   else{pending=opts;go('lab/'+v.lab+'/'+(equipment[v.id]||0)+'/0/0')}
  }
  if(a==='switchEdition')a=remake?'original':'remade'
  if(a==='remade'||a==='original'){
   if(remake===(a==='remade')&&!video.error)return
   remake=a==='remade'
   open(loading?target:video.currentTime,loading?auto:!video.paused)
  }
  if(a==='toggle'||a==='miniPlay')video.paused?video.play().catch(()=>{}):video.pause()
  if(a==='rotate'){offset++;align()}
  if(a==='back'||a==='forward')video.currentTime+=a==='back'?-5:5
  if(a.startsWith('seek'))jump(v.chapters[+a.slice(4)][0])
  if(a==='mute'){video.muted=!video.muted;b.classList.toggle('active',video.muted)}
  if(a==='full')document.fullscreenElement?document.exitFullscreen():$d('.film').requestFullscreen?.()
 }
 act(d,handle)
 d.addEventListener('keydown',e=>{
  if(mini)e.stopPropagation()
  if(['SELECT','INPUT'].includes(e.target.tagName)||e.target.tagName==='BUTTON'&&(mini||e.key!==' '||e.target.closest('.edition,[data-act=follow]')))return
  if(e.key===' '){e.preventDefault();handle('toggle')}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')handle(e.key==='ArrowLeft'?'back':'forward')
 })
 video.muted=!!mini?.muted
 $d('[data-act=mute]').classList.toggle('active',video.muted)
 open(second)
 if(mini)return d
}
export function references(id){
 const a=labs[id]
 const d=modal(a.name+' · 复习资料','<div class="stack">'+formula(a)+(__COURSE_PACK__?videosFor(a)+refs(a):"")+'</div>','reference')
 act(d,mediaAction)
}
export function formula(a){
 return '<article class="formula"><div class="over">'+esc(a.concept)+'</div><strong>'+a.formula+'</strong><p>'+esc(a.explain)+'</p><div class="callout">'+icon('Lightbulb',17)+'<span>'+esc(a.trap)+'</span></div></article>'
}
export function videosFor(a){
 return '<div class="stack tight">'+a.videos.map(v=>'<button class="cliprow" data-act="video:'+v.id+'"><span class="playico">'+icon('Play',16)+'</span><div><b>'+esc(v.title)+'</b><small>'+v.chapters.length+' 节　'+clock(v.duration)+(db.video[v.id]?'　上次看到 '+clock(db.video[v.id]):'')+'</small></div>'+icon('ChevronRight')+'</button>').join('')+'</div>'
}
export function refs(a){
 return '<div class="row wrap">'+(a.photos.length?btn('实拍 '+a.photos.length+' 张','photo:'+a.id,'','Image'):'')+btn('报告原页','report:'+a.id,'','FileText')+btn('考试回忆','report:'+a.id+':-1','','NotebookTabs')+'</div>'
}
export function mediaAction(action){
 if(action.startsWith('pdf:')){const [,file,page]=action.split(':');window.open(sourceLink(file,page),'_blank','noopener');return true}
 const [a,id,ix]=action.split(':')
 if(a==='video')play(+id,ix!=null?+ix:undefined)
 if(a==='photo'||a==='report')imageView(+id,+ix||0,a==='report')
 if(a==='ref')references(+id)
}
export function library(el,param){
 let id=+param||0
 el.innerHTML='<div class="heading"><div><div class="over">学习资料</div><h1>录像与实验手册</h1><p>19 段录像均可切换课堂原片和三维复现。模拟读数用于观察变化，核对数值请看原片。</p></div><div class="row wrap"><a class="btn soft" href="#clips">'+icon('Play')+'课堂快练</a><a href="#identify/atlas/417" class="btn">'+icon('Camera')+'实拍图解</a><a href="#handbook" class="btn">'+icon('NotebookTabs')+'考前速查手册</a></div></div><div class="toolbar">'+
 '<label class="search">'+icon('Search')+'<input type="search" placeholder="搜接线、半波、调零、临界电流…"></label><select aria-label="实验筛选"><option value="0">全部实验</option>'+course.map(a=>'<option value="'+a.id+'" '+(id===a.id?'selected':'')+'>'+a.name+'</option>').join('')+'</select></div><div id="shelf"></div>'
 function render(){
  const term=$('input',el).value.trim().toLowerCase()
  const list=course.filter(a=>!id||a.id===id)
  let html=''
  for(const a of list){
   const clips=a.videos.flatMap(v=>v.chapters.filter(c=>[...c,a.name,v.title].join('').toLowerCase().includes(term)).map(c=>[v,...c]))
   const photos=a.photos.filter(n=>[a.name,photoLabels[n]].join('').toLowerCase().includes(term))
   const hit=[a.name,a.formula,a.explain,a.trap].join('').toLowerCase().includes(term)
   if(!clips.length&&!hit&&!photos.length)continue
   html+='<article class="panel lib"><div class="row between"><h2><span class="mono muted">'+pad(a.id)+'</span>　'+a.name+'</h2>'+btn('去实操','go:'+a.id,'plain','ArrowUpRight')+'</div><div class="libgrid"><div class="stack">'+formula(a)+refs(a)+'</div><div class="stack">'+videosFor(a)+
   (photos.length?'<div class="photos">'+photos.map(n=>'<button title="'+esc(photoLabels[n])+'" data-act="photo:'+a.id+':'+a.photos.indexOf(n)+'"><img loading="lazy" src="media/photos/'+n+'.jpg" alt="'+esc(photoLabels[n])+'"></button>').join('')+'</div>':'')+'</div></div>'+
   (clips.length?'<details '+(term?'open':'')+'><summary>'+clips.length+' 个操作章节</summary><div class="clist">'+clips.map(([v,t,title,b])=>'<button data-act="video:'+v.id+':'+t+'"><time>'+clock(t)+'</time><div><b>'+esc(title)+'</b><p>'+esc(b)+'</p><small>'+esc(v.title)+'</small></div>'+icon('Play')+'</button>').join('')+'</div></details>':'')+'</article>'
  }
  $('#shelf').innerHTML=(html||'<div class="panel empty">没有匹配的章节。试试另一种叫法或切换实验。</div>')+'<article class="panel"><h2>物理实验（一） · 10 份 PDF</h2><p class="sub">05 含试卷照片，19 含考试回忆，20 选取题库首页。01 为报告节选。手写作答仅供比对。</p><div class="doclist">'+docs.map(([k,n,c])=>'<a href="'+sourceLink(k)+'" target="_blank" rel="noopener">'+icon('FileText')+'<span>'+esc(n)+'</span>'+tag(k==='01'||k==='20'?'本期选页':'实验一','neutral')+'<small>'+c+' 页</small>'+icon('ArrowUpRight',16)+'</a>').join('')+'</div></article>'
 }
 $('input',el).oninput=render;$('select',el).onchange=e=>{id=+e.target.value;render()}
 render()
 return act(el,(a)=>{if(a.startsWith('go:'))go('lab/'+a.slice(3));else mediaAction(a)})
}

