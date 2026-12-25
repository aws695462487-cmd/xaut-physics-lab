import {$,icon,btn,modal,act,ask,db,go,save,esc} from './core.js'
import {modelState} from './physics.js'
import {setBench,drawBench,benchOK} from './bench.js'

const variation={
 1:'望远镜的初始姿态和钢丝的弹性模量',
 7:'信号源的工作起点和换能器的谐振特性',
 9:'桥臂初值与待测电阻，或箱式桥的测量响应',
 17:'示波器的初始挡位、整流信号幅度和滤波响应',
 23:'光路的初始姿态与两个游标的零位',
 28:'氩管的电流响应和峰列的整体位置',
 32:'光电管的表面逸出功与仪器零点',
 36:'热发射响应或磁控管的截止曲线',
 38:'表头响应与电阻箱的初值'
}
export const benchName=n=>benchOK(n)?n+' 号台':'标准台'
export const benchNote=n=>benchOK(n)?'　·　'+benchName(n):''
export const benchHint=id=>variation[id]+'会随台号改变。'
export const nextBench=mode=>(mode===1||mode===2)&&db.config.mixBench?drawBench():0
export const emptyState=(p,n=0)=>({s:setBench(p,modelState(p),n),rows:[],log:[],answer:'',note:'',elapsed:0,issues:{},manual:null,undo:[],seen:[]})
export function enterLab(key,p,n){
 if(!db.drafts[key])db.drafts[key]=emptyState(p,n)
 save(true)
 go('lab/'+key)
}
export function chooseBench(id,initial,action,hasWork=false){
 const d=modal('选择实验台','<div class="stack"><div class="benchIntro">'+icon('Shuffle',26)+'<div><h3>换一台，重新找准工作点</h3><p>'+esc(benchHint(id))+'题目、物理定律与评分要求保持一致。</p></div></div><div class="row between wrap"><b>当前选择</b><span class="benchNow">'+benchName(initial)+'</span></div><div class="benchOptions">'+btn('标准台','std','','BookOpen')+btn('随机台号','draw','','Shuffle')+'</div><label class="benchField">指定台号 <input id="benchCode" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="1000 – 9999" value="'+(benchOK(initial)?initial:'')+'"></label><small id="benchHint" aria-live="polite"></small><div class="row end wrap">'+btn('取消','close','plain')+btn(hasWork?'换台重新练习':'确认选择','choose','primary','Check')+'</div></div>','benchDialog')
 const input=$('#benchCode',d),hint=$('#benchHint',d),ok=$('[data-act="choose"]',d)
 function update(focus=false){
  const n=+input.value
  const empty=input.value===''
  const valid=empty||(/^[0-9]{4}$/.test(input.value)&&benchOK(n))
  $('[data-act="std"]',d).classList.toggle('chosen',empty)
  $('[data-act="draw"]',d).classList.toggle('chosen',!!n&&valid)
  ok.disabled=!valid||(hasWork&&n===(initial||0))
  hint.textContent=!valid?'请输入 1000 到 9999 之间的四位数。':empty?'标准台采用分步示范的条件。':'将使用 '+n+' 号台。相同实验、设备和台号可以复现相同条件。'
  hint.classList.toggle('invalid',!valid)
  input.setAttribute('aria-invalid',String(!valid))
  if(focus)input.select()
 }
 input.oninput=()=>{input.value=input.value.normalize('NFKC').trim();update()}
 input.onkeydown=e=>{if(e.key==='Enter'&&!ok.disabled)ok.click()}
 update()
 act(d,async a=>{
  if(a==='draw'){input.value=String(drawBench(+input.value));update(true)}
  if(a==='std'){input.value='';update()}
  if(a==='choose'&&!ok.disabled){
   const n=+input.value
   if(hasWork&&!await ask('换到'+benchName(n)+'？','当前独立操作的接线、调节与未提交数据将重新开始。保存过的复盘不会改变。','确认换台'))return
   if(!d.open)return
   d.close()
   action(n)
  }
 })
}
