import {jitter} from './bench.js'
import {rim,pot,ticks,meterLine,latch,rocker,keycap} from './modernFinish.js'
import {gos620} from './elecScope.js'
import {crtGrid,printPanel} from './scopeFinish.js'
import {clamp} from './physics.js'
import {num,sel,btn,good,unique,inspectPairs,lamp,red,blue,dark,green} from './modTools.js'
const g='XD-FHZ · 加压',h='GOS-620 · 示波器'
const keys=['f','bias','ret','u'],names=['灯丝','VG1K','VG2A','VG2K'],ranges=['1 μA','10 μA','100 μA','1 mA']
const pairs=[['F','f'],['H','h'],['K','k'],['G','g'],['T','t'],['A','a'],['out','ch2'],['sync','ext']]
const electrodes=['F₁','F₂','K','G₁','G₂','I']
// Keep numeric values used in saved runs and tours. Physical slots run top to bottom.
const switches={
 channel:{order:[0,1,2,3],names:['CH1','CH2','DUAL','ADD']},
 couple:{order:[0,2,1],names:['AC','DC','GND']},
 source:{order:[0,2,3,1],names:['CH1','EXT','CH2','LINE']}
}
function scopeSwitch(key,label,value=0){
 const {names,order}=switches[key]
 return {...sel(label,h,names,value),order,hint:'从上到下 '+order.map(i=>names[i]).join(' → ')+'。点击拨杆逐档切换。'}
}
const volts=[.05,.1,.2,.5,1,2,5],times=[.1,.2,.5,1,2,5]
const settings=s=>[s.f,s.bias,s.ret,s.range].join('/')+(s.bench?'@'+s.bench:'')
function current(s,u){
 if(!s.power||!s.bias||!s.ret||s.f<2||u<=s.ret)return 0
 const k=Math.exp((s.f-3)*3.6+(s.bias-2)*1.2-(s.ret-6)*1.54)*Math.min(1,s.warm/4)
 // Tube contact potential shifts the train without changing excitation spacing.
 const angle=2*Math.PI*(u-15.5-.7*jitter(s,280)+ (s.bias-2)*.6-(s.ret-6)*.35)/11.8
 return 7.6*(1+.09*jitter(s,281))*k*((u-s.ret)/74)**1.35*(1-clamp(s.ret/7,.06,1)*.48*(1-Math.cos(angle)))
}
const channels=pairs.slice(6)
// Bound the entire measured sweep, including inter-frame peaks. The final
// peak shifts with the grid voltages, so sampling a fixed voltage misses clips.
let lastCurve='',lastPeak=0
function maximum(s){
 if(!s.power||!s.warm||!s.bias||!s.ret||s.f<2)return 0
 const limit=s.mode?s.u:80,id=[s.bench||0,s.f,s.bias,s.ret,limit].join('/')
 if(id!==lastCurve){
  const hot={...s,warm:4}
  lastPeak=0
  for(let i=0;i<=limit*5;i++)lastPeak=Math.max(lastPeak,current(hot,i/5))
  lastCurve=id
 }
 return lastPeak*s.warm/4
}
const electrodePorts=new Set(pairs.slice(0,6).flat())
function wiring(s){
 const {connected,crossed,ok:complete}=inspectPairs(s,s.lb?channels:pairs)
 const bridge=crossed.some(pair=>pair.some(x=>electrodePorts.has(x)))
 const tube=s.lb||(!bridge&&connected.slice(0,6).every(Boolean))
 const heater=s.lb||(!bridge&&connected[0]&&connected[1])
 const isolated=(a,b)=>!crossed.some(row=>row.includes(a)||row.includes(b))
 const wire=connected.at(-2)&&isolated('out','ch2')
 const sync=connected.at(-1)&&isolated('sync','ext')
 return {tube,wire,sync,heater,complete,bridge,connected}
}
function evaluate(s){
 const issues=[],{tube:ok,wire,sync,complete,bridge,connected}=wiring(s)
 const u=s.mode?s.scan:s.u,fs=10**s.range,amp=ok?current(s,u):0,n=Math.min(99.99,100*amp/fs),peak=ok?maximum(s):0
 const signal=s.scope&&s.power&&s.channel&&s.couple!==2&&wire&&ok,locked=sync&&s.source===1&&s.trigger===0
 const w=s.u*.05/times[s.timebase],height=Math.min(1,peak/fs)*3/volts[s.gain]
 const nice=s.channel===1&&signal&&locked&&!s.couple&&s.bright>15&&s.focus>30&&s.pos>=-3.8&&s.pos+height<=3.8&&height>1.7&&w>=5&&w<=10&&peak/fs<.9999&&peak/fs>=.12
 if(!s.power||!s.scope)issues.push('检查主机和示波器的独立电源。')
 if(bridge)issues.push('管座与其他端子混接，板流保护切断。断电检查管座和示波器之间是否有跨接线。')
 else if(!ok)issues.push('管座 '+electrodes.filter((_,i)=>!connected[i]).join('、')+' 断路。断电核对同名端子。')
 if(s.u>80&&!s.mode)issues.push('加速电压超过 80 V，立即减压。')
 if(!wire)issues.push('信号线断开或分接到其他端子。核对信号输出与 CH2。')
 else if(!s.channel||s.couple===2)issues.push('信号接在 CH2。选择 CH2，离开 GND 接地档。')
 else if(s.channel!==1)issues.push('垂直模式选 CH2 单通道，退出 DUAL 或 ADD。')
 if(!sync)issues.push('同步线断开或混接，检查同步输出与 EXT。')
 else if(!locked)issues.push('同步线已接好，核对 AUTO 和 EXT 外触发设置。')
 if(s.f&&s.warm<4)issues.push('灯丝尚未热稳，等待温度稳定。')
 if(!s.lb&&s.mode&&!s.run)issues.push('自动模式待启动，先在 M 档给定加速上限。')
 if(s.mode&&s.u>80)issues.push('扫描上限超过 80 V，保护拒绝启动。')
 if(n>=99.99||s.clip)issues.push('板流溢出，峰顶截平。减灯丝或初加速、增拒斥电压或扩大电流量程。')
 else if(s.run&&s.painted&&peak/fs>=.9999)issues.push('本轮扫描存在板流削顶。降低灯丝或第一栅电压，或扩大电流量程。')
 else if(s.run&&s.scan>35&&peak/fs<.12)issues.push('板流过弱。增灯丝或初加速、降低拒斥电压或缩小电流量程。')
 if(s.run){
  if(s.u<80)issues.push('试扫上限未覆盖 0～80 V，当前只能观察局部。')
  if(s.couple===1)issues.push('切至 AC 耦合后观察交流峰谷。')
  if(s.bright<=15||s.focus<=30)issues.push('亮度或聚焦不足，先使基线清晰。')
  if(w>10||w<5)issues.push(w>10?'横向显示不下整条扫描，提高 TIME/DIV。':'横向波形过密，减小 TIME/DIV。')
  if(s.pos< -3.8||s.pos>3.8)issues.push('基线贴边或出屏，先调 CH2 垂直位移。')
  else if(s.pos+height>3.8)issues.push('波形上沿出屏，降低基线或提高 CH2 每格伏数。检查主机溢出灯以区分削顶。')
  else if(height<=1.7&&peak/fs>=.12)issues.push('峰谷高度不足，减小 CH2 每格伏数。')
 }
 if(s.power&&(s.f<3||s.f>4.5||s.bias<1||s.bias>3||s.ret<5||s.ret>7))issues.push('核对灯丝 3～4.5 V、第一栅 1～3 V、拒斥 5～7 V。')
 if(s.power&&!s.mode){
  if(!s.pass)issues.push('还没有完成合格试扫，待热稳后连续观察一整周期。')
  else if(s.pass!==settings(s))issues.push('灯丝、第一栅、拒斥电压或量程与试扫不一致，恢复原参数或重新试扫。')
  if(s.sel!==3)issues.push('当前窗口没有显示加速电压，切到 VG2K 后再记录。')
 }else if(s.run)issues.push('自动扫描只用于观察，切回手动模式后采点。')
 const value=s.power&&s.sel===3?u:null,reading=n.toFixed(2).padStart(5,'0'),V=(s.sel===3?u:s[keys[s.sel]]).toFixed(1)
 return {n,ok,complete,nice,signal,locked,issues,reading,V,fs,w,u,values:[value,s.power?+(Number(reading)*10*fs).toFixed(2):null],valid:!!(complete&&s.power&&!s.mode&&s.sel===3&&s.pass===settings(s)&&s.warm>=4&&s.f>=3&&s.f<=4.5&&s.bias>=1&&s.bias<=3&&s.ret>=5&&s.ret<=7&&u<=80&&n<99.99&&peak/fs>=.12&&peak/fs<1),
 readings:[['试扫',s.pass===settings(s)?'已完成':s.run?Math.floor(100*(s.observed||0)/4.12)+'%':s.pass?'待复设':'未完成'],['模式',s.mode?s.run?'A · 扫描':'A · 待机':'M · 手动'],[names[s.sel],s.power?V+' V':'—'],['板流',s.power?reading+' × 10⁻'+['⁸','⁷','⁶','⁵'][s.range]+' A':'—'],['换算倍率','× '+[10,100,1000,10000][s.range]+' nA'],['灯丝预热',s.f&&s.power?Math.round(s.warm*25)+'%':'—'],['溢出',n>=99.99?'亮':'灭']]}
}
function calc(rows,t){
 const a=good(rows),ids=[...new Set(a.map(q=>settings(q.s)))]
 const sets=(ids.length?ids:['']).map(id=>{
 const p=unique(a.filter(q=>settings(q.s)===id).map(q=>q.v),0),peaks=[],troughs=[]
 for(let i=1;i<p.length-1;i++){
 // A quantized plateau is one extremum only if the trend reverses across it.
 const [x,y]=p[i], [x1,y1]=p[i-1]
 if(x-x1>.501||y===y1)continue
 while(i+1<p.length&&p[i+1][1]===y&&p[i+1][0]-p[i][0]<=.501)i++
 if(i+1===p.length||p[i+1][0]-p[i][0]>.501)continue
 const y2=p[i+1][1],mid=+(0.5*(x+p[i][0])).toFixed(3)
 if(y>y1&&y>y2)peaks.push(mid)
 if(y<y1&&y<y2)troughs.push(mid)
 }
 // A short exam can require only the two peak readings, without flanking samples.
 if(!t&&peaks.length<2&&p.length>=2){
  const state=a.find(q=>settings(q.s)===id).s
  const candidates=[16,28].map(center=>{
   let best=center
   for(let j=-90;j<=90;j++){
    const u=center+j*.05
    if(current(state,u)>current(state,best))best=u
   }
   return p.filter(([u])=>Math.abs(u-best)<=.85).sort((a,b)=>Math.abs(a[0]-best)-Math.abs(b[0]-best))[0]?.[0]
  })
  if(candidates.every(Number.isFinite))peaks.splice(0,peaks.length,...candidates)
 }
 return {p,peaks,troughs,id}
 }).sort((a,b)=>b.peaks.length-a.peaks.length||b.p.length-a.p.length)
 const {p,peaks,troughs,id}=sets[0],n=t?peaks.length:Math.min(peaks.length,2)
 const ok=n>=2&&peaks[0]>12&&peaks[0]<20&&peaks.slice(1,n).every((v,i)=>v-peaks[i]>9&&v-peaks[i]<14)
 const covered=!t||n>=6&&p.length>=50&&troughs.length>=5&&p[0][0]<=10&&p.at(-1)[0]>=78
 const result=ok&&covered?(peaks[n-1]-peaks[0])/(n-1):null
 return {p,peaks,troughs,id,result,label:'第一激发电位 / V',tol:.2,plot:{points:p,x:'UG2K / V',y:'IA / nA'},
 text:(ids.length>1?'不同参数分组，展示峰数最多的一组。\n':'')+'峰位 / V  '+(peaks.join('、')||'未检出')+'\n谷位 / V  '+(troughs.join('、')||'未检出')+'\n'+(ok&&!covered?'补齐 10～78 V 共至少 50 点，包含六峰五谷。':ok?'('+peaks[n-1]+' − '+peaks[0]+') / '+(n-1)+' = '+result.toFixed(3)+' V，相对 11.8 V 偏差 '+(100*Math.abs(result/11.8-1)).toFixed(2)+'%':'在每个极值两侧各补一点，邻点间隔不超过 0.5 V，从第一峰起勿漏峰。')}
}
export default function make(v=0,t=0){
 if(v)return alternate(t)
 return {variants:['XD-FHZ + GOS-620','LB-FH + GOS-620'],tasks:['前两峰 · 考试练习','氩管全程伏安曲线'],goal:'先用自动扫描观察 0～80 V 完整峰谷，手动重设相同参数。'+(t?'记录至少 50 点，覆盖 10～78 V，含 6 峰及至少 5 谷。':'记录第一、二峰的电压与板流，峰顶附近可直接记录，建议再取左右邻点复核。')+'建议在峰顶附近用 0.5 V 或更小的步长。用同类峰间距求第一激发电位。',
 theory:'电子与氩原子非弹性碰撞损失能量，越不过拒斥区，板流下降。初速度与接触电势使首峰偏移，按 (Uₙ−U₁)/(n−1) 估计激发电位。10 μA 档每字乘 10⁻⁷ A，记录列用 nA。灯丝 3～4.5 V，初加速 1～3 V，拒斥 5～7 V。最高加速电压 80 V。',
 limitations:'参考 411、412 及两段演示。灯丝预热 2 分钟压缩为 4 秒，扫描以模拟时基运行。经验氩管模型按报告 11.8 V 标定，示波器只模拟本实验的信号与同步，AC 基线补偿简化。管座跳线按功能等效，课堂保持预接。',
 onBench(s){s.pos=Math.round(-15+13*jitter(s,282))/10;s.focus=Math.round(70+19*jitter(s,283))},
 route:benchLead,
 wireColor:id=>({f:dark,h:dark,k:blue,g:red,t:blue,a:red})[id.toLowerCase()]||dark,
 ports:Object.fromEntries([...pairs.slice(0,6).flatMap((p,i)=>p.map((key,j)=>[key,(j?'电源 ':'管座 ')+electrodes[i]])),['out','信号输出'],['sync','同步输出'],['ch2','CH2'],['ch1','CH1'],['ext','EXT']]),
 controls:{power:sel('主机电源',g,['关','开']),range:sel('板流量程',g,ranges),sel:sel('显示选择',g,names),f:num('灯丝 UF',g,0,4.5,.1,'V'),bias:num('初加速 VG1K',g,0,4,.1,'V'),ret:num('拒斥 VG2A',g,0,9,.1,'V'),u:num('加速 / 上限 VG2K',g,0,90,.1,'V',0,.5),cursor:sel('电压步进',g,['0.1 V','0.5 V','1 V','10 V'],1),left:btn('◀ 增大步进',g),right:btn('▶ 减小步进',g),up:btn('▲ 加压',g),down:btn('▼ 减压',g),mode:sel('工作模式',g,['M · 手动','A · 自动']),start:btn('启动 / 停止',g),
 scope:sel('示波器电源',h,['关','开']),channel:scopeSwitch('channel','垂直模式'),couple:scopeSwitch('couple','CH2 耦合',1),trigger:sel('触发方式',h,['AUTO','NORM']),source:scopeSwitch('source','触发源'),timebase:sel('TIME / DIV',h,times.map(t=>t+' s'),1),gain:sel('CH2 VOLTS / DIV',h,volts.map(x=>x+' V'),3),pos:num('CH2 Y 位移',h,-7,7,.1,'格',-2.5),bright:num('亮度',h,0,100,1,'%',68),focus:num('聚焦',h,0,100,1,'%',87)},
 initial:{wires:pairs,run:false,scan:0,warm:0,clip:false,pass:'',phase:0,observed:0,painted:false},
 clickControl(s,h){
 const order=switches[h.key]?.order
 if(order)return order[(order.indexOf(s[h.key])+1)%order.length]
 if(!s.lb&&['range','sel'].includes(h.key))return (s[h.key]+1)%this.controls[h.key].options.length},
 feedback(k,s){
  if(k!=='start')return
  if(!s.power)return '主机尚未通电。'
  if(!s.mode)return '手动档直接调压，自动试扫需切至 A 档。'
  if(s.u<=0)return '加速上限仍为零，请先设置 VG2K。'
  if(s.u>80)return '加速上限超过 80 V，启动保护已生效。'
 },
 change(s,key){
 if(key==='left'||key==='right')s.cursor=clamp(s.cursor+(key==='left'?1:-1),0,3)
 if(key==='up'||key==='down'){
 const q=keys[s.sel];s[q]=+clamp(s[q]+(key==='up'?1:-1)*[.1,.5,1,10][s.cursor],0,[4.5,4,9,90][s.sel]).toFixed(1);key=q
 }
 if(keys.includes(key))s.sel=keys.indexOf(key)
 if(key==='mode'&&!s.mode){s.f=s.bias=s.ret=s.u=s.warm=0}
 if(key==='power'||key==='mode'||key==='u'||key==='wires'){s.run=false;s.scan=s.phase=0;s.clip=false}
 if(key==='power'||key==='f'||key==='wires'&&!wiring(s).heater)s.warm=0
 if(s.run&&['f','bias','ret','range'].includes(key)){s.scan=s.phase=0;s.clip=false}
 if(key==='start'&&s.power&&s.mode&&s.u>0&&s.u<=80){s.run=!s.run;s.phase=s.scan=0;s.clip=false;s.sel=3}
 if(!s.phase){s.observed=0;s.painted=false}
 },
 tick(s,dt){
 let changed=false
 const stable=s.warm>=4
 if(s.power&&s.f&&!stable&&wiring(s).heater){s.warm=Math.min(4,s.warm+dt);changed=true}
 if(!s.run)return changed
 const period=s.u*.05+.12
 const end=s.phase+dt
 if(end>=period){s.clip=false;s.painted=true}
 s.phase=end%period
 s.scan=Math.min(s.u,Math.floor(s.phase*100)/5)
 const o=evaluate(s)
 if(o.n>=99.99)s.clip=true
 // A lock obtained just before retrace should not qualify an unobserved curve.
 // Continuous observation can begin anywhere in a periodic scan.
 const usable=stable&&o.nice&&o.complete&&s.u===80&&s.f>=3&&s.f<=4.5&&s.bias>=1&&s.bias<=3&&s.ret>=5&&s.ret<=7&&!s.clip
 s.observed=usable?Math.min(period,(s.observed||0)+dt):0
 if(s.observed>=period-1e-8)s.pass=settings(s)
 return true
 },evaluate,columns:['UG2K / V','IA / nA'],analyze:r=>calc(r,t),
 check(s,o,r){
 const a=calc(r,t)
 return [['预接与供电','不要拆课堂预接线。主机与示波器分别开机。',o.complete&&!!s.power&&!!s.scope,'power'],['示波器同步','信号至 CH2，同步至 EXT，选 CH2、AC、AUTO、EXT。',!!(s.channel===1&&o.signal&&o.locked&&!s.couple),'channel'],['自动试扫','M 下可试 3.0、2.0、6.0 V，10 μA 档，等预热。加速设 80 V 后切 A 按启动。调至 0.5 s/格、1 V/格，观察一整周期并记下参数。',!!s.pass,'mode'],['手动复设','回 M 会清零，重设同组参数与量程并等热稳，选择 VG2K。',o.valid,'u'],['捕捉极值','从 10 V 起每 0.5 V 加压，在峰顶和两侧都记录。10 μA 档显示值乘 100 即为 nA。',a.id===s.pass&&a.peaks.length>=(t?6:2),'up'],['检查采点覆盖','保持参数和量程一致，补足极值与两侧邻点。',!!a.result&&a.id===s.pass&&(!t||a.p.length>=50&&a.troughs.length>=5&&a.p[0][0]<=10&&a.p.at(-1)[0]>=78),'u']]},
 views:[['双机全貌',[14,345,1170],[0,80,25]],['主机',[-195,116,677],[-195,78,155]],['示波器',[245,121,605],[245,94,160]],['CRT',[152,108,411],[152,106,160]]],build}
 if(s.channel===2){c.beginPath();c.moveTo(0,H/2);c.lineTo(W,H/2);c.stroke()}
}
function trace(c,W,H,s,o,t){
 if(s.lb)s={...s,bias:s.bias+1}
 crtGrid(c,W,H,s.scope)
 if(!s.scope||s.trigger&&!o.locked)return
 c.globalAlpha=Math.min(1,s.bright*.015);c.shadowColor='#6fff80';c.shadowBlur=10;c.strokeStyle='#99ff84';c.lineWidth=3+(100-s.focus)/8;c.beginPath()
 for(let x=0;x<W;x++){
 const tau=s.u*.05+.12,a=(x/W*times[s.timebase]*10+(o.locked?0:t*.5))%tau
 if(s.run&&!s.painted&&o.locked&&x/W*times[s.timebase]*10>s.phase)break
 const u=s.run?Math.min(s.u,20*a):s.u
 const v=o.signal&&(s.run||s.couple===1)&&(!s.run||a<=s.u*.05)?3*Math.min(1,current(s,u)/o.fs):0
 c.lineTo(x,H*(.5-(s.pos+v/volts[s.gain])/8))
 }
 c.stroke()
}
function benchLead(id1,id2,a,b,c,d){
 const i=pairs.findIndex(([m,n])=>m===id1&&n===id2||m===id2&&n===id1)
 if(i<0)return
 const rev=id1!==pairs[i][0],[p,q,u,v]=rev?[d,c,b,a]:[a,b,c,d],pt=(x,y,z)=>a.clone().set(x,y,z)
 let route
 if(i===7)route=[p,q,pt(-128,12,297),pt(115,5,342),pt(355,6,318),pt(432,28,278),pt(440,80,242),u,v]
 else if(i===6)route=[p,q,pt(-162,11,278),pt(60,5,304),pt(313,6,292),pt(384,13,239),u,v]
 else {
  const z=342-i*19
  route=[p,q,pt(q.x-6,Math.max(10,q.y*.43),z-26),pt((q.x+u.x)/2,6,z+14),pt(u.x+6,Math.max(10,u.y*.48),z-13),u,v]
 }
 return rev?route.reverse():route
}
function build(k,lb=false){
 const ls=[]
 if(lb)lbPanel(k,ls)
 else{
 const p=k.case(k.root,-195,83,0,444,150,310,'','#d5d2c4','#e2dfcc')
 k.box(p,-170,0,.23,97,145,.48,'#cac6b7')
 for(const side of [-1,1]){
  k.box(p,side*216,0,.45,8,144,1,'#9d998d')
  for(const Y of [-47,47])k.screw(p,216*side,Y,1,2.6)
  k.screw(p,-118,side*67,.1)
 }
 k.label(p,-15,55,.4,'XD-FHZ   智能夫兰克-赫兹实验仪',7.7)
 k.box(p,134,55,.36,126,2,.4,'#9b3315')
 printPanel(k,p,420,140,({c,text,bar})=>{
  c.lineWidth=.6;c.strokeStyle='#3e4138'
  for(let [x,y,w,h,r] of [[-36,32,39,29,0],[34,32,83,29,0],[133,32,73,29,0],[-88,37,52,18,9],[-88,10,52,18,9],[-88,-17,52,18,9],[-88,-44,52,18,9]]){
   c.beginPath();c.roundRect(x-w/2,-y-h/2,w,h,r);c.stroke()
  }
  text(-23,30,'℃',5);text(66,37,'溢出',4);text(164,28,'V',5)
  text(184,38,'通讯',4);text(186,3,'M / A',5)
  for(let [i,l] of ['灯丝','VG1K','VG2A','VG2K'].entries())text(-88,37-i*27,l,4.6)
  for(let i=0;i<4;i++){text(-4+20*i,6,ranges[i],4.3);text(100+20*i,6,names[i],4.3)}
  text(94,-58,'四川现代高校教仪研制中心',5.3)
  bar(42,-43,3,.6);bar(44,-41,.6,4);bar(46,-39,4,.6);bar(48,-41,.6,4);bar(50,-43,4,.6)
 })
 const coords=[[-199,36],[-170,36],[-145,6],[-145,36],[-145,-24],[-145,-49]]
 for(let i=0;i<6;i++){
  const [x,y]=coords[i],col=[dark,dark,blue,red,blue,red][i]
  k.port(p,x,y,.58,pairs[i][0],electrodes[i],col,6)
  k.port(p,-88+(i%2?18:-18),37-27*Math.floor(i/2),0,pairs[i][1],'',col,6)
 }
 // The pre-wired training circuit has six functional electrode pairs.
 for(let j=0;j<2;j++)k.cyl(p,-106+36*j,-44,2,6.5,4,j?blue:red,'z')
 k.display(p,-40,32,0,25,17,s=>s.power?String(24+Math.round(s.warm*.5)):'',green,2)
 k.display(p,25,32,0,56,20,(s,o)=>s.power?o.reading:'',green,4)
 k.display(p,130,32,0,56,20,(s,o)=>s.power?o.V.padStart(5,'0'):'',green,4)
 for(let i=0;i<4;i++){
  const factor=k.label(p,65,27,.6,['10⁻⁸','10⁻⁷','10⁻⁶','10⁻⁵'][i]+' A',4.5)
  ls.push(s=>{factor.visible=s.range===i})
  for(const [key,x] of [['range',-4],['sel',100]])ls.push(lamp(k,p,x+20*i,12,s=>s.power&&s[key]===i,'#ff341b',1.6))
 }
 ls.push(lamp(k,p,57,37,(s,o)=>s.power&&o.n>=99.99,'#ff3c21',1.65))
 ls.push(lamp(k,p,175,38,s=>s.run,'#ff3924',1.48))
 for(const [x,y,key,name] of [[-4,-7,'range','选择'],[100,-7,'sel','选择'],[186,-7,'mode','模式'],[186,-26,'start','启动'],[130,-23,'up','▲'],[130,-45,'down','▼'],[119,-34,'left','◀'],[141,-34,'right','▶']]){
  ls.push(keycap(k,p,x,y,key,name,key==='start'?'#c95421':blue,name.length===1?Math.PI/4:0))
 }
 ls.push(lamp(k,p,181,11,s=>s.power&&!s.mode),lamp(k,p,191,11,s=>s.power&&s.mode,'#ff4040'),rocker(k,p,182,-50,0,'power',false,true))
 for(const [x,id,text] of [[0,'out','信号输出'],[30,'sync','同步输出']])k.port(p,x,-46,0,id,text,'#999992',7)
 // The current lead is permanently attached to the tube in this variant.
 for(let [x,y] of [[-43,-46],[-191,-43]]){
  k.cyl(p,x,y,4,8,8,k.mat('#a9a599',.76,.21),'z',6)
  k.cyl(p,x,y,15,6,16,dark,'z')
 }
 k.label(p,-43,-32,.45,'电流输入 I',4.6)
 k.tube(p,[[-43,-46,22],[-43,-59,47],[-55,-77,89],[-97,-79,141],[-171,-79,145],[-194,-70,84],[-191,-43,22]],2.55,dark)
 }

 if(lb){
 const stand=k.group(k.root,-231,0,-10)
 for(const x of [-190,190])k.line(stand,[[x,124,0],[x,6,198],[x,6,-121]],5,'#c4bd9e')
 k.box(stand,0,6,198,388,12,28,'#d1c3a7',4)
 for(let x=-37;x<40;x+=5)k.box(stand,x,12,198,2,1,20,dark)
 k.box(stand,0,6,-121,388,12,18,'#d1c3a7',4)
 }
 gos620(k,k.root,lb?-231:245,lb?184:92,155,ls,{trace,voltages:volts,scale:times,unit:'s',
  slots:{couple2:switches.couple.order,trig:switches.source.order},
  keys:{power:'scope',mode:'channel',couple2:'couple',auto:'trigger',trig:'source',
   timebase:'timebase',sy2:'gain',yp2:'pos',light:'bright',focus:'focus',ext:'ext',ch1:'ch1',ch2:'ch2'}})
 return (s,o)=>ls.forEach(f=>f(s,o))
}
// 413 / 414. Internal tube connections, panel toggle and retained potentiometers.
function alternate(t){
 const p=make(0,t),c=p.controls,g='LB-FH · 加压',check=p.check,change=p.change
 for(const key of ['up','down','cursor','left','right','sel','start'])delete c[key]
 for(const ctrl of Object.values(c))if(ctrl.group!==h)ctrl.group=g
 c.bias=sel('控制栅 VG1K',g,['1 V','2 V'],1)
 c.range=sel('板流倍率',g,['10⁻⁸ A','10⁻⁷ A','10⁻⁶ A','10⁻⁵ A'],1)
 const translate=s=>({...s,bias:s.bias+1})
 p.ports=Object.fromEntries(Object.entries(p.ports).filter(([key])=>['out','sync','ch1','ch2','ext'].includes(key)))
 p.initial={...p.initial,lb:true,wires:pairs.slice(6),sel:3}
 p.goal=p.goal.replace('手动重设相同参数','切回手动，保持灯丝与栅压')
 p.limitations='外观与控制布局参照 413、414。未见该型操作视频，控制栅开关电压、倍率档数、表头颜色、背部端口与切换逻辑依照片和 XD-FHZ 任务推定。自动模式直接扫描，手动档保留旋钮位置。采用相同氩管经验模型，预热 4 秒。'
 p.change=(s,key,old)=>{
 const x=translate(s)
 if(key==='mode'&&!s.mode){s.run=false;s.scan=s.phase=0;s.clip=false;return}
 change(x,key,old)
 if(x.mode&&x.power&&x.u>0&&x.u<=80&&!x.run)change(x,'start',0)
 Object.assign(s,x,{bias:x.bias-1,sel:3})
 }
 const tick=p.tick
 p.tick=(s,dt)=>{const x=translate(s),result=tick(x,dt);Object.assign(s,x,{bias:x.bias-1});return result}
 p.evaluate=s=>evaluate(translate(s))
 const rows=r=>r.map(q=>({...q,s:translate(q.s)}))
 p.analyze=r=>calc(rows(r),t)
 p.check=(s,o,r)=>{
 const a=check(translate(s),o,rows(r))
 a[2][1]='可试灯丝 3 V，控制栅 2 V，拒斥 6 V，倍率 10⁻⁷ A。旋至 80 V，等预热后按红钮切自动。调 0.5 s/格、1 V/格。'
 a[3][1]='弹起红钮，保留三项电压和量程。把第二栅调回低压。'
 a[4][3]='u'
 return a
 }
 p.views=[['双机全貌',[0,366,1230],[0,116,8]],['主机',[204,120,672],[204,88,155]],['示波器',[-231,224,610],[-231,177,155]],['CRT',[-325,196,410],[-325,195,156]],['背板',[147,246,-560],[115,107,-141]]]
 p.route=(id1,id2,a,b,c,d)=>{
 const rear=id=>id==='out'||id==='sync'
 if(rear(id1)===rear(id2))return null
 const rev=rear(id2),[z1,z2,z3,z4]=rev?[d,c,b,a]:[a,b,c,d],pt=(x,y,z)=>a.clone().set(x,y,z)
 const idx=(rev?id2:id1)==='sync'?1:0,x=10+idx*27
 const path=[z1,z2,pt(z2.x,164,-235-idx*16),pt(x+25,213,-164),pt(x+13,191,5),pt(x,211,156),pt(x-2,211,226),pt(-27, z3.y,236),z3,z4]
 return rev?path.reverse():path
 }
 p.build=k=>build(k,true)
 return p
}
function lbPanel(k,ls){
 const p=k.case(k.root,204,97,0,444,178,310,'','#c8c6ba','#e1e0db')
 rim(k,p,444,178,'#d2d1c8',7,6)
 k.label(p,-86,69,.45,'LB-FH',9,red);k.label(p,15,69,.45,'夫 兰 克 – 赫 兹 实 验 仪',10)
 k.label(p,91,-70,.45,'南 京 浪 博 科 教 仪 器 有 限 公 司',6)
 const rear=k.group(k.root,102,103,-155);rear.rotation.y=Math.PI
 k.port(rear,22,0,0,'out','信号输出','#999992',7);k.port(rear,-22,0,0,'sync','同步输出','#999992',7)
 k.texture(p,0,0,.2,426,146,(c,W,H)=>{
 c.scale(W/426,H/146);c.translate(213,73);c.lineWidth=.6;c.strokeStyle='#2a2721'
 for(const arr of [[[-115,34],[-95,34],[-95,0],[-60,0]],[[-115,0],[-100,0],[-100,-15],[-46,-15],[-46,-8]],[[-115,-34],[-20,-34],[-20,-7]],[[44,29],[-41,29],[-41,7]],[[148,23],[148,-15],[-11,-15],[-11,0],[-22,0]],[[49,29],[49,-38],[69,-38]]]){
 c.beginPath();for(const [x,y] of arr)c.lineTo(x,-y);c.stroke()
 }
 c.lineWidth=1.2;c.beginPath();c.roundRect(-68,-8,48,16,8);c.stroke()
 for(let x of [-46,-34]){c.beginPath();c.setLineDash([2,1]);c.moveTo(x,-8);c.lineTo(x,8);c.stroke()}
 c.setLineDash([]);c.beginPath();c.arc(-11,9,4,0,Math.PI*2);c.stroke()
 },1400)
 for(const [x,y,w,l,fn] of [[-164,34,49,'灯丝电压',s=>s.f.toFixed(1)],[-164,0,49,'控制栅电压',s=>(1+s.bias).toFixed(1)],[-164,-34,49,'拒斥电压',s=>s.ret.toFixed(1)],[49,33,77,'第二栅电压',(s,o)=>o.u.toFixed(1)],[147,33,77,'板极电流',(s,o)=>o.reading]]){
 k.box(p,x,y,1,w+14,34,1,'#444d58',.45)
 meterLine(k,p,x,y,1.65,w+10,34,l)
 k.display(p,x,y+2,2,w,20,(s,o)=>s.power?fn(s,o):'',green,w===49?3:4)

 }
 for(const [x,y,key,l,r] of [[-114,34,'f','VH',10],[-114,-34,'ret','VG2A',10],[70,-39,'u','VG2K',10],[141,-39,'range','',15]]){
  const rot=pot(k,p,x,y,.4,r,key,'#aaa8a2',1.91,'#94918d')
  ls.push(s=>rot(s[key],0,{f:4.5,ret:9,u:90,range:3}[key]))
  if(l){ticks(k,p,x,y,.45,r+2,20);k.label(p,x,y+r+8,.46,l,5)}
 }
 for(let i=0;i<4;i++){
 const a=2.42-4.84*i/3
 k.label(p,141-Math.sin(a)*34,-39+Math.cos(a)*27,.6,['10⁻⁸','10⁻⁷','10⁻⁶','10⁻⁵'][i],5)
 }
 k.label(p,168,2,.6,'倍率 / A',5)
 k.cyl(p,-114,0,3,8,6,k.mat('#b4ad9d',.9,.2),'z',6);k.cyl(p,-114,0,6,6,3,dark,'z')
 const lever=k.bind(k.group(p,-114,0,6),'bias')
 k.cyl(lever,0,0,8,2,16,'#858783','z');k.ball(lever,0,0,16,3,'#a6a6a4')
 k.label(p,-114,10,.4,'VG1K',4)
 ls.push(latch(k,p,10,-36,.5,'mode','手动','自动'),rocker(k,p,192,-37,0,'power'),s=>{lever.rotation.x=s.bias?-.45:.45})
}
