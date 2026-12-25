import {jitter} from './bench.js'

import {sourcePanel,soundRoute,soundRail} from './soundFinish.js'
import {mean,net,clamp} from './physics.js'
import {gos620} from './elecScope.js'
import {crtGrid} from './scopeFinish.js'
import {tau,ink,alu,dial,pick,good} from './optTools.js'
const A='声速信号源',B='双踪示波器',C='测量架',R='记录设置',volts=[.02,.05,.1,.2,.5,1,2,5],times=[5,10,20,50,100,200],speed=346.1
const forward=[['tx','s1'],['ref','x']],cont=[...forward,['s2','y']],pulse=[...forward,['s2','rx'],['out','y']]
const pairs=(s,arr)=>arr.every(([a,b])=>net(s,a,b))
const freq=s=>+(s.f+s.df).toFixed(3)
const play=.075
const midPlay=s=>s.lash>1e-7&&s.lash<play-1e-7
function peaks(rows){
 let r=[]
 for(let q of good(rows))if(!q.s.stage&&r.every(a=>Math.abs(a.v[1]-q.v[1])>=.5))r.push(q)
 return r.slice(0,5)
}
function sequenceIssue(b,p,f){
 if(!b.length)return ''
 const first=b[0],dir=b.length>1?Math.sign(b[1].v[1]-first.v[1]):0
 for(let j=0;j<b.length;j++){
  const q=b[j]
  if(!p&&(Math.abs(f-q.v[2])>.0071||q.v[2]!==first.v[2]))return '测点频率不一致，或偏离五次均频。锁定均频后重测。'
  if(q.s.stage!==first.s.stage)return '异向线和同向线的间距不同。六点请统一记录类型。'
  if(!j)continue
  const dx=q.v[1]-b[j-1].v[1]
  if(dx*dir<=0)return '测点有重复或折返。选定一个方向依次读取六点。'
  if(p&&Math.abs(dx)<3-1e-8)return '计时相邻测点至少相隔 3 mm。'
  if(!p&&Math.abs(Math.abs(dx)-speed/first.v[2]*(q.s.stage===2?1:.5))>=.60)return '检查是否跳过相邻测点、重读同一个峰，或混用了两种斜率间隔。'
 }
 // The carriage can approach increasing drum readings from the wrong side.
 // Both directions are legitimate. Their take-up offsets must not be mixed.
 if(b.some(q=>Math.abs((q.s.lash??first.s.lash??0)-(first.s.lash??0))>1e-6))
  return '几次读数从不同方向逼近，含手轮回差。转过头时先退回一段，再按原方向缓慢接近。'
 return ''
}
function measurement(rows,p){
 const a=peaks(rows)
 if(!p&&a.length<5)return {why:'先在五个相隔至少 0.5 mm 的位置寻峰。'}
 const f=p?0:mean(a.map(r=>r.v[2]))
 const r=good(p?rows:rows.slice(rows.indexOf(a.at(-1))+1)).filter(q=>q.s.stage)
 for(let i=0;i<=r.length-6;i++){
  const b=r.slice(i,i+6)
  if(!sequenceIssue(b,p,f))return {b}
 }
 return {why:sequenceIssue(r.slice(-6),p,f)||'还需 '+(6-r.length)+' 个合格的连续测点。保持同一方向转手轮。'}
}
export default function make(variant=0,task=0){
 const p=task===2,xy=task===1,fr=variant?37.156:37.317
 return {variants:['HZDH · 浅色三旋钮','SVX-7 · 深色四旋钮'],tasks:['共振干涉法','相位比较法','时差法'],
 goal:p?'接脉冲计时链，沿一个方向记录六组稳定包络对应的位置和时间，点距至少 3 mm，求声速。':'先在相隔至少 0.5 mm 的五个位置分别记录峰频，固定平均频率。'+(xy?'X-Y 下单向记录六条相邻直线，可选仅同斜率。':'单向记录六个相邻振幅极大位置。')+'求声速。',
 theory:'五个不同位置逐次扫频，取各自最大接收振幅对应频率的平均。主尺整毫米加鼓轮读数，鼓轮一周 1 mm，估读至 0.001 mm。六点各跨三项作差，三组绝对差之和除以 9 得平均间距 h。振幅峰、异向直线取 λ=2h，同向直线（相差 2π）取 λ=h。v=f(kHz)λ(mm)。脉冲计时用三组跨距之和除以相应时间差之和再乘 1000，消除固定延迟。',
 limitations:'面板按视频重建。模拟室温 24 ℃，频响、衰减、螺距与回差为教学参数。默认卡口已随接线锁好，可另造松动。阶段选择只用于区分记录。示波器未模拟全部维修功能。',
 ports:{tx:'发射换能器',ref:'发射波形',out:'接收波形',rx:'接收换能器',s1:'测量架右 · 发射输入 S₁',s2:'测量架左 · 接收输出 S₂',x:'CH1 / X',y:'CH2 / Y'},
 controls:{
 on:pick(A,'电源'),mode:pick(A,'输出',['连续波','脉冲波']),f:dial(A,'粗调',34,41,.01,36.5,'kHz'),df:dial(A,'微调',-.15,.15,.001,0,'kHz'),
 amp:dial(A,'连续波强度',0,100,1,55,'%'),gain:dial(A,'接收增益',0,100,1,45,'%'),
 scope:pick(B,'示波器电源'),ch:pick(B,'方式',['CH1','CH2','双踪','X-Y']),ac:pick(B,'输入',['AC','GND','DC']),
 v1:pick(B,'CH1 V/div',volts.map(String),4),v2:pick(B,'CH2 V/div',volts.map(String),2),tb:pick(B,'扫描 μs/div',times.map(String),1),
 pos:dial(B,'Y 位移',-6,6,.1,0,'格'),hor:dial(B,'X 位移',-6,6,.1,0,'格'),trig:dial(B,'触发电平',-5,5,.1,0,'格'),
 dist:{...dial(C,'手轮',30,250,.001,110.326,'mm',.04),hint:'一圈 1 mm。转过头要先退回，再沿原方向逼近，消除丝杠回差。'},loose:pick(C,'接收卡口',['锁好','接触不良']),
 stage:p?pick(R,'记录类型',['0 · 寻峰','1 · 计时'],1):pick(R,'记录类型',xy?['0 · 寻峰','1 · 异向直线','2 · 同向直线 · 2π']:['0 · 寻峰','1 · 振幅极大'])},
 onBench(s){
  s.dist=+(110.326+8*jitter(s,73)).toFixed(3)
  s.f=+(36.5+.35*jitter(s,74)).toFixed(2)
  s.amp=55+Math.round(12*jitter(s,75))
  s.gain=45+Math.round(7*jitter(s,76))
 },
 initial:{lash:0},change(s,key,old){if(key==='dist')s.lash=clamp((s.lash||0)+old-s.dist,0,play)},
 evaluate(s){
 let f=freq(s),x=s.dist+s.lash,phase=tau*x*f/speed+.64+.55*jitter(s,70),
 center=fr+.12*jitter(s,71)+.012*Math.sin(x*.63),df=f-center,
 line=Math.abs(Math.sin(phase))<=.16,
 resp=1/(1+(df/.095)**2)+.17/(1+((df-1.04)/.19)**2),
 drive=s.on&&net(s,'tx','s1'),contact=!s.loose||Math.sin(11*s.time)>.4,
 signal=drive&&contact?(s.mode?.28:s.amp*.0057*resp*(.65+.35*Math.cos(2*phase-.82)))*Math.sqrt(115/x):0,
 rec=net(s,'s2','rx')?signal*s.gain/45:0,stable=rec>.105&&rec<.47&&!s.loose,
 us=rec?+(x*1000/speed+24.2+3*jitter(s,72)+(stable?0:rec>=.47?54:30*Math.sin(Math.floor(s.time*9)))).toFixed(1):null,
 voltage=id=>!s.on||s.ac===1?0:net(s,id,'ref')?1.1:net(s,id,'tx')?2:net(s,id,'out')?rec:net(s,id,'s2')?signal:0,
 a=voltage('x')/volts[s.v1],b=voltage('y')/volts[s.v2],isXY=s.ch===3,
 ok=pairs(s,p?pulse:cont)&&s.wires.length===(p?4:3),time=times[s.tb],tuning=!p&&!s.stage,
 start=x*1000/speed/time+s.hor,end=start+150/time,
 issues=[],visible=b>.65&&b+Math.abs(s.pos)<4&&(p||Math.abs(s.hor)<3.8),
 trig=isXY||Math.abs(s.trig)<(s.ch===0?a:b),peak=resp>.76&&resp*(.65+.35*Math.cos(2*phase-.82))>=.90*Math.max(...Array.from({length:17},(_,i)=>{let e=(i-8)*.005;return (.65+.35*Math.cos(2*(phase+(e-df)*tau*x/speed)-.82))/(1+(e/.095)**2)})),
 target=xy?line:Math.cos(2*phase-.82)>=.92
 if(!ok)issues.push('测量架温度表右侧，左接收输出、右发射输入。'+(p?'S₂ 送入接收换能器口，接收波形另接 Y。':'S₂ 直接送 Y。')+'发射换能器接 S₁，发射波形接 X，移除多余线。')
 if(!s.on||!s.scope)issues.push('开启两台电源。')
 if(!!s.mode!==p)issues.push(p?'切脉冲计时。':'切连续波。')
 if(s.loose)issues.push('接收卡口接触不良，重新锁好。')
 if(s.ac!==0)issues.push('选 AC 耦合。')
 if(!visible)issues.push(b<.65?'接收波太小，检查接线、频率及 V/div。':'波迹可能出屏，回中并增大 V/div。')
 if(!trig)issues.push('触发电平移至波形内。')
 if(p&&ok&&drive&&contact&&!stable)issues.push(rec>=.47?'接收放大器已削顶，计时可能跳到错误波峰。降低信号源增益，调示波器量程无法消除削顶。':'接收增益不足，包络太弱，计时可能误触发。调高信号源增益。')
 if(p&&(start<0||end>10))issues.push(150+x*1000/speed>10*time?'增大扫描时间，容纳完整接收波包。':'水平位移使接收波包出屏。先把 X 位移调回中间。')
 if(midPlay(s))issues.push('手轮正在消除回差，鼓轮已转，接收器还没移动。保持方向再转一小段。')
 if(isXY!==(xy&&!tuning)||s.ch===0)issues.push(xy&&!tuning?'切到 X-Y。':'普通扫描显示 CH2 或双踪。')
 if(!p&&!isXY&&time>20)issues.push('减小扫描时间以看清正弦波。')
 if(isXY&&(a<.65||a+Math.abs(s.hor)>4.9||a/b<.36||a/b>2.8))issues.push('调 X 与 Y 灵敏度使图形大小相当。')
 if(tuning&&!peak)issues.push('固定位置，在 36～39 kHz 找最高峰，微调比较两侧。')
 if(!p&&!tuning&&!target)issues.push(xy?'单向逼近直线。':'单向转手轮，找局部最大值。')
 if(p&&!s.stage)issues.push('选计时记录。')
 return {phase,a,b,time,us,stable,ok,peak,target,signal,rec,trig,issues,valid:!issues.length,
 readings:[['信号源',!s.on?'关':s.mode?(us===null?'——':us.toFixed(1)+' μs'):f.toFixed(3)+' kHz'],['主尺',Math.floor(s.dist)+' mm'],['扫描',isXY?'X-Y':time+' μs/div']],
 values:[s.stage,+s.dist.toFixed(3),s.on?(s.mode?us:f):null]}
 },
 columns:['类别代码','位置 / mm',p?'时间 / μs':'频率 / kHz'],tolerance:[0,.002,p?.06:.00051],
 check(s,o,rows){
 let a=peaks(rows),f=mean(a.map(q=>q.v[2])),{b,why}=measurement(rows,p)
 return [['接同轴线',p?'发射两口接 S₁ 和 X。S₂ 接接收换能器，接收波形接 Y。':'前两口接 S₁ 和 X。S₂ 直接接 Y。',o.ok,'tx'],
 ['看接收波','开启两机，AC，先用 CH2。'+(p?'切脉冲和 100 μs/div，调接收增益。':'连续波，调频与量程使正弦波清晰。'),!!(o.ok&&s.scope&&s.on&&s.ac===0&&s.ch&&!!s.mode===p&&!s.loose&&o.trig&&o.b>.65&&o.b+Math.abs(s.pos)<4&&(!p||o.stable)),'ch'],
 ...(!p?[['五次寻峰','类别 0，固定位置扫频。分别记录五处最高峰。完成 '+a.length+'/5。',a.length===5,'f'],
 ['锁定均频','切换记录类型，固定在五次均频'+(a.length===5?' '+f.toFixed(3)+' kHz':'')+'。',!!s.stage&&Math.abs(freq(s)-f)<=.0071&&a.length===5,'stage']]:[]),
 ['确定测点',p?'类别 1，包络完整、计数稳定。':xy?'切 X-Y。类别 1 每次异向，类别 2 只读同向（2π）。':'类别 1，找接收振幅峰顶附近即可。',o.valid&&!!s.stage,'dist'],
 ['六点逐差',why||'保持方向和记录类型，主尺加鼓轮估读至千分之一毫米。',!!b,'dist']]
 },
 analyze(rows){
 let a=peaks(rows),{b,why}=measurement(rows,p),text=p?'计时记录类型 1。':'已寻峰 '+a.length+'/5。'+(a.length===5?'均频 '+mean(a.map(r=>r.v[2])).toFixed(3)+' kHz。':''),result=null
 if(b){
 let diff=k=>b.slice(3).map((q,i)=>Math.abs(q.v[k]-b[i].v[k])),h=mean(diff(1))/3,l=h*(b[0].s.stage===2?1:2)
 result=p?1000*3*h/mean(diff(2)):l*b[0].v[2]
 text+='三组跨距 '+diff(1).map(v=>v.toFixed(3)).join('、')+' mm。'+(p?'平均跨时 '+mean(diff(2)).toFixed(2)+' μs。':'h='+h.toFixed(4)+' mm，λ='+l.toFixed(4)+' mm。')+'v='+result.toFixed(2)+' m/s。'
 }else text+=why
 return {text,result,label:'声速 / (m/s)',tol:1,plot:{x:p?'t / μs':'序号',y:'位置 / mm',points:(b||good(rows).filter(q=>q.s.stage)).map((r,i)=>[p?r.v[2]:i+1,r.v[1]]),line:true}}
 },
 views:[['全景',[variant?-110:95,477,1180],[0,124,0]],['信号源',[variant?259:-284,282,497],[variant?259:-284,238,60]],['示波器',[variant?259:-284,145,540],[variant?259:-284,93,60]],['轨道',[variant?-252:205,397,537],[variant?-166:169,106,0]],['鼓轮',[variant?-682:-335,248,208],[variant?-407:-70,130,0]],['测量架接口',[variant?-6:333,289,251],[variant?-4:335,152,63]]],
 wireColor:(a,b)=>[a,b].includes('s1')?'#26222d':[a,b].includes('s2')?'#1a2934':[a,b].includes('ref')?'#363337':'#2e2c29',route:soundRoute(variant),
 build(k){return machine(k,variant)}
 }
}


function trace(c,w,h,s,o,t){
 crtGrid(c,w,h,s.scope)
 if(!s.scope)return
 c.scale(w/10,h/8)
 c.translate(s.hor,-s.pos);c.shadowColor='#20ff98';c.shadowBlur=10;c.strokeStyle='#89ffba';c.lineWidth=.042
 const recv={x:net(s,'x','out')||net(s,'x','s2'),y:net(s,'y','out')||net(s,'y','s2')}
 const ampOut={x:net(s,'x','out'),y:net(s,'y','out')}
 const actualFreq=freq(s)
 for(let ch of s.ch===2?[0,1]:[s.ch]){
 c.beginPath()
 for(let j=0;j<=3000;j++){
 let z=j/300,u=z*o.time,phase=tau*actualFreq*u/1000+(o.trig?0:19*t)
 let wave=(id,amp)=>{
 let rec=recv[id],dt=u-(rec?(s.dist+s.lash)*1000/speed:0)
 let v=amp*Math.sin(phase-(rec?o.phase:0))
 if(s.mode)v*=dt>0?Math.exp(-((dt-72)**2)/2200):0
 return rec&&s.mode&&ampOut[id]?clamp(v,-.47/volts[id==='x'?s.v1:s.v2],.47/volts[id==='x'?s.v1:s.v2]):v}
 let a=wave('x',o.a),b=wave('y',o.b)
 if(j)c.lineTo(ch===3?5+a:z,4-(ch===0?a:b));else c.moveTo(ch===3?5+a:z,4-(ch===0?a:b))
 }
 c.stroke()
 }
}
function scale(c,w,h,s){
 c.scale(w/800,h/320);let g=c.createLinearGradient(0,0,0,320)
 ;['#52575b','#ecebe1','#aaa9a4','#565955'].forEach((x,i)=>g.addColorStop(i/3,x))
 c.fillStyle=g;c.fillRect(0,0,800,320);c.fillStyle='#181818';c.font='24px Arial';c.textAlign='center'
 let n=Math.floor(s.dist)
 for(let i=n-9;i<=n+9;i++){
 let x=345+39*(i-s.dist);c.fillRect(x,116,2,i%5?32:60)
 if(i%5===0)c.fillText(i,x,106)}
 c.fillStyle='#ba2a26';c.fillRect(345,150,3,72)
 c.fillStyle=g;c.fillRect(580,0,220,320);c.fillStyle='#161616';c.fillRect(580,0,3,320)
 for(let i=-10;i<=110;i++){
 let y=160+(i-100*(s.dist-n))*18
 c.fillRect(580,y,i%5?55:105,2);if(!(i%5))c.fillText((i+100)%100,724,y+8)}
 c.fillStyle='#9a2320';c.fillRect(427,160,153,3)
}
function machine(k,v){
 let root=k.group(k.root,v?84:-459),steel=k.mat('#d5d9d8',.76,.22),cream='#d8d6c6',blue='#364362',body=v?'#454956':cream
 const moves=[]
 gos620(k,root,175,92,60,moves,{trace,voltages:volts,scale:times,unit:'μs',xy:true,
  keys:{power:'scope',mode:'ch',sy1:'v1',sy2:'v2',timebase:'tb',yp2:'pos',xp:'hor',level:'trig',couple2:'ac',ch1:'x',ch2:'y'}})
 let a=k.case(root,175,238,-83,302,108,286,'',body,v?'#cccac8':'#eee9df')
 const updateSource=sourcePanel(k,a,v,freq)
 const rail=k.group(k.root,v?-160:179,0,0)
 const updateRail=soundRail(k,rail,steel,scale)
 return (s,o)=>{moves.forEach(f=>f(s));updateRail(s);updateSource(s,o)}
}
