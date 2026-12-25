import {num,sw,circuit,ok,uniq} from './elec.js'
import {clamp,net,mean} from './physics.js'
import buildScope from './elecScope.js'
import {jitter} from './bench.js'
const tau=Math.PI*2,divs=[.005,.01,.02,.05,.1,.2,.5,1,2,5],times=[0,.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200],pairs=[[1,1],[1,2],[1,3],[2,3],[2,1],[3,1]]
const fy=50,Z='ZL-2',M='MFG-8216A',H='水平与触发',S='GOS-620'
const waves=new Map()
function waveform(s){
 const key=[s.bench||0,s.dc,s.full,s.f1,s.f2].join(':')
 if(waves.has(key))return waves.get(key)
 const A=9.75+.8*jitter(s,1700),rc1=.031+.006*jitter(s,1701),rc2=.009+.002*jitter(s,1702)
 const decay=Math.exp(-.02/1000/rc1),mix=1-Math.exp(-.02/1000/rc2)
 const n=1000,v=[];let a=0,b=0
 for(let i=0;i<n*15;i++){
  const x=A*Math.sin(tau*i/n)
  const y=s.dc?Math.max(0,(s.full?Math.abs(x):x)-.65):x
  a=s.dc&&s.f1?Math.max(y,a*decay):y
  b=s.dc&&s.f2?b+(a-b)*mix:a
  if(i>=14*n)v.push(b)
 }
 const m=mean(v),min=Math.min(...v),max=Math.max(...v)
 const wave={min,max,m,A,at:t=>v[((Math.floor(t*fy*n)%n)+n)%n]}
 if(waves.size>=64)waves.delete(waves.keys().next().value)
 waves.set(key,wave);return wave
}
export default function make(variant=0,task=0){
 const exam=task<=1||task>=6,voltage=task===2,cycles=task===3,rect=task===4,lis=task===5
 const inOrder=a=>{const first=a.findIndex(r=>r.v[0]===1);return first>=0&&a.slice(first+1).some(r=>r.v[0]===2)}
 const controls={power:sw('示波器电源',S),light:num('INTEN 亮度',S,100,55,1,'%'),focus:num('FOCUS 聚焦',S,100,52,1,'%'),mode:sw('垂直 MODE',S,['CH1','CH2','DUAL','ADD'],1),
 timebase:sw('TIME/DIV',H,times.map(x=>x?x+' ms':'X–Y'),8),sweep:num('SWP VAR · 1 为 CAL',H,2.5,1,.01,'倍',1),xp:num('X POSITION',H,7,.6,.05,'格',-7),mag:sw('×10 MAG',H),auto:sw('触发 MODE',H,['AUTO','NORM']),trig:sw('SOURCE',H,['CH1','CH2','LINE','EXT']),level:num('LEVEL',H,6,0,.05,'格',-6),slope:sw('SLOPE',H,['上升','下降']),
 z:sw('整流仪电源',Z),dc:sw('交直',Z,['交流','整流']),full:sw('波型',Z,['半波','全波']),f1:sw('一次滤波',Z),f2:sw('二次滤波',Z),
 gen:sw('发生器电源',M),range:sw('RANGE',M,['1','10','100','1k','10k','100k','1M'],2),wave:sw('FUNCTION',M,['正弦','三角','方波']),coarse:num('FREQUENCY',M,3,.54,.01,'',.1),fine:num('FINE',M,.05,.003,.0001,'',-.05),ampl:num('AMPL 峰值',M,10,6,.1,'V'),offset:num('DC OFFSET',M,5,0,.1,'V',-5),att:sw('ATT',M,['0 dB','−20 dB','−40 dB']),invert:sw('CH2 INV','CH2')}
 for(let i of [1,2]){
  const g='CH'+i
  controls['sy'+i]=sw('VOLTS/DIV',g,divs.map(v=>v+' V'),i===2?9:8)
  controls['var'+i]=num('VAR · 100 为 CAL',g,100,100,1,'%',30)
  controls['couple'+i]=sw('耦合',g,['AC','GND','DC'],2)
  controls['yp'+i]=num('Y POSITION',g,6,i===1?0:-.5,.05,'格',-6)
 }
 for(const key of ['range','wave'])controls[key].options.forEach((name,i)=>{
  controls[key+'Pick'+i]={label:controls[key].label+' · '+name,group:M,button:true,hidden:true,value:0}
 })
 function evaluate(s){
  const xy=!s.timebase,w=waveform(s),sy=divs[s.sy2],f=+(10**s.range*(s.coarse+s.fine)).toFixed(5),ms=times[s.timebase]*s.sweep/(s.mag?10:1)
  // A fixed generator phase, away from the 2:3 retracing condition π/4.
  // Keep absolute time in both sources so small detunings still rotate the trace.
  const fn=t=>{const v=Math.sin(tau*f*t+Math.PI/3);return [v,2*Math.asin(v)/Math.PI,Math.sign(v)][s.wave]}
  // Two source superposition. BNC shields share ground, ZL clips float.
  const response=(a,b)=>circuit(s,[['plus','minus',8,a],['out','ground',50,b],['ch1','ground',1e6],['ch2','ground',1e6],['ext','ground',1e6]])
  const l=response(+s.z,0),r=response(0,+s.gen)
  const channel=i=>{
   const key=i===3?'ext':'ch'+i,ac=i===3?2:s['couple'+i],gain=i===3?1:(i===2&&s.invert?-1:1)*s['var'+i]/100/divs[s['sy'+i]]
   const clean=v=>Math.abs(v)<.00001?0:v,u=clean(l.V(key,'ground')),v=clean(r.V(key,'ground'))/10**s.att
   return t=>ac===1?0:gain*(u*(w.at(t)-(ac?0:w.m))+v*(s.ampl*fn(t)+(ac?s.offset:0)))
  }
  const x=channel(1),y=channel(2),ext=channel(3),ref=[x,y,t=>3*Math.sin(tau*fy*t),ext][s.trig]
  const fallback=s.trig===0&&!s.auto&&Math.abs(l.V('ch1','ground'))+Math.abs(r.V('ch1','ground'))<.01
  const trigger=fallback?y:ref,source=fallback?'ch2':['ch1','ch2',null,'ext'][s.trig]
  const fromMfg=!!(source&&s.gen&&Math.abs(r.V(source,'ground'))>.001&&s.ampl)
  const verticalHz=s.dc&&s.full?2*fy:fy
  const triggerHz=fromMfg?f:source?verticalHz:fy
  const zconn=net(s,'plus','ch2')&&net(s,'minus','ground')&&!net(s,'plus','ground')
  const mconn=net(s,'out','ch1')&&!net(s,'out','ground')&&!net(s,'ch1','ch2')
  let start=null,prev=trigger(0)
  for(let j=1;j<=1001&&!xy;j++){
   const t=j/(1000*triggerHz),v=trigger(t)
   if(s.slope?prev>s.level&&v<=s.level:prev<=s.level&&v>s.level){start=t;break}
   prev=v
  }
  // A trigger edge starts the sweep. Repeatable Y phase additionally requires
  // an integer number of signal cycles between consecutive trigger edges.
  const triggered=start!==null
  const drifts=key=>{
   const generator=s.gen&&s.ampl&&Math.abs(r.V(key,'ground'))>.001
   const hz=generator?f:verticalHz
   return (generator||s.z&&Math.abs(l.V(key,'ground'))>.001)&&Math.abs(hz/triggerHz-Math.round(hz/triggerHz))>1e-7
  }
  const stable=triggered&&!(s.mode!==1&&s.couple1!==1&&drifts('ch1')||s.mode!==0&&s.couple2!==1&&drifts('ch2'))
  const phaseAt=t=>xy?t:!triggered?t*.11:stable?start:start+Math.floor(t*triggerHz)/triggerHz
  const issues=[],ratio=pairs.slice(0,task>=6?6:4).findIndex(([a,b])=>Math.abs(f*a/b-fy)<.055),n=ms*fy/100
  const isLis=lis||exam&&xy,dc=s.dc&&s.full&&s.f1&&s.f2,code=!s.dc?0:!s.full?1:!s.f1?2:!s.f2?3:4
  const visible=s.power&&s.light>=15&&Math.abs(s.focus-50)<=28
  if(!visible)issues.push('开示波器，调亮度与聚焦，使光迹清晰。')
  if(!s.zeroed)issues.push('先断开两信号源电源，置 X–Y，调水平和 CH2 位置使光点居中。')
  if(s.z&&net(s,'plus','minus'))issues.push('整流输出短接，断开短路线。')
  if(!s.z||!zconn)issues.push('ZL 红夹接 CH2、黑夹接公共地，检查电源。')
  if(s.couple2===1||s.var2!==100||s.invert)issues.push('检查 CH2 耦合、VAR 校准和反相。')
  if(s.mode!==1&&!xy)issues.push('垂直显示选择 CH2。')
  if(Math.abs(s.yp2)>.1||Math.abs(s.xp)>.1)issues.push('检查光点零位，偏移会影响读数。')
  if(!xy&&!stable)issues.push(triggered?'已触发，但相邻扫描的信号相位不同，波形仍会移动。改用 CH2 或 LINE 同步。':
   s.trig===3&&!s.wires.flat().includes('ext')?'EXT 未接触发信号。改选 CH2 或 LINE，或接入同步信号。':'触发未锁定。选 CH2 或 LINE，调 LEVEL 至波形能穿越的电平。')
  if((voltage||lis)&&!xy||!exam&&!voltage&&!lis&&xy)issues.push('核对 TIME/DIV，测位移与合成用 X–Y，扫描用时间挡。')
  if(Math.max(Math.abs(w.min),Math.abs(w.max))/sy>4||w.A/sy<1)issues.push('调 CH2 每格电压，让信号完整落入屏幕。')
  if(s.z&&(net(s,'out','ch2')||net(s,'out','plus')||net(s,'out','minus'))||net(s,'out','ground')||net(s,'plus','ground')&&net(s,'minus','ground'))issues.push('检查两信号源是否互接或短路。')
  if(isLis){
   if(!s.gen||!mconn||s.wave!==0||s.couple1===1||s.dc)issues.push('ZL 置交流，MFG 正弦输出接 CH1，检查通道耦合。')
   if(s.ampl/10**s.att/divs[s.sy1]*s.var1/100<1||s.ampl/10**s.att/divs[s.sy1]*s.var1/100>4.9||s.var1!==100||s.offset!==0)issues.push('校准 CH1，撤去偏置，检查衰减，调整图宽。')
   if(ratio<0||exam&&ratio!==(task>=6?task-2:task+1))issues.push('调 RANGE、频率和 FINE，观察目标交点比与图形漂移。')
  }else{
   if(voltage&&Math.abs(l.V('ch1','ground'))>.01)issues.push('检查 X 通道串入的整流信号。')
   if(s.gen&&Math.abs(r.V('ch1','ground'))>.01)issues.push('关闭发生器，排除 X 输入与异步触发。')
   if(s.couple2!==2&&(s.dc||rect||exam))issues.push('保留整流直流分量应选 DC。')
   if(voltage&&s.dc&&!dc)issues.push('直流点应使用全波二级滤波。')
   if(cycles&&(s.dc||Math.abs(n-Math.round(n))>.02||n<.98||n>3.02))issues.push('恢复交流，调时基和扫描微调，使屏宽恰为一、二或三个周期。')
   if(rect||exam){
    if(!s.dc||!s.full&&(s.f1||s.f2)||s.f2&&!s.f1||exam&&code!==task%2+1)issues.push('核对整流、半全波与两级滤波的组合。')
    if(n<.95||n>4.05)issues.push('调整扫描时基，屏宽容纳约 1～4 个输入周期。')
   }
  }
  // Measure the displayed trace. In particular, GND, open inputs, miswiring, off-centre and
  // clipped traces must never yield the nominal amplitude of the unused source.
  const trace=s.power&&s.light>0&&(xy||triggered||!s.auto)
  let lo=Infinity,hi=-Infinity,sum=0,left=Infinity,right=-Infinity,count=0,clipped=false
  if(trace){
   const duration=xy?.06:ms*.01,phase=phaseAt(s.time),steps=xy?1000:2400
   for(let i=0;i<steps;i++){
    const t=phase+duration*i/steps
    const h=s.xp+(xy?x(t):10*i/steps-5)
    if(Math.abs(h)>5){if(xy)clipped=true;continue}
    const z=xy||s.mode===1||s.mode===2?y(t)+s.yp2:s.mode===0?x(t)+s.yp1:x(t)+y(t)+s.yp1+s.yp2
    if(Math.abs(z)>4){clipped=true;continue}
    left=Math.min(left,h);right=Math.max(right,h)
    lo=Math.min(lo,z);hi=Math.max(hi,z);sum+=z;count++
   }
   if(!count)issues.push('光迹已移出屏幕。先将位置调回中心，再检查直流偏置和量程。')
   else if(clipped)issues.push('光迹有一部分超出屏幕。增大每格电压或减小幅度，保留全部峰谷再读数。')
  }
  const measurable=count>0&&!clipped
  const pp=measurable&&!isLis?+(hi-lo).toFixed(2):null
  const height=measurable?(s.dc?+(sum/count).toFixed(2):pp):null
  const ratioVisible=measurable&&visible&&right-left>=1.99&&hi-lo>=1.99&&xy&&mconn&&zconn&&s.gen&&s.z&&s.couple1!==1&&s.couple2!==1&&s.ampl&&s.wave===0&&!s.dc
  const [nx,ny]=ratioVisible&&pairs[ratio]||[null,null],freq=s.gen?+f.toFixed(1):null
  const cyclesSeen=pp&&ms>0&&stable?Math.abs(n-Math.round(n))<=.02?Math.round(n):+(n*(s.dc&&s.full?2:1)).toFixed(3):null
  const values=voltage?[+!!s.dc,sy,height]:cycles?[cyclesSeen,times[s.timebase],s.sweep,s.mag?10:1]:rect?[code,sy,pp]:lis?[nx,ny,freq]:isLis?[2,nx,ny,freq]:[1,code,sy,pp]
  return {x,y,xy,start,stable,triggered,phaseAt,ms,f,sy,w,code,ratio,zconn,mconn,visible,issues,values,valid:!issues.length&&values.every(Number.isFinite),
   readings:[['MFG',s.gen?f.toFixed(1)+' Hz':'—'],['时基',xy?'X–Y':times[s.timebase]+' ms/div'],['CH2',sy+' V/div'],['扫描',!s.power?'断电':xy?'外偏转':stable?'同步':triggered?'异步漂移':s.auto?'等待触发':'自由扫描']]}
 }
 return {
 variants:['GOS-620 · 特写布置','GOS-620 · 课堂布置'],tasks:['回忆 A · 半波与 1∶2','回忆 B · 全波与 1∶3','光点法 · 直流与交流','时基 · 一至三周期','整流与逐级滤波','李萨如 · 四组频率比','原卷 A · 半波与 2∶1','回忆 B · 全波与 3∶1'],
 goal:'先在无信号 X–Y 模式调零。'+(exam?'调出稳定的'+(task%2?'全':'半')+'波整流并记录，再合成 fᵧ∶fₓ = '+(task>=6?(task-4)+'∶1':'1∶'+(task+2))+' 图，求 Y 频率。第一行记 1、波型码（半 1 全 2）、V/格、峰峰格数，第二行记 2、最简 Nₓ、最简 Nᵧ、fₓ。':voltage?'用光点法测全波二级滤波后直流位移及交流线长，交流记 0、直流记 1，求交流有效值。':cycles?'让屏宽依次容纳一、二、三个完整交流周期，记录标称时基和微调倍率，放大关闭记 1、开启记 10，求平均频率。':rect?'比较半波、全波、全波一级及二级滤波（依次编码 1～4），求纹波峰峰值降低的百分比（全波无滤波至二级）。':'分别合成 1∶1、1∶2、1∶3、2∶3 四幅图，记最简比，测 Y 频率。'),
 theory:'X–Y 时 CH1 控制 X，CH2 控制 Y。U直 = SᵧY，正弦有效值 = SᵧL/(2√2)，L 为峰峰总长度。扫描屏宽为 10 大格，时间 = 10 × TIME/DIV × SWP VAR ÷ MAG。波型码 1 半波、2 全波、3 一级、4 二级。李萨如取水平线、竖直线与轨迹交点数之最简比 Nₓ∶Nᵧ，避开切点和交叉点，fᵧ = fₓ Nₓ/Nᵧ。调零须先关两台信号源。',
 limitations:'采用周期采样、二极管压降和 RC 近似，AC 耦合扣除均值。AUTO 在 CH1 无源时以 CH2 辅助同步。光迹余辉及高频混叠为演示效果。BNC 外壳共地，ZL 红黑夹分接。模拟 50 Hz，不模拟市电漂移。两版为同型号。',
 controls,ports:{plus:'ZL 红',minus:'ZL 黑',ch1:'CH1 / X',ch2:'CH2 / Y',ground:'公共地',ext:'EXT',out:'MFG OUTPUT'},initial:{zeroed:false},
 onBench(s){
  s.power=s.gen=s.z=0
  s.xp=(12+Math.round(10*jitter(s,1703)))/20
  s.yp2=-(12+Math.round(10*jitter(s,1704)))/20
  s.timebase=8+Math.round(2*jitter(s,1705))
  s.focus=50+Math.round(16*jitter(s,1706))
  s.coarse=(86+Math.round(40*jitter(s,1707)))/100
  s.sy2=jitter(s,1708)<0?8:9
  s.trig=1+Math.round(jitter(s,1709))
 },
 change(s,key=''){
  if(key.includes('Pick')){const [id,n]=key.split('Pick');s[id]=Number(n)}
  if(s.power&&!s.gen&&!s.z&&!s.timebase&&Math.abs(s.xp)<.06&&Math.abs(s.yp2)<.06&&s.light>=15&&Math.abs(s.focus-50)<=28)s.zeroed=true},
 columns:voltage?['交流0 直流1','V/格','线长或位移 / 格']:cycles?['周期数','ms/格','微调倍率','放大倍数']:rect?['波型码','V/格','峰峰 / 格']:lis?['最简 Nₓ','最简 Nᵧ','fₓ / Hz']:['阶段','波型或 Nₓ','V/格或 Nᵧ','峰峰格或 Hz'],
 tolerance:voltage?[0,.001,.08]:cycles?[0,.001,.005,0]:rect?[0,.001,.04]:lis?[0,0,.051]:[0,0,0,.06],evaluate,
 check(s,o,rows){
  const a=ok(rows),key=r=>lis?r.v[0]/r.v[1]:r.v[0],n=uniq(a,key).length
  const steps=[['无信号调零','仅打开示波器，选 X–Y，调水平和 CH2 POSITION 将亮点移到中心。',s.zeroed,'timebase'],['接入 Y 信号','ZL 红接 CH2，黑接公共地。CH2 置 DC、5 V/div，VAR 回 CAL，开 ZL。',!!(o.zconn&&s.z||n),'ch2']]
  if(exam||rect)steps.push(['整流观察','离开 X–Y，选 CH2，2 或 5 ms/div，触发 LINE，ZL 切整流。'+(exam?'按题设选择半全波，关滤波。':'先半波，再全波，逐级打开滤波，各记一次。'),exam?a.some(r=>r.v[0]===1):n===4,'dc'])
  if(exam||lis)steps.push(['合成图形','恢复交流与 X–Y。输出接 CH1，开 MFG，正弦，RANGE 100，粗调系数 × 100 Hz，FINE 回 0 后微调。按题设逐组记录最简比。',exam?inOrder(a):n===4,'out'])
  if(voltage)steps.push(['光点读数','保持 X–Y，ZL 四杆全上测点高，首杆下测竖线全长，各记录一次。',n===2,'dc'])
  if(cycles)steps.push(['同步与扫描','ZL 交流，选 CH2，触发 LINE，调 TIME/DIV 与 SWP VAR。10 格内分别显示 1、2、3 周期并记录。',n===3,'timebase'])
  return steps
 },
 analyze(rows){
  const a=uniq(ok(rows).map(r=>r.v),v=>lis?v[0]/v[1]:v[0]),get=n=>a.find(v=>v[0]===n)
  let result=null,text='补齐题设的各组记录。',label='Y 频率 / Hz',tol=.15
  if(voltage){label='交流有效值 / V';tol=.08
   if(get(0)&&get(1)){result=get(0)[1]*get(0)[2]/Math.sqrt(8);text='直流约 '+(get(1)[1]*get(1)[2]).toFixed(2)+' V。交流线长乘每格电压再除 2√2，得 '+result.toFixed(2)+' V。'}}
  else if(rect){label='峰峰值降幅 / %';tol=.3
   if(a.length===4){result=100*(1-get(4)[1]*get(4)[2]/(get(2)[1]*get(2)[2]));text='峰峰值按波型码依次为 '+a.sort((a,b)=>a[0]-b[0]).map(v=>(v[1]*v[2]).toFixed(2)).join('、')+' V，全波至二级降幅 '+result.toFixed(1)+'%。'}}
  else {
   const f=cycles?a.map(([n,b,v,m])=>100*n*m/(b*v)):a.filter(v=>!exam||v[0]===2).map(v=>{const [x,y,f]=v.slice(-3);return f*x/y})
   if(a.length===(cycles?3:exam?2:4)&&(!exam||inOrder(ok(rows)))){result=mean(f);text='根据'+(cycles?'屏宽时间和周期数':'交点比与 X 频率')+'求得 '+f.map(n=>n.toFixed(2)).join('、')+' Hz，平均 '+result.toFixed(2)+' Hz。'}
  }
  return {result,text,label,tol}
 },
 views:[['实验全景',[8,330,1015],[8,130,-30]],['GOS-620',[-147,152,431],[-147,115,-11]],['荧光屏',[-241,130,196],[-241,125,-11]],['触发与垂直',[-65,121,292],[-65,115,-11]],['MFG 与 ZL',[204,172,485],[204,135,-30]]],
 // Dress the upper unit's lead around the lower face, in either wiring direction.
 route(a,b,p,q,u,v){
  const upper=id=>variant?(id==='plus'||id==='minus'):id==='out'
  if(upper(a)===upper(b)||!['ch1','ch2','ground','ext'].includes(upper(a)?b:a))return
  const rev=upper(b),id=rev?b:a,[start,exit,enter,end]=rev?[v,u,q,p]:[p,q,u,v]
  const pt=(x,y,z)=>p.clone().set(x,y,z)
  const d=id==='minus'?17:0
  const bends=variant
   ?[pt(exit.x+25,128+d*.6,45),pt(337+d,121+d*.4,58),pt(354+d,89,61),pt(354+d,40,68),pt(321+d,14,84),pt(170,6+d*.3,115+d)]
   :[pt(217,151,32),pt(128,147,33),pt(67,136,36),pt(50,103,47),pt(47,45,70),pt(22,12,92),pt(-41,5,102)]
  const path=[start,exit,...bends,pt(enter.x+10,Math.max(8,enter.y-22),enter.z+29),enter,end]
  return rev?path.reverse():path
 },
 build:k=>buildScope(k,variant,controls)
 }
}



