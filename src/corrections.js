import {$,$$,db,save,modal,act,btn,tag,ib,esc,go,date,toast,ask,download,icon} from './core.js'
import {diagnose} from './numericCoach.js'
import {types,titles,judge,numericValue,precisionHint,sources,index} from './bank.js'
import {rubrics} from './rubrics.js'
import {inkBar,inkImage,mountInk} from './ink.js'
import {diagram} from './diagrams.js'
import {mediaAction} from './library.js'
import {photoLabels} from './course.js'
const value=(x,a)=>x.options?x.options[a]||'未作答':String(a??'').trim()||'未写文字'
const label=x=>value(x,x.display??x.a)+(x.unit?' '+x.unit:'')
const inBook=()=>Object.keys({...db.corrections,...db.correctionDrafts}).filter(id=>index[id])
const entry=id=>db.correctionDrafts?.[id]||db.corrections?.[id]
const answered=d=>String(d.revised??'').trim()!==''||d.drawing?.some(a=>a[0]!=='rubber')
const matches=(x,d)=>x.self?answered(d)&&(rubrics[x.id]||[]).every((_,i)=>d.points[i]):judge(x,d.revised)
function figure(x,exporting=false){
 const code=x.fig
 if(!code)return ''
 if(/^p\d/.test(code)){
  const n=+code.substring(1)
  return exporting?'<p>参照实拍 '+n+' · '+esc(photoLabels[n])+'</p>':'<img class="corrPhoto" src="media/photos/'+n+'.jpg" alt="实拍图 '+n+'">'
 }
 return '<div class="corrFig">'+diagram(code.replace('!',''),code[0]==='!')+'</div>'
}
function fresh(x,s){
 const id=x.id
 const ans=s.ans[id]??'',ink=structuredClone(s.ink[id]||[])
 return {at:Date.now(),from:s.start,id,why:s.why?.[id]||'',ans,ink,drawing:structuredClone(ink),revised:ans,points:[],memo:''}
}
export function correctionButton(id){
 return btn(db.correctionDrafts?.[id]?'继续订正':db.corrections?.[id]?'回看订正':'在副本上订正','revise','soft','FilePenLine')
}
export function editCorrection(x,s,after){
 const id=x.id
 db.corrections??={};db.correctionDrafts??={}
 const saved=db.corrections[id],existing=entry(id)
 if(!existing&&!s)return
 let draft=existing?structuredClone(existing):fresh(x,s),drawing=x.type==='D'||!!draft.drawing.length,changed=false
 const pop=modal('订正副本　/　'+esc(titles[x.lab]),'','correctionDialog',()=>{if(changed)after?.()})
 const body=$('.modalbody',pop),points=rubrics[id]||[]
 function update(){
  const box=$('.corrStatus',pop)
  if(!box)return
  const ok=matches(x,draft)
  box.innerHTML=tag(x.self?'核对 '+draft.points.filter(Boolean).length+' / '+points.length:ok?'与参考答案一致':'还需核对',ok?'':'amber')+('<small>'+(db.correctionDrafts[id]?'草稿已保留':db.corrections[id]?'已保存':'不改变原答和成绩')+'</small>')
 }
 function keep(){
  draft.at=Date.now()
  db.correctionDrafts[id]=draft
  changed=true
  update();save()
 }
 function render(){
  const note=x.type==='N'?precisionHint(x,draft.ans)||diagnose(x,numericValue(x,draft.ans)):null
  const alt=s&&draft.from!==s.start,src=sources(x)
  body.innerHTML='<div class="corrPrompt">'+tag(types[x.type]+'题')+tag(x.topic,'neutral')+(draft.why?tag(draft.why,'amber'):'')+'<h3>'+esc(x.q)+'</h3></div>'+
   (alt?'<div class="corrAlt"><div><b>已打开这道题的上次订正</b><p>本轮的原答会继续留在答题卡中。</p></div>'+btn('改用本轮原答','replace','','RotateCcw')+'</div>':'')+
   '<div class="corrGrid"><div class="corrBefore"><h3>原答 <small>'+date(draft.from)+'</small></h3><p class="origText">'+esc(value(x,draft.ans))+'</p>'+inkImage(draft.ink)+
   '<div class="corrRef"><b>参考答案</b><p>'+esc(label(x))+'</p>'+figure(x)+'<p>'+esc(x.reason)+'</p>'+(note?'<aside class="numberHint"><b>'+esc(note.title)+'</b><p>'+esc(note.text)+'</p></aside>':'')+btn(src[0],src[1],'plain',src[1].startsWith('video')?'Play':'FileText')+'</div></div>'+
   '<div class="corrAfter"><div class="row wrap between"><h3>我的订正</h3>'+btn('还原原答','orig','plain','RotateCcw')+'</div>'+
    (x.options?'<div class="corrChoices">'+x.options.map((o,i)=>'<button data-act="choose:'+i+'" class="'+(draft.revised===i?'selected':'')+'">'+icon(draft.revised===i?'CircleCheck':'CircleDot',16)+'<span>'+esc(o)+'</span></button>').join('')+'</div>':
     (drawing?'<div id="corrPad">'+inkBar()+'<small>按住 Shift 画正圆或固定角度的直线。坐标轴从原点拖到右上方。</small></div>':'')+
     (x.self?'<textarea id="revision" aria-label="订正答案" rows="'+(drawing?3:6)+'" placeholder="在此改写或补充步骤…">'+esc(draft.revised)+'</textarea>':
     '<div class="response"><input id="revision" type="text" autocomplete="off" aria-label="订正答案" value="'+esc(draft.revised)+'"><span>'+esc(x.unit)+'</span></div>')+
     (x.self&&!drawing?btn('添加手绘','draw','plain','PenTool'):''))+
   (points.length?'<div class="rubrics"><b>订正后逐项核对</b>'+points.map((point,i)=>'<label><input type="checkbox" data-point="'+i+'" '+(draft.points[i]?'checked':'')+'><span>'+esc(point)+'</span></label>').join('')+'</div>':'')+
   '<label class="blockLabel">记住这次错因<textarea id="revisionNote" rows="2" maxlength="2500" placeholder="哪一步容易错？下次怎样快速检查？">'+esc(draft.memo)+'</textarea></label></div></div>'+
   '<div class="corrFoot"><div class="corrStatus"></div><div class="row wrap">'+btn(saved?'撤回改动':'丢弃草稿','discard','plain')+btn('保存订正','commit','primary','Save')+'</div></div>'
  if(drawing)mountInk($('#corrPad',pop),draft.drawing,keep,false)
  update()
 }
 body.oninput=e=>{
  const t=e.target
  if(t.id==='revision')draft.revised=t.value
  else if(t.id==='revisionNote')draft.memo=t.value
  else if(t.dataset.point!=null){
   if(draft.points.length<points.length)draft.points=points.map((_,i)=>!!draft.points[i])
   draft.points[+t.dataset.point]=t.checked
  }else return
  keep()
 }
 act(pop,async a=>{
  const [kind,v]=a.split(':')
  if(kind==='orig'||kind==='replace'){
   if(!await ask('重新从原答订正？','将重置订正区的文字和手绘内容，原答、考试成绩和已保存稿不会改变。','重新开始')||!pop.open)return
   if(kind==='replace')draft=fresh(x,s)
   else {draft.revised=draft.ans;draft.drawing=structuredClone(draft.ink);draft.points=[]}
   drawing=x.type==='D'||!!draft.drawing.length;keep();render()
  }
  if(kind==='draw'){drawing=true;render()}
  if(kind==='choose'){
   draft.revised=+v;keep()
   for(const [i,b] of $$('.corrChoices button',pop).entries()){
    b.classList.toggle('selected',i===+v)
    $('svg',b).outerHTML=icon(i===+v?'CircleCheck':'CircleDot',16)
   }
  }
  if(kind==='discard'){
   if(db.correctionDrafts[id]&&!await ask('撤回未保存的订正？',saved?'恢复为上一次保存的版本。':'将丢弃这次订正草稿。原答仍在。','撤回'))return
   delete db.correctionDrafts[id];changed=true;save(true);pop.close()
  }
  if(kind==='commit'){
   if(!answered(draft)){toast('请先写下订正答案或画图。');return}
   draft.at=Date.now();db.corrections[id]=structuredClone(draft)
   delete db.correctionDrafts[id];changed=true;save(true);pop.close()
   toast('已保存到订正本。再次答对原题才能更新掌握记录。')
  }
  if(kind==='video'||kind==='report')mediaAction(a)
 })
 render()
}
function portable(ids){
 const blocks=ids.map(id=>{
  const x=index[id],d=entry(id)
  return '<article><small>'+esc(titles[x.lab])+'　/　'+esc(x.topic)+'　·　'+esc(date(d.at))+'　'+(db.correctionDrafts?.[id]?'草稿':matches(x,d)?'已核对':'待复核')+'</small><h2>'+esc(x.q)+'</h2>'+
   '<div class="pair"><section><b>原答</b><p>'+esc(value(x,d.ans))+'</p>'+inkImage(d.ink)+'</section><section><b>订正</b><p>'+esc(value(x,d.revised))+'</p>'+inkImage(d.drawing)+'</section></div>'+
   '<p><b>参考答案　</b>'+esc(label(x))+'</p>'+figure(x,true)+'<p>'+esc(x.reason)+'</p>'+
   (d.memo?'<aside>'+esc(d.memo)+'</aside>':'')+'</article>'
 }).join('')
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>知衡 · 订正本</title><style>body{max-width:900px;margin:30px auto;padding:0 18px;color:#193732;font:16px/1.7 "Microsoft YaHei",sans-serif}h1,h2{line-height:1.45}h2{font-size:19px}b,small{color:#116b57}article{border-top:2px solid #176b5a;padding:22px 0;break-inside:avoid}aside,p{white-space:pre-line;overflow-wrap:anywhere}section,aside{padding:14px;background:#f1f6f4}section:first-child{background:#f5f4ef}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.inkImage{width:100%;background:white}.corrFig{max-width:410px;margin:12px auto}@media(max-width:620px){.pair{display:block}}@media print{body{font-size:11pt;margin:0}.pair{display:grid}}</style><h1>知衡 · 大学物理实验订正本</h1><p>'+ids.length+' 题　/　原答和订正分开保留。实拍图题请回到系统按编号查看。</p>'+blocks+'</html>'
 download('知衡订正本-'+new Date().toISOString().slice(0,10)+'.html',html,'text/html;charset=utf-8')
}
export function corrections(el,openPractice){
 let ids=[]
 el.innerHTML='<div class="heading"><div><div class="over">错题与复盘</div><h1>订正本</h1><p>每道题保留一份订正和未保存的草稿。改稿不会改动答题记录。</p></div><div class="row wrap">'+btn('回到复盘','back','','ArrowLeft')+btn('导出当前列表','export','soft','Download')+btn('重练本组','practice','primary','RotateCcw')+'</div></div>'+
 '<section class="toolbar wrap"><label class="search">'+icon('Search')+'<input id="corrQuery" type="search" aria-label="搜索订正" placeholder="搜索题目、错因或订正内容…"></label><select id="corrStatus" aria-label="订正状态"><option value="all">全部状态</option><option value="open">待复核</option><option value="draft">草稿</option><option value="ok">已核对</option></select></section><div id="corrList"></div>'
 function render(){
  const q=$('#corrQuery').value.trim().toLowerCase(),state=$('#corrStatus').value
  const status=id=>db.correctionDrafts?.[id]?'draft':matches(index[id],entry(id))?'ok':'open'
  ids=inBook().filter(id=>{
   const x=index[id],d=entry(id)
   return (state==='all'||status(id)===state)&&[x.q,x.topic,titles[x.lab],x.reason,d.memo,d.why,value(x,d.revised)].join(' ').toLowerCase().includes(q)
  }).sort((a,b)=>entry(b).at-entry(a).at)
  $$('[data-act="practice"],[data-act="export"]',el).forEach(b=>b.disabled=!ids.length)
  $('#corrList').innerHTML=ids.length?'<div class="panel"><div class="row between"><h2>'+ids.length+' 道题</h2><small>最近修改优先</small></div><div class="qList">'+ids.map(id=>{
   const d=entry(id),x=index[id],kind=status(id)
   return '<button data-act="open:'+id+'">'+tag(({draft:'草稿',open:'待复核',ok:'已核对'})[kind],kind==='ok'?'':'amber')+'<span>'+esc(x.q)+'<small>'+titles[x.lab]+'　·　'+esc(x.topic)+'　·　'+date(d.at)+'　'+esc(d.memo.slice(0,72))+'</small></span>'+icon('ChevronRight')+'</button>'
  }).join('')+'</div></div>':'<section class="panel empty"><h2>当前没有订正</h2><p>答题后点「在副本上订正」，可保留原图并重新绘制。</p>'+btn('去笔试训练','quiz','soft','BookOpen')+'</section>'
 }
 $('#corrQuery').oninput=render;$('#corrStatus').onchange=render;render()
 return act(el,a=>{
  const [k,id]=a.split(':')
  if(k==='back')go('review')
  if(k==='quiz')go('quiz')
  if(k==='open')editCorrection(index[id],null,render)
  if(k==='export'&&ids.length)portable(ids)
  if(k==='practice'&&ids.length)openPractice('revision',null,[...ids],'订正后重练')
 })
}


