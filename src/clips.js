import {syncCaptions} from './captions.js'
import {$,$$,btn,ib,icon,esc,pad,clock,db,save,act,shuffled,toast,meter} from './core.js'
import {course,labs} from './course.js'
import {play,angleFor} from './library.js'
import {stops,byKey,speeds,validClips} from './clipList.js'

const first=stops[0]
export function clips(el,route){
 let remake=false
 const s=validClips(db.clips)? db.clips : (db.clips={current:first.key,pos:first.start,answers:{},speed:1,loop:false,group:'focus'})
 const wrong=()=>stops.filter(x=>s.answers[x.key]&&s.answers[x.key].pick!==0)
 const listFor=g=>g==='focus'?stops.filter(x=>x.focus):g==='wrong'?wrong():g==='all'?stops:stops.filter(x=>x.lab===+g)
 if(route==='wrong'&&wrong().length)s.group='wrong'
 if(Object.hasOwn(byKey,route)){s.group='all';if(s.current!==route)s.pos=byKey[route].start;s.current=route}
 if(!listFor(s.group).length)s.group='focus'
 let list=listFor(s.group),x=byKey[s.current],player,frame,clean=false,lastSaved=0,order,graded=false,videoEnd=false
 const pick=t=>$(t,el)
 el.innerHTML=`<div class="heading clipHeading"><div><div class="over">主动回忆　/　课堂录像</div><h1>课堂快练</h1></div>
  <div class="row wrap"><a class="btn" href="#sprint">${icon('NotebookTabs')}考前冲刺</a><a class="btn" href="#library">${icon('Library')}全部录像</a></div></div>
  <div class="clipGrid"><div class="clipLesson">
   <section class="clipFilm">
    <div class="clipMeta row between wrap"><div id="clipMeta"></div><div class="edition" hidden>${btn('三维复现','clipModel')+btn('课堂原片','clipOriginal')}</div>${btn('完整录像','fullMovie','','SquareArrowOutUpRight')}</div>
    <div class="clipStage"></div>
    <div class="clipBar">
     <div class="clipSeek"><time></time><input type="range" step=".05" aria-label="片段进度"><time></time></div>
     <div class="row between"><div class="row">${ib('播放或暂停 · 空格','toggleClip','Play')}${ib('快退 3 秒 · ←','skipBack','Undo2')}${ib('快进 3 秒 · →','skipFwd','Redo2')}</div>
     <div class="row">${ib('静音或恢复声音','clipMute','Volume2')}<select aria-label="播速">${speeds.map(v=>'<option value="'+v+'" '+(v===s.speed?'selected':'')+'>'+v+'×</option>').join('')}</select>${btn('单段循环','clipLoop','','RefreshCw')}${ib('全屏','clipFull','Maximize')}</div></div>
    </div>
   </section>
   <section class="panel clipQ"></section>
   <div class="row wrap between clipLinks"><div class="row wrap"></div>${btn('下一段','nextClip','primary','SkipForward')}</div>
  </div>
  <section class="panel clipIndex">
   <div class="row between"><h2>片段目录</h2><small id="clipCount"></small></div>
   <div class="clipTabs"></div>
   <select id="clipLab" aria-label="按实验筛选"><option value="">按实验筛选</option>${course.map(a=>'<option value="'+a.id+'">'+pad(a.id)+'　'+esc(a.name)+'</option>').join('')}</select>
   <div id="clipProgress"></div>
   <div class="clipItems"></div>
   <p>看完片段，进入同一实验的原题练习。</p>
  </section></div>`
 const stage=pick('.clipStage'),seek=pick('.clipSeek input'),rate=pick('.clipBar select')
 const selected=(t,v)=>{t.setAttribute('aria-pressed',String(v));t.classList.toggle('on',v)}
 const loopUI=()=>selected(pick('[data-act=clipLoop]'),s.loop)
 function side(navigate=false){
  const result=list.filter(e=>s.answers[e.key]?.pick===0).length,total=list.reduce((a,b)=>a+b.end-b.start,0)
  pick('#clipCount').textContent=list.length+' 段  /  '+clock(total)
  pick('.clipTabs').innerHTML=[['focus','速看 9'],['all','全部 27']].map(([k,label])=>btn(label,'group:'+k,s.group===k?'soft':'plain', '',k==='wrong'&&!wrong().length?'disabled':'')).join('')
  pick('#clipLab').value=+s.group?s.group:''
  pick('#clipProgress').hidden=true;pick('#clipProgress').innerHTML='<div class="row between"><small>本组答对</small><b>'+result+' / '+list.length+'</b></div>'+meter(result,list.length)
  const box=pick('.clipItems'),top=box.scrollTop
  box.innerHTML=list.map((e,i)=>{
   const a=s.answers[e.key],active=e===x
   return `<button class="clipLine ${active?'now':''}" data-act="clip:${e.key}" ${active?'aria-current="true"':''}>
    <span>${active?icon('Play',15):pad(i+1)}</span><div><b>${e.title}</b><small>${labs[e.lab].name} · ${clock(e.end-e.start)}</small></div>
    ${a?'<em class="'+(a.pick?'miss':'')+'">'+icon(a.pick?'RotateCcw':'CircleCheck',16)+'</em>':''}</button>`
  }).join('')
  box.scrollTop=top
  const active=pick('.clipLine.now')
  if(navigate&&active){
   const y=active.getBoundingClientRect().top-box.getBoundingClientRect().top
   if(y<0||y+active.offsetHeight>box.clientHeight)box.scrollTop+=y-box.clientHeight/2+active.offsetHeight/2
  }
 }
 function quiz(){
  pick('.clipQ').innerHTML='<div class="row between"><b>试卷与考试回忆</b><a class="btn soft" href="#quiz/'+x.lab+'">练本实验题</a></div><p>本段用于观察操作。点击上方按钮，按原题库练习。</p>'
 }
 function tick(){
  if(!player||clean)return
  const t=Math.min(x.end,Math.max(player.currentTime,x.start))
  seek.value=t
  pick('.clipSeek time').textContent=clock(t)
  if(t>=x.end-0.008&&!player.paused&&!player.seeking)finish()
  if(!player.paused&&Date.now()-lastSaved>4500)remember()
 }
 function finish(){
  if(s.loop){player.currentTime=x.start;if(player.paused)start();return}
  player.pause();videoEnd=true
  if(pick('#clipWatch'))pick('#clipWatch').textContent='已播完'
  update()
 }
 function animate(){tick();if(!clean&&!player.paused)frame=requestAnimationFrame(animate)}
 function update(){
  if(!player||clean)return
  if(pick('#clipWatch'))pick('#clipWatch').textContent=videoEnd?'已播完':!player.paused?'播放中':player.currentTime>x.start+.2?'已暂停':'可先作答'
  pick('.clipBar [data-act=toggleClip]').innerHTML=icon(player.paused?'Play':'Pause')
  pick('.clipOverlay').innerHTML=icon(videoEnd?'RotateCcw':'Play',27)
  pick('.clipOverlay').hidden=!player.paused
 }
 function remember(immediate=false){
  if(!player||clean||!player.readyState)return
  s.pos=videoEnd?x.start:Math.min(x.end,Math.max(x.start,player.currentTime))
  lastSaved=Date.now()
  save(immediate)
 }
 function start(){
  if(!player||player.error)return
  if(videoEnd||player.currentTime>=x.end-.04||player.currentTime<x.start)player.currentTime=x.start
  videoEnd=false
  if(pick('#clipWatch'))pick('#clipWatch').textContent='播放中'
  const target=player
  player.play().catch(e=>{if(e.name!=='AbortError'&&target===player&&!clean)toast('点播放继续，或打开完整录像查看。')})
 }
 function setVideoSize(){
  const angle=remake?0:angleFor(x.video.id,x.start),w=stage.clientWidth,h=stage.clientHeight
  player.style.cssText='width:'+(angle?h:w)+'px;height:'+(angle?w:h)+'px;transform:translate(-50%,-50%) rotate('+(angle*90)+'deg)'
 }
 const resize=new ResizeObserver(setVideoSize)
 function teardown(){
  if(!player)return
  cancelAnimationFrame(frame);resize.disconnect()
  player.onplay=player.onpause=player.onloadedmetadata=player.ontimeupdate=player.onended=player.onerror=null
  player.pause();player.removeAttribute('src');player.load()
 }
 function show(e,resume=false,run=false){
  const muted=player?.muted||false
  teardown()
  x=e;videoEnd=false
  const pos=resume&&s.current===x.key&&s.pos<x.end-.3?s.pos:x.start
  s.current=x.key;s.pos=pos;save()
  graded=Boolean(s.answers[x.key])&&s.group!=='wrong';order=shuffled([0,1,2])
  pick('.edition').hidden=false
  for(const b of el.querySelectorAll('.edition button'))b.setAttribute('aria-pressed',String((b.dataset.act==='clipModel')===remake))
  pick('#clipMeta').innerHTML=`<small>${pad(x.lab)}　${labs[x.lab].name}　·　片段 ${clock(x.start)}–${clock(x.end)}</small><h3>${x.title}</h3>`
  pick('.clipLinks > div').innerHTML=`<a class="btn" href="#demo/${x.route}">${icon('Play')}分步示范</a><a class="btn soft" href="#lab/${x.route}/1">${icon('FlaskConical')}自己做</a>`
  side(true);quiz()
  seek.min=x.start;seek.max=x.end;seek.value=pos
  pick('.clipSeek time').textContent=clock(pos)
  pick('.clipSeek time:last-child').textContent=clock(x.end)
  stage.innerHTML=`<video playsinline preload="auto" aria-label="${esc(x.title)}"></video>${ib('播放片段','toggleClip','Play','clipOverlay')}`
  player=pick('.clipStage video');player.muted=muted
  player.onloadedmetadata=()=>{player.currentTime=pos;player.playbackRate=s.speed;setVideoSize()}
  player.onplay=()=>{update();cancelAnimationFrame(frame);animate()}
  player.onpause=()=>{cancelAnimationFrame(frame);update();remember()}
  player.ontimeupdate=tick;player.onended=finish
  player.onerror=()=>{if(!clean)toast('未能打开该段录像，请确认已完整解压离线包。')}
  player.src=remake?x.video.reconstruction:x.video.src;syncCaptions(player,x.video.id,remake);player.playbackRate=s.speed;player.currentTime=pos
  resize.observe(stage);setVideoSize();update()
  if(run)start()
 }

 function navigate(e,run=false){
  show(e,false,run)
  if(pick('.clipLesson').getBoundingClientRect().top<0)pick('.clipLesson').scrollIntoView({block:'start'})
 }
 function choose(g){
  const sub=listFor(g)
  if(!sub.length)return
  s.group=g;list=sub;navigate(list.find(e=>s.answers[e.key]?.pick!==0)||list[0])
 }
 function position(t){
  videoEnd=false;player.currentTime=Math.min(x.end,Math.max(x.start,t));update()
  if(pick('#clipWatch'))pick('#clipWatch').textContent=player.paused?'可先作答':'播放中'
  tick();remember()
 }
 function action(a){
  const [k,v]=a.split(':')
  if(k==='group')choose(v)
  if(k==='clip')navigate(byKey[v],true)
  if(k==='nextClip'){
   if(s.group==='wrong'){
    // Keep feedback in place until the learner advances, then drop corrected items.
    const outstanding=wrong()
    if(outstanding.length){
     list=outstanding
     return navigate(list.find(e=>stops.indexOf(e)>stops.indexOf(x))||list[0],true)
    }
    s.group='all';list=stops
    const more=stops.find(e=>s.answers[e.key]?.pick!==0)
    if(!more){save();side();toast('全部片段都已答对，可以到实验台试一遍。');return}
    toast('这组错题已订正，继续下一段未掌握的操作。');return navigate(more)
   }
   const next=list.indexOf(x)+1
   if(next===list.length&&list.every(e=>s.answers[e.key]?.pick===0)){
    const more=stops.find(e=>s.answers[e.key]?.pick!==0)
    if(s.group!=='all'&&more){s.group='all';list=stops;toast('本组已全部答对，继续下一段未掌握的操作。');return navigate(more)}
    toast('本组已全部答对，可以到实验台试一遍。')
   }
   navigate(list[next%list.length],true)
  }
  if(k==='answer'&&!graded){
   player.pause()
   s.answers[x.key]={pick:+v,at:Date.now(),tries:1+(s.answers[x.key]?.tries||0)}
   graded=true;save(true);quiz();side()
   const f=pick('.clipFeedback')
   if(f.getBoundingClientRect().bottom>innerHeight)f.scrollIntoView({block:'nearest'})
  }
  if(k==='retryClip'){graded=false;order=shuffled([0,1,2]);quiz()}
  if(k==='rewatch'){graded=false;order=shuffled([0,1,2]);quiz();position(x.start);start();stage.scrollIntoView({block:'nearest'})}
  if(k==='fullMovie'){player.pause();play(x.video.id,player.currentTime||x.start,null,remake)}
  if((k==='clipModel'||k==='clipOriginal')&&remake!==(k==='clipModel')){
   const run=!player.paused
   remember();remake=!remake;show(x,true,run)
  }
  if(k==='toggleClip')player.paused?start():player.pause()
  if(k==='skipBack'||k==='skipFwd')position(player.currentTime+(k==='skipBack'?-3:3))
  if(k==='clipLoop'){s.loop=!s.loop;loopUI();save()}
  if(k==='clipMute'){player.muted=!player.muted;selected(pick('[data-act=clipMute]'),player.muted)}
  if(k==='clipFull'){
   if(document.fullscreenElement)document.exitFullscreen?.()
   else if(pick('.clipFilm').requestFullscreen)pick('.clipFilm').requestFullscreen().catch(()=>toast('当前窗口不支持全屏。'))
   else toast('当前窗口不支持全屏。')
  }
 }
 function keys(e){
  if($('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('select,input,textarea,[contenteditable]'))return
  if(e.key===' '&&e.target.closest('button,a')&&e.target.closest('[data-act]')?.dataset.act!=='toggleClip')return
  const k={' ':'toggleClip',ArrowLeft:'skipBack',ArrowRight:'skipFwd'}[e.key]
  if(k){e.preventDefault();action(k)}
 }
 const off=act(el,action),hide=()=>remember(true)
 document.addEventListener('keydown',keys);window.addEventListener('pagehide',hide)
 seek.oninput=()=>position(+seek.value)
 stage.onclick=e=>{if(e.target===stage||e.target===player)action('toggleClip')}
 rate.onchange=()=>{s.speed=+rate.value;player.playbackRate=s.speed;save()}
 pick('#clipLab').onchange=e=>choose(e.target.value||'all')
 loopUI()
 show(list.includes(x)?x:list[0],true)
 return ()=>{
  document.removeEventListener('keydown',keys);window.removeEventListener('pagehide',hide)
  remember(true);clean=true;off();teardown()
 }
}
