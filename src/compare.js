import {syncCaptions} from './captions.js'
import {btn,ib,act,esc,clock,db,save,$,$$,icon} from './core.js'
import {labs,photoLabels} from './course.js'
import {imageView,play,angleFor} from './library.js'
import {clamp} from './physics.js'

export const preferred={1:[9],7:[3,2],9:[14,13,15],17:[18,19],23:[11,12],28:[5,6],32:[7,8],36:[16],38:[1,1]}
const covers={7:[409,409],9:[427,425,425],17:[417,417],23:[428,429],28:[411,413],32:[419,415],36:[421],38:[408,408]}
const oddNote=(id,v,photo,source)=>id===28&&v===1&&source==='video'?'录像演示 XD-FHZ。LB-FH 的旋钮位置请对照设备实拍。':
 id===32&&v===0&&photo===415&&source==='photo'?'这张实拍为 DH-GD-1。当前按键版请对照 XD-P3 录像。':
 id===9&&v===0&&photo!==427&&source==='photo'?'这是箱式电桥设备。自组桥接线请查看自组桥教学录像。':''
export function compareController(panel,id,v,cam,step){
 const lab=labs[id],photos=lab.photos
 const first=lab.videos.find(x=>x.id===preferred[id]?.[v])||lab.videos[0]
 let file=first,photo=covers[id]?.[v]||photos[0],source=photos.length&&!(id===32&&!v)?'photo':'video'
 let remake=false,close,secs=Object.create(null),rate=db.config.speed||1
 function leave(){close?.();close=null}
 function show(){
  leave()
  const q=s=>$(s,panel)
  const film=source==='video',current=step?.()
  const options=(film?lab.videos.map(f=>[f.id,f.title]):photos.map(n=>[n,photoLabels[n]])).map(([n,t])=>'<option value="'+n+'" '+(n===(film?file.id:photo)?'selected':'')+'>'+esc(t)+'</option>').join('')
  const note=oddNote(id,v,photo,source)
  panel.innerHTML='<section class="sideCompare"><div class="row between"><h3>边看边做</h3>'+btn('回到调节','tab:control','plain','SlidersHorizontal')+'</div><div class="compareChoices">'+(photos.length?btn('设备实拍','cpPhoto',film?'':'soft','Camera'):'')+btn('课堂录像','cpFilm',film?'soft':'','Play')+'</div><select id="cpSource" aria-label="切换实物参考">'+options+'</select>'+
  (note?'<small class="cpWarn">'+esc(note)+'</small>':'')+
   (film?'<div class="edition">'+btn('三维复现','cpModel')+btn('课堂原片','cpOriginal')+'</div>':'')+
   (film?'<div class="cpPlayer"><video preload="metadata" playsinline></video></div><div class="cpTransport"><div class="row">'+ib('播放或暂停','cpPlay','Play')+ib('退 5 秒','cpBack','Undo2')+ib('进 5 秒','cpForward','Redo2')+'<time></time><select id="cpRate" aria-label="旁放速度">'+[.5,.75,1,1.25,1.5,1.75,2].map(x=>'<option value="'+x+'" '+(+rate===x?'selected':'')+'>'+x+'×</option>').join('')+'</select>'+ib('打开完整播放器','cpFull','Expand')+'</div><input id="cpTime" aria-label="旁放进度" type="range" value="0" min="0" max="'+file.duration+'" step=".1"></div>'+btn('小窗跟练并回到调节','floatSide','soft','Expand')+'<div class="cpNote"></div>':
    '<div class="cpPhoto"><img alt="'+esc(photoLabels[photo])+'" draggable="false" src="media/photos/'+photo+'.jpg"></div><div class="row between">'+ib('上一张实拍','cpPrev','ChevronLeft')+ib('缩小实拍','cpMinus','Minus')+btn('适应','cpFit','plain')+ib('放大实拍','cpPlus','Plus')+ib('打开原图','cpFull','Expand')+ib('下一张实拍','cpNext','ChevronRight')+'</div><small>滚轮或双击放大照片，拖动查看细节。左侧仪器仍可直接操作。</small><a class="btn" href="#identify/atlas/'+photo+'">'+icon('Focus')+'查看部件图解</a>')+
   (current?.clip?btn('对照当前步骤 · '+clock(current.clip[1]),'cpStep','soft wide','Play'):'')+
   '<label class="cpCam">实验台镜头<select id="cpCamera" aria-label="对照时切换镜头">'+cam.views.map(([t],j)=>'<option value="'+j+'" '+(j===+cam.value()?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'+
   (film?'<div class="cpChapters">'+file.chapters.map(([s,title],i)=>'<button data-act="cpSeek:'+i+'"><time>'+clock(s)+'</time><span>'+esc(title)+'</span></button>').join('')+'</div>':'')+'</section>'
  panel.scrollTop=0
  const video=q('video'),image=q('.cpPhoto img')
  const vid=file
  let ro,dx=0,dy=0,scale=1,start,chapter=-1
  const draw=()=>{image.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'}
  const zoom=(how,x=0,y=0)=>{
   const z=clamp(scale*how,1,10)
   dx=x+(dx-x)*z/scale;dy=y+(dy-y)*z/scale;scale=z
   if(z===1)dx=dy=0
   draw()
  }
  const sync=()=>{
   if(!video)return
   const seconds=video.currentTime||0,rot=remake?0:angleFor(vid.id,seconds),box=q('.cpPlayer')
   if(!box)return
   const w=box.clientWidth,h=box.clientHeight
   video.style.width=(rot?h:w)+'px';video.style.height=(rot?w:h)+'px'
   video.style.transform='translate(-50%,-50%) rotate('+rot*90+'deg)'
   q('#cpTime').value=seconds;q('.cpTransport time').textContent=clock(seconds)
   const at=vid.chapters.findLastIndex(([n])=>n<=seconds+.02)
   if(at!==chapter){
    chapter=at
    $$('.cpChapters button',panel).forEach((b,i)=>b.classList.toggle('current',i===at))
    q('.cpNote').textContent=vid.chapters[at]?.[2]||''
   }
  }
  const jump=seconds=>{video.currentTime=clamp(seconds,0,vid.duration-.05);sync()}
  function restart(fn){leave();fn();show()}
  if(image){
   const box=q('.cpPhoto')
   box.onwheel=e=>{e.preventDefault();const r=box.getBoundingClientRect();zoom(e.deltaY>0?.83:1.21,e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)}
   box.ondblclick=()=>zoom(scale>1?0:2.2)
   box.onpointerdown=e=>{start=[e.clientX-dx,e.clientY-dy];box.setPointerCapture(e.pointerId)}
   box.onpointermove=e=>{if(start){dx=e.clientX-start[0];dy=e.clientY-start[1];draw()}}
   box.onpointerup=box.onpointercancel=()=>start=null
  }else{
   const update=()=>{const b=q('[data-act="cpPlay"]');if(b)b.innerHTML=icon(video.paused?'Play':'Pause')}
   ro=new ResizeObserver(sync);ro.observe(q('.cpPlayer'))
   let target=secs[vid.id]??vid.chapters[0][0],resume=false
   const load=()=>{
    if(video.readyState){target=video.currentTime;resume=!video.paused}
    for(const b of $$('.edition button',panel))b.setAttribute('aria-pressed',String((b.dataset.act==='cpModel')===remake))
    video.src=remake?vid.reconstruction:vid.src;syncCaptions(video,vid.id,remake)
   }
   for(const b of $$('.edition button',panel))b.onclick=()=>{if(remake!==(b.dataset.act==='cpModel')){remake=!remake;load()}}
   video.onloadedmetadata=()=>{jump(target);video.playbackRate=rate;if(resume)video.play().catch(()=>{})}
   video.ontimeupdate=sync;video.onpause=video.onplay=update
   video.onerror=()=>{const msg=q('.cpNote');if(msg&&video.getAttribute('src'))msg.textContent='录像未能载入，请检查 media 文件夹。'}
   video.onclick=()=>video.paused?video.play().catch(()=>{}):video.pause()
   load()
   q('#cpTime').oninput=e=>jump(+e.target.value)
   q('#cpRate').onchange=e=>{rate=+e.target.value;video.playbackRate=rate;db.config.speed=rate;save()}
   sync()
  }
  q('#cpSource').onchange=e=>restart(()=>{if(film)file=lab.videos.find(f=>f.id===+e.target.value);else photo=+e.target.value})
  q('#cpCamera').onchange=e=>cam.set(+e.target.value)
  const off=act(q('.sideCompare'),a=>{
   const [key,arg]=a.split(':')
   if(key==='cpFilm'||key==='cpPhoto')restart(()=>source=key==='cpFilm'?'video':'photo')
   if(key==='cpMinus'||key==='cpPlus'||key==='cpFit')zoom(key==='cpFit'?0:key==='cpPlus'?1.5:2/3)
   if(key==='cpPrev'||key==='cpNext')restart(()=>photo=photos[(photos.indexOf(photo)+(key==='cpNext'?1:-1)+photos.length)%photos.length])
   if(key==='cpPlay')video.click()
   if(key==='cpForward'||key==='cpBack')jump(video.currentTime+(key==='cpForward'?5:-5))
   if(key==='cpSeek')jump(vid.chapters[+arg][0])
   if(key==='cpFull'){
    if(video){video.pause();play(vid.id,video.currentTime,null,remake)}
    else imageView(id,photos.indexOf(photo))
   }
   if(key==='cpStep'&&current?.clip)restart(()=>{source='video';file=lab.videos.find(v=>v.id===current.clip[0])||first;secs[file.id]=current.clip[1]})
  })
  close=()=>{
   off();ro?.disconnect()
   if(video){
    if(video.readyState)secs[vid.id]=video.currentTime
    video.onpause=video.onplay=video.ontimeupdate=video.onloadedmetadata=video.onerror=null
    video.pause();video.removeAttribute('src');video.load()
   }
  }
 }
 return {show,leave}
}

