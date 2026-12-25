import {encode,decode} from './storeCodec.js'
import {Atom,Ruler,House,BookOpen,SlidersHorizontal,NotebookTabs,Telescope,Radio,ArrowUpRight,ArrowLeft,ArrowRight,ChevronRight,ChevronDown,ChevronLeft,Clock,AlarmClock,SquareCheck,Check,CheckCheck,CircleCheck,X,Star,ChartNoAxesCombined,Expand,Focus,Plus,Minus,Scan,RotateCcw,RotateCw,ClipboardList,Search,Trash2,TriangleAlert,Lightbulb,Info,Download,Upload,Play,Image,HelpCircle,FileText,Bookmark,BookMarked,GraduationCap,ListChecks,LineChart,Timer,Menu,MoreHorizontal,Eye,EyeOff,Pencil,ChartSpline,Microscope,Calendar,ClipboardCheck,Monitor,Plug,Link,Link2Off,Target,History,RefreshCw,Save,Library,Layers,Keyboard,Maximize,Minimize,Volume2,Settings2,MousePointer2,Pin,FilePenLine,GalleryHorizontalEnd,StickyNote,Undo2,Redo2,Eraser,PenTool,Highlighter,Move,Copy,Mouse,SquarePen,Crosshair,PanelLeftClose,PanelLeftOpen,ChevronsRight,Pause,Book,Calculator,Shuffle,Printer,FlaskConical,CornerDownLeft,List,ZoomIn,ZoomOut,Camera,PanelRightClose,PanelRightOpen,Fullscreen,NotebookPen,Table2,Route,Waves,Orbit,Sun,Moon,RotateCcwSquare,SwitchCamera,FileClock,CircleDot,Flag,SkipForward,Tags,SquareArrowOutUpRight,HardDrive} from 'lucide'
const icons={Atom,Ruler,House,BookOpen,SlidersHorizontal,NotebookTabs,Telescope,Radio,ArrowUpRight,ArrowLeft,ArrowRight,ChevronRight,ChevronDown,ChevronLeft,Clock,AlarmClock,SquareCheck,Check,CheckCheck,CircleCheck,X,Star,ChartNoAxesCombined,Expand,Focus,Plus,Minus,Scan,RotateCcw,RotateCw,ClipboardList,Search,Trash2,TriangleAlert,Lightbulb,Info,Download,Upload,Play,Image,HelpCircle,FileText,Bookmark,BookMarked,GraduationCap,ListChecks,LineChart,Timer,Menu,MoreHorizontal,Eye,EyeOff,Pencil,ChartSpline,Microscope,Calendar,ClipboardCheck,Monitor,Plug,Link,Link2Off,Target,History,RefreshCw,Save,Library,Layers,Keyboard,Maximize,Minimize,Volume2,Settings2,MousePointer2,Pin,FilePenLine,GalleryHorizontalEnd,StickyNote,Undo2,Redo2,Eraser,PenTool,Highlighter,Move,Copy,Mouse,SquarePen,Crosshair,PanelLeftClose,PanelLeftOpen,ChevronsRight,Pause,Book,Calculator,Shuffle,Printer,FlaskConical,CornerDownLeft,List,ZoomIn,ZoomOut,Camera,PanelRightClose,PanelRightOpen,Fullscreen,NotebookPen,Table2,Route,Waves,Orbit,Sun,Moon,RotateCcwSquare,SwitchCamera,FileClock,CircleDot,Flag,SkipForward,Tags,SquareArrowOutUpRight,HardDrive}
export const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s))
export function icon(name,size=18){
 const arr=icons[name]
 if(!arr){console.warn('Missing icon',name);return ''}
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+arr.map(([tag,a])=>'<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const fmt=(n,d=3)=>Number.isFinite(n)?String(+n.toFixed(d)):'—'
export const pad=n=>String(n).padStart(2,'0')
export const clock=s=>pad(Math.floor(Math.max(0,s)/60))+':'+pad(Math.floor(Math.max(0,s)%60))
export const date=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
export const shuffled=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export const btn=(text,act,cls='',ico='',attrs='')=>'<button type="button" data-act="'+esc(act)+'" class="btn '+cls+'" '+attrs+'>'+(ico?icon(ico):'')+text+'</button>'
export const ib=(desc,act,i,cls='')=>btn('',act,'ib '+cls,i,'aria-label="'+esc(desc)+'" title="'+esc(desc)+'"')
export const tag=(name,cls='')=>'<span class="tag '+cls+'">'+name+'</span>'
export const meter=(n,d,cls='')=>'<div class="track '+cls+'"><i style="width:'+Math.min(100,Math.max(0,d?100*n/d:0))+'%"></i></div>'
export const options=(xs,t)=>xs.map((x,i)=>'<option value="'+i+'" '+(+t===i?'selected':'')+'>'+esc(x)+'</option>').join('')
export const num=v=>{if(v==null)return null;let s=String(v).normalize('NFKC').trim().replace(/[−–]/g,'-').replace(/[×*]\s*10\s*\^?\s*/g,'e');return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)&&Number.isFinite(+s)?+s:null}
export function download(name,data,type='application/json'){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
let toastTimer
export function toast(msg,timeout=3100){
 let box=$('#toast')
 if(!box){
  box=document.createElement('div');box.id='toast';box.setAttribute('role','status')
  document.body.append(box)
 }
 const host=$$('dialog[open]').at(-1)||document.body
 if(box.parentNode!==host)host.append(box)
 box.textContent=msg;box.hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,timeout)
}
export const desktop=globalThis.location?.hostname==='study.zhiheng.example'&&!!globalThis.chrome?.webview
export const KEY='zhiheng.lab.open.v1'
function migrate(v){
 if(v.bankEdition==='recall1')return v
 const {attempts,drafts,config,video,last,labBest,reading,photos}=v
 return {...defaults(),...Object.fromEntries(Object.entries({attempts,drafts,config,video,last,labBest,reading,photos}).filter(([,x])=>x!==undefined)),bankEdition:'recall1'}
}
const defaults=()=>({version:1,stat:{},stars:{},notes:{},papers:[],attempts:[],drafts:{},study:{},video:{},last:null,paper:null,config:{audio:true}})
let readOnly=false,lastValue=null
function read(){
 try{
  lastValue=localStorage.getItem(KEY)
  return {...defaults(),...migrate(decode(lastValue||'{}'))}
 }catch{
  readOnly=true
  window.addEventListener('load',()=>toast('未能读取学习进度，已保留原存档。本页仅临时练习，可在设置中恢复备份。',15000),{once:true})
  return defaults()
 }
}
function writeValue(value,force=false){
 if(readOnly&&!force)return
 if(lastValue===value&&!force)return
 if(!force&&localStorage.getItem(KEY)!==lastValue){
  readOnly=true
  toast('另一个窗口已更新存档。本窗口将停止自动覆盖，请导出当前进度或刷新读取新存档。',18000)
  return
 }
 localStorage.setItem(KEY,value)
 lastValue=value
}
export const db=read()
let timer
export function save(now=false){
 clearTimeout(timer)
 const f=()=>{
  if(readOnly)return
  try{writeValue(encode(db))}
  catch{
   try{writeValue(encode(db,true))}
   catch{toast('本机无法保存本次进度。请在存档与设置中导出备份后再退出。',12000)}
  }
 }
 if(now)f();else timer=setTimeout(f,180)
}
export function backup(){
 save(true);download('知衡学习存档-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(db))
}
export function restore(validate){
 const file=document.createElement('input');file.type='file';file.accept='.json'
 file.onchange=async()=>{
  const f=file.files?.[0]
  if(!f)return
  try{await restoreText(await f.text(),validate)}catch{toast('未能读取这份存档。')}
 }
 file.click()
}
export async function restoreText(text,validate){
  try{
   const original=JSON.parse(text);if(original?.version!==1||!original.stat||!original.study||!original.drafts||!Array.isArray(original.attempts)||!Array.isArray(original.papers))throw Error();const a=migrate(original)
   if(a?.version!==1||!a.stat||!Array.isArray(a.papers)||!Array.isArray(a.attempts)||!a.drafts||!a.study)throw Error()
   validate?.(a)
   if(!await ask('恢复这份学习存档？',''+(original.bankEdition==='recall1'?'当前学习进度将由文件中的内容替换。':'旧题库备份只迁移实验、录像等兼容记录，当前笔试进度会清空。')+'建议先导出当前存档。','确认恢复'))return
   writeValue(encode({...defaults(),...a}),true)
   readOnly=true
   location.reload()
  }catch{toast('无法导入，请选择本系统导出的完整 JSON 存档。')}
}

if(desktop)window.zhihengSnapshot=final=>{
 if(readOnly)return null
 if(final)window.dispatchEvent(new Event('pagehide'))
 save(true)
 if(readOnly||JSON.stringify(db)===JSON.stringify(defaults()))return null
 return db
}
export function modal(title,html,cls='',onClose=null){
 const d=document.createElement('dialog')
 d.className=cls;d.innerHTML='<div class="modalbar"><h2>'+title+'</h2>'+ib('关闭','close','X')+'</div><div class="modalbody">'+html+'</div>'
 document.body.append(d)
 d.addEventListener('click',e=>{
  if(e.target.closest('[data-act="close"]'))d.close()
  else if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}
 })
 d.addEventListener('close',()=>{if($('#toast',d))document.body.append($('#toast',d));onClose?.(d);d.remove()},{once:true})
 d.showModal()
 return d
}
export function ask(title,msg,action='确定'){
 return new Promise(resolve=>{
  const d=modal(esc(title),'<p>'+esc(msg)+'</p><div class="row end">'+btn('取消','close')+btn(action,'ok','primary')+'</div>','ask',m=>resolve(m.returnValue==='yes'))
  $('[data-act=ok]',d).onclick=()=>d.close('yes')
 })
}
export function act(root,fn){
 const cb=e=>{
  const t=e.target.closest('[data-act]')
  if(t&&root.contains(t)&&!t.disabled)fn(t.dataset.act,t,e)
 }
 root.addEventListener('click',cb)
 return ()=>root.removeEventListener('click',cb)
}
let ac
export function clickTone(freq=460){
 if(!db.config.audio)return
 try{
  ac??=new AudioContext()
  const o=ac.createOscillator(),g=ac.createGain()
  o.type='triangle';o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.48,ac.currentTime+.044)
  o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.047,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.059);o.start();o.stop(ac.currentTime+.06)
 }catch{}
}
window.addEventListener('pagehide',()=>save(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)})
export function go(url){
 if(location.hash==='#'+url)window.dispatchEvent(new Event('hashchange'))
 else location.hash=url
}
export const pct=(x,y)=>y?Math.round(x/y*100):0

