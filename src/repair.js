import {$,$$,btn,icon,ib,esc,tag,pad,options,clock,save,db,modal,act,ask,toast,go,shuffled,meter,date} from './core.js'
import {cases} from './faults.js'
import {labs,course} from './course.js'
import makers from './makers.js'
export function repairHub(el){
 const status=n=>db.faultStats?.[n]||{}
 const done=cases.filter(c=>status(c.n).solved).length
 const confident=cases.filter(c=>status(c.n).solo).length
 el.innerHTML='<div class="heading"><div><div class="over">实操强化</div><h1>故障排查</h1><p>从异常现象出发，在三维台面验证你的判断。各场景可单独重试。</p></div><div class="row">'+btn('回实验室','labs','','ArrowLeft')+btn('随机排查','random','primary','Shuffle')+'</div></div>'+
 '<div class="panel repairSummary"><div><h2>已修复 '+done+' / '+cases.length+'</h2><small>其中 '+confident+' 项未用提示</small>'+meter(done,cases.length)+'</div><p>检查仪表、试调一项设置、观察响应，再检验修复。若要改线，先关掉相应的模拟电源。暂时卡住时可以展开一条排查线索。</p></div>'+
 '<div class="toolbar"><select aria-label="按实验查看故障" id="repairFilter"><option value="0">全部实验</option>'+course.map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('')+'</select><select aria-label="按进度查看故障" id="repairStatus"><option value="any">全部进度</option><option value="new">待修复</option><option value="weak">用过提示或未通过</option><option value="done">已修复</option></select></div><div id="troubles"></div>'
 let list
 function update(){
  const id=+$('#repairFilter',el).value,phase=$('#repairStatus',el).value
  list=cases.filter(c=>{
   const r=status(c.n)
   return (!id||c.id===id)&&(phase==='any'||phase==='new'&&!r.solved||phase==='done'&&r.solved||phase==='weak'&&(r.fail||r.hints)&&!r.solo)
  })
  $('#troubles',el).innerHTML=list.length?'<section class="repairGrid">'+list.map(c=>{
   const r=status(c.n),a=labs[c.id],resume=!!db.faultDrafts?.[c.n]
   return '<button class="panel repairCard" data-act="repair:'+c.n+'"><div class="row between"><span class="over">'+pad(c.n+1)+'　/　'+a.name+'</span>'+tag(resume?'进行中':r.solo?'独立修复':r.solved?'已修复':r.fail?'待重试':'未练',resume||r.fail&&!r.solved?'amber':r.solved?'':'neutral')+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.goal)+'</p><div class="row between"><small>'+esc(makers[c.id]().variants[c.v])+'</small>'+icon('ArrowUpRight')+'</div></button>'
  }).join('')+'</section>':'<p class="panel empty">这个筛选条件下还没有场景。</p>'
 }
 update()
 $('#repairFilter',el).onchange=update;$('#repairStatus',el).onchange=update
 return act(el,a=>{
  if(a==='labs')go('labs')
  if(a==='random'){
   const target=shuffled(list).sort((x,y)=>+!!status(x.n).solo - +!!status(y.n).solo)[0]
   if(target)go('repair/'+target.n);else toast('请先切换筛选条件。')
  }
  if(a.startsWith('repair:'))go('repair/'+a.slice(7))
 })
}

export function troubleshoot(c,p,d,problem,stage,el,state,comments){
 const panel=$('#panel',el)
 db.faultStats??={}
 const stats=db.faultStats[c.n]??={fail:0,hints:0,solved:0}
 d.tests??=0
 const task=[c.id,c.v,c.t].join('/')
 function show(){
  panel.innerHTML='<div class="over">故障 '+pad(c.n+1)+' / '+cases.length+'</div><h2 class="faultTitle">'+esc(c.title)+'</h2><p class="sub">先观察示数，再动手排查。可以直接点仪器或在侧栏调节与接线。改线前先切断相应电源。</p>'+
  '<label class="blockLabel">我的判断与排查过程<textarea id="memo" placeholder="可能的原因、如何验证、如何恢复…">'+esc(d.note)+'</textarea></label>'+
  (d.hint?'<p class="callout">'+icon('Lightbulb')+esc(c.hint)+'</p>':btn('给我一条线索','hint','plain','Lightbulb'))+
  (d.tests?'<div class="callout">'+icon('Info')+'已检验 '+d.tests+' 次。上次未恢复，试试对照输入端和输出端的变化。</div>':'')+
  '<div class="row wrap">'+btn('检验修复','judge','primary','CircleCheck')+btn('重新开始','reset','','RotateCcw')+'</div>'+
  (d.tests&&d.hint?btn('查看原因','reason','plain','Eye'):'')
 }
 function recordHint(){
  if(!d.hint){d.hint=true;stats.hints++}
  save();show()
 }
 function reason(){
  recordHint()
  modal('故障原因','<p>'+esc(c.why)+'</p><div class="row end mtop">'+btn('继续修复','close','primary')+'</div>')
 }
 function judge(){
  const s=state(),o=p.evaluate(s)
  d.tests++
  if(!problem.pass(s,o)){
   stats.fail++;stats.last=Date.now()
   save(true)
   comments()
   toast('尚未恢复到目标状态。记录了这次尝试，仍可继续调节。')
   return
  }
  stats.solved++;stats.last=Date.now()
  if(!d.hint){stats.solo=true;stats.best=Math.min(stats.best||Infinity,Math.max(1,Math.round(d.elapsed)))}
  stats.memo=d.note
  delete db.faultDrafts[c.n];save(true)
  const dlog=modal('修复成功 · '+c.title,'<div class="stack">'+
   '<div class="row wrap">'+tag(d.hint?'借助提示修复':'独立修复')+tag('检验 '+d.tests+' 次','neutral')+tag('操作 '+clock(d.elapsed),'neutral')+'</div>'+
   '<div class="softbox"><b>本次故障与检查方法</b><p>'+esc(c.why)+'</p></div>'+
   (d.note?'<div><b>我的判断</b><p class="pre">'+esc(d.note)+'</p></div>':'')+
   '<div><b>最后几步</b><div class="timeline">'+d.log.slice(-7).map(a=>'<div><time>'+clock(a.t)+'</time><span>'+esc(a.text)+'</span></div>').join('')+'</div></div>'+
   '<div class="row wrap">'+btn('场景列表','list','','ArrowLeft')+btn('完整实验','fullLab','','FlaskConical')+btn('下一处故障','next','primary','ArrowRight')+'</div></div>','repairResult',()=>{if(location.hash==='#repair/'+c.n)go('faults')})
  act(dlog,k=>{
   if(k==='fullLab')go('lab/'+task+'/1')
   if(k==='list')go('faults')
   if(k==='next'){
    const q=cases.slice(c.n+1).concat(cases.slice(0,c.n)).find(q=>!db.faultStats[q.n]?.solo)
    go('repair/'+(q?.n??(c.n+1)%cases.length))
   }
  })
 }
 return {show,recordHint,judge,reason}
}

