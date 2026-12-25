import {$,esc,btn} from './core.js'

// The open build has no course bank. Show the existing lab task and its actual records.
export function mountTaskPage(root,p,d,record,analysis){
 const host=$('.labbody',root),card=document.createElement('aside')
 card.className='examPage deskFloat taskPage'
 card.innerHTML='<header class="deskHandle"><strong>实操任务单</strong>'+btn('收起','foldPage','plain')+'</header>'+
  '<div class="deskScroll"><div class="deskTitle"><small>限时实操 · 开源版</small><h2>'+esc(p.tasks[+$('#tasks',root).value])+'</h2></div>'+
  '<section class="deskQ"><b>实验要求</b><p>'+esc(p.goal)+'</p></section>'+
  '<section class="deskQ"><b>测量记录</b><div class="taskRows"></div></section></div>'+
  '<footer class="row">'+btn('记录数据','recordPage','soft')+btn('处理与作答','processPage','primary')+'</footer>'
 host.append(card)
 const handle=$('.deskHandle',card)
 function update(){
  $('.taskRows',card).innerHTML=d.rows.length?'<table><thead><tr>'+p.columns.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+
   d.rows.map(r=>'<tr>'+r.v.map(n=>'<td>'+esc(n??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>记录后，读数会同步到这里。</p>'
 }
 function limit(x,y){
  card.style.left=Math.max(0,Math.min(x,host.clientWidth-card.offsetWidth))+'px'
  card.style.top=Math.max(0,Math.min(y,host.clientHeight-card.offsetHeight))+'px'
 }
 function toggle(){card.hidden=!card.hidden;if(!card.hidden)limit(card.offsetLeft,card.offsetTop)}
 handle.onpointerdown=e=>{
  if(e.target.closest('button'))return
  const x=e.clientX-card.offsetLeft,y=e.clientY-card.offsetTop
  handle.setPointerCapture(e.pointerId)
  handle.onpointermove=m=>limit(m.clientX-x,m.clientY-y)
  handle.onlostpointercapture=()=>handle.onpointermove=null
 }
 card.onclick=e=>{
  e.stopPropagation()
  const a=e.target.closest('[data-act]')?.dataset.act
  if(a==='foldPage')toggle()
  if(a==='recordPage'||a==='processPage'){
   host.classList.remove('folded')
   if(host.clientWidth<910)toggle()
   if(a==='recordPage')record()
   else analysis()
  }
 }
 const ro=new ResizeObserver(()=>{if(!card.hidden)limit(card.offsetLeft,card.offsetTop)})
 ro.observe(host);ro.observe(card);update()
 return {update,toggle,dispose:()=>ro.disconnect()}
}
