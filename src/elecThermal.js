import {decades,rotate,num,sw,ohm,circuit,ok,uniq,pair,boxR,dial,red,dark,ivory,plate,toggle} from './elec.js'
import {net,clamp,fit} from './physics.js'
import {jitter} from './bench.js'
const tempKeys={tempRaise:'▲',tempLower:'▼',tempConfirm:'S'}
const tempButtons=Object.fromEntries(Object.entries(tempKeys).map(([key,label])=>[key,{label:label+(key==='tempConfirm'?' 确认设温':' 设温 1 ℃'),group:'DHW',value:0,button:true,hidden:true}]))
function change(s,key){
 rotate(s,key)
 if(key==='set'||key==='power'){s.pendingTemp=null;s.tempBlink=0}
 if(!Object.hasOwn(tempKeys,key)||!s.power)return
 if(key==='tempConfirm'){
  if(s.pendingTemp!=null)s.set=s.pendingTemp
  s.pendingTemp=null
 }else s.pendingTemp=+clamp((s.pendingTemp??s.set)+(key==='tempRaise'?1:-1),20,85).toFixed(1)
 s.tempBlink=0
}
export default function thermal(old,task){
 const ambient=old?26.9:19.3,base=old?100:3000,ratio=old?1:3,r0=old?10000:3000
 const setup=old?'×0.01，Rs = 10000 Ω，500 μA':'×1，Rs = 3000 Ω，1000 μA'
 const cal=old?'外箱从 100 Ω 每次减 10 Ω 至 0。':'外箱从 3000 Ω 逐步降至约 400 Ω，按电流近似等间隔取至少 8 点，覆盖零至接近满偏。'
 const rs=s=>1000*s.q0+100*s.q1+10*s.q2+s.q3
 const heating=s=>s.heat&&s.power&&!s.lift&&s.temp<s.set
 function evaluate(s){
  const B=(old?3250:3010)+Math.round(125*jitter(s,910))
  const R=base*Math.exp(B*(1/(s.temp+273.15)-1/(ambient+273.15)))
  // Vary the meter burden rather than scaling only the displayed current.
  const burden=Math.round((old?75:20)*jitter(s,911))
  const rate=10**(s.k-3),bottom=old?10000:1000
  const pos=old?'m5':'m',full=old&&s.wires.flat().includes('m5')?500:1000
  const amp=pair(s,'j','h',pos,'n')&&!net(s,'j','h'),ref=pair(s,'x','y','r0','r1'),ntc=pair(s,'x','y','t','u')
  const measuring=ntc&&!ref
  const bridge=[['A','C',.6,s.B?[0,3,9,15][s.volt]:0],['A','x',.01],['y','C',bottom*rate],['A','D',rs(s)],['D','C',bottom],['r0','r1',s.r],['t','u',R],['e','f',3,(s.temp-ambient)*.00004],['m','n',385+burden],['m5','n',330+burden],['y',s.ext?'j':'ig',s.G?1:1e13],['D','h',.01],['ig','D',350+(10-s.gain)*1000]]
  const {I}=circuit(s,bridge)
  const raw=1e6*I[full===500?9:8],i=Math.round(clamp(raw,-full,full)),ig=I[12]*1e6+s.zero
  const issues=[]
  if(!s.ext)issues.push('当前为内接，外表不在测量支路中。释放 G、B 后切到外接。')
  if(net(s,'j','h'))issues.push('外接检流计两端被短接，零示值无效。')
  else if(!amp)issues.push('外接 G 两端分别接公共负柱和 '+(old?'500':'1000')+' μA 柱，按当前量程换算格数。')
  if(pair(s,'x','y','e','f'))issues.push('Rx 接到了热电偶，低阻可能使外表顶格。断开 G、B 后改接热敏端。')
  else if(!ref&&!ntc)issues.push('Rx 需接标准箱或热敏对。')
  if(ref&&ntc||net(s,'x','y')||s.wires.length!==4)issues.push('检查多余跨线、短接或缺线，应有四条连接。')
  if(s.G&&!s.B)issues.push('先断开 G，再接通 B、G。')
  if(!s.B||!s.G)issues.push('接线后先合 B 再合 G，换线前断开。')
  if(s.volt!==1||s.k!==ratio||rs(s)!==r0)issues.push('核对 3 V 桥源、比率与四个比较盘。')
  if(Math.abs(raw)>full+.5)issues.push('指针超过量程。降低桥压或改用合适量程并重新定标。')
  if(!task&&measuring)issues.push('定标题只记录标准箱数据。')
  if(ref&&s.r>base)issues.push('按定标范围减小外箱。')
  if(measuring&&(!s.power||s.lift||s.fan||!s.heat||s.current<.5||s.current>1))issues.push('探头下放，关风扇，温控器通电，开加热并调至 0.5～1 A。')
  const temp=+s.temp.toFixed(1),heat=heating(s)?s.current:0
  const external=Math.abs(raw)>full+.5?(raw>0?'正向':'反向')+'超量程':i+' μA'
  return {readings:[['外接微安表',external],['比较盘',rs(s)+' Ω'],['实温',s.power?temp.toFixed(1)+' ℃':'—'],['加热',s.power?heat.toFixed(2)+' A':'—']],values:[+measuring,measuring?temp:s.r,i],valid:!issues.length,issues,ref,amp,ntc,ig,raw,i,full,temp,heat}
 }
 function data(rows){
  const a=ok(rows),rev=a.at(-1)&&net(a.at(-1).s,'j','n')
  const used=a.filter(r=>net(r.s,'j','n')===rev)
  const c=uniq(used.filter(r=>r.v[0]===0),r=>r.v[1]).map(r=>r.v.slice(1)).sort((a,b)=>b[0]-a[0])
  const complete=old?Array.from({length:11},(_,i)=>i*10).every(x=>c.some(v=>v[0]===x)):
   c.length>=8&&c[0][0]===3000&&c.at(-1)[0]<=500&&c.every((v,i)=>!i||Math.abs(c[i-1][1]-v[1])<=220)
  const points=[]
  for(const {v:[,t,i]} of uniq(used.filter(r=>r.v[0]===1),r=>Math.round(r.v[1]))){
   for(let j=1;j<c.length;j++){
    const [r1,i1]=c[j-1],[r2,i2]=c[j]
    if((i-i1)*(i-i2)>0||i1===i2)continue
    const R=r1+(i-i1)*(r2-r1)/(i2-i1)
    if(R>0)points.push([t,R])
    break
   }
  }
  points.sort((a,b)=>a[0]-b[0])
  const enough=points.length>=10&&points[0][0]<=32&&points.at(-1)[0]>=(old?73:78)
  return {c,points,complete,used,enough}
 }
 const controls={ext:sw('检流计','QJ23',['内接','外接']),volt:sw('桥源','QJ23',['断','3 V','9 V','15 V']),k:sw('比率','QJ23',['×0.001','×0.01','×0.1','×1','×10','×100','×1000'],3),
 ...Object.fromEntries([1000,100,10,1].map((n,i)=>['q'+i,num('×'+n,'比较盘 Rs',10)])),
 B:sw('B 电源锁扣','QJ23'),G:sw('G 表头锁扣','QJ23'),gain:num('内表灵敏度','QJ23',10,5),zero:num('内表调零','QJ23',25,0,1,'μA',-25),r:ohm('外箱',base),
 power:sw('温控电源','DHW'),set:{...num('设定温度','DHW',85,60,.1,'℃',20),hint:'面板 ▲ ▼ 每次调整 1 ℃，下窗闪烁时按 S 确认。这里可直接设温至 0.1 ℃。'},...tempButtons,heat:sw('加热','DHW'),current:num('加热电流','DHW',1.2,.5,.01,'A'),lift:sw('探头','温槽',['放入','提起']),fan:sw('风扇','温槽')}
 return {tasks:['外接定标','定标与 NTC 曲线'],change,controls:decades(controls),
 onBench(s){
  s.B=s.G=s.power=s.heat=s.fan=s.volt=0
  s.k=2+Math.round(jitter(s,912))
  s.q0=6+Math.round(2*jitter(s,913))
  s.r=base-(old?10:100)*(3+Math.round(2*jitter(s,914)))
  rotate(s,'r')
  s.set=60+Math.round(10*jitter(s,915))
  s.current=(65+Math.round(15*jitter(s,916)))/100
 },
 clickControl(s,{key}){if(Object.hasOwn(tempKeys,key))return (s[key]||0)+1},
 feedback(key,s){if(Object.hasOwn(tempKeys,key)&&!s.power)return '先打开温控电源。'},
 goal:'3 V 桥源，'+setup+'。'+cal+(task?'随后换热敏，30～'+(old?75:80)+' ℃ 测至少十个温度点，用相邻定标点插值，按 ln(R/Ω) 对 1000/T 拟合求材料常数 B，T 用 K。':'求定标区间两端的平均电流变化率绝对值。')+'定标记 0，热敏记 1。按表针方向记录带符号电流，定标与测温保持极性一致。'+(task?'结束关加热、释放 B/G 并提起探头。':''),
 theory:'平衡时 Rx = 比率 × Rs。非平衡时用标准箱绘制 I–R 曲线，保持量程及极性，用相邻两点线性插值。T = t + 273.15，ln(R/Ω) = ln(A/Ω) + B/T。类型 0 记录 Ω，类型 1 记录 ℃。',
 holdForEntry:true,limitations:'内阻、NTC 参数和加热速率按视频趋势近似，升温已加速，测温与热敏同温。模拟提起探头时停止加热。温控按键简化为 ▲ ▼ 调整整度、S 确认，侧栏设温直接生效，B/G 按下即锁定。'+(old?'中柱可切 500 μA，1000 μA 为另一独立表路近似。':'中柱封堵。'),
 initial:{temp:ambient,pendingTemp:null,tempBlink:0},
 ports:{j:'外接 G 上',h:'外接 G 下',n:'微安表负',m:'1000 μA',...old?{m5:'500 μA'}:{},x:'Rx 左',y:'Rx 右',r0:'外箱红',r1:'外箱黑',t:'热敏红',u:'热敏黑',e:'热电偶红',f:'热电偶黑'},
 tick(s,dt){
  const editing=s.power&&s.pendingTemp!=null
  const before=s.tempBlink
  if(editing)s.tempBlink=((before||0)+dt)%1
  const h=heating(s)
  const rate=(h?2.4*s.current**2:0)-(s.temp-ambient)*((s.fan||s.lift) ? .12 : .005)
  const t=clamp(s.temp+rate*dt,ambient,h?s.set:90)
  if(Math.abs(t-s.temp)<1e-7)return !!editing&&(before<.7)!==(s.tempBlink<.7)
  s.temp=t;return true
 },
 columns:['类型 0/1','外箱 Ω 或实温 ℃','I / μA'],tolerance:[0,.049,old?2:4],evaluate,
 check(s,o,rows){
  const {c,points,complete,used,enough}=data(rows)
  return [['接外表与标准箱','左侧上、下两柱分别接微安表两端，选择外接；Rx 两柱接外箱。',!!(o.amp&&s.ext&&o.ref||c.length),'j'],
   ['调平并记录','外箱置 '+base+' Ω，3 V，'+setup+'，锁 B、G 后记零点。',c.some(v=>v[0]===base),'k'],
   ['定标曲线',cal+'保持表线极性不变。',complete,'r'],
   ...(task?[['换热敏','释放 G、B。仅将 Rx 两线改接热敏端，再锁 B、G。',!!(o.ntc&&o.amp&&s.G&&s.B||points.length),'t'],
    ['温控取点','设 80 ℃（面板 ▲ ▼ 调整、S 确认，或侧栏直接设温），关风扇，下放探头，取 0.5～1 A。先合 B、G 再加热，首点须不高于 32 ℃。每约 5 ℃ 记录实温和电流，保持原量程和极性。错过首点可关闭加热再通风散热，降温后关闭风扇重测。',enough,'heat'],
    ['收尾散热','关加热，释放 G、B，抬起探头。',used.some(r=>r.v[0]===1)&&!s.heat&&!s.B&&!s.G&&s.lift===1,'lift']]:[])]
 },
 analyze(rows){
  const {c,points,complete,enough}=data(rows)
  if(!task)return {label:'|ΔI/ΔR| / (μA/Ω)',tol:old?.04:.003,result:complete?Math.abs((c[0][1]-c.at(-1)[1])/(c[0][0]-c.at(-1)[0])):null,text:complete?'用首末点电流差除以电阻差取绝对值。曲线中间各段斜率不同。':'请补齐定标范围与中间点。',plot:{x:'R / Ω',y:'I / μA',points:c,line:false}}
  const p=points.map(([t,r])=>[1000/(273.15+t),Math.log(r)]),f=fit(p.map(v=>v[0]),p.map(v=>v[1]))
  return {label:'B / K',tol:20,result:complete&&enough?f.slope*1000:null,text:!complete?'先完成定标。未落在定标范围内的点不参与拟合。':!enough?'需至少十个可插值的温度，覆盖题设起止温度。':'按 1000/T 拟合，B = 1000 × 斜率 = '+(1000*f.slope).toFixed(1)+' K，A = '+Math.exp(f.intercept).toExponential(3)+' Ω，R² = '+(Number.isFinite(f.r2)?f.r2.toFixed(4):'未定义')+'。插值结果 '+points.map(([t,r])=>t+'℃ / '+r.toFixed(1)+'Ω').join('，'),plot:points.length?{x:'1000/T',y:'ln(R/Ω)',points:p,line:true}:{x:'R / Ω',y:'I / μA',points:c,line:false}}
 },
 views:[['实验台',[0,868,935],[0,124,0]],['QJ23',[-108,538,183],[-108,106,151]],['外表与温控',[-106,281,506],[-106,181,-164]],['温槽',[465,460,414],[229,159,-191]]],
 build(k){
  const a=plate(k,-108,151,352,249,105,dark,ivory)
  k.label(a,55,103,1.4,'HZDH    QJ23   型直流电阻电桥',8)
  k.port(a,-150,93,1,'j','',dark,8);k.port(a,-150,60,1,'h','',dark,8)
  k.button(a,-150,26,1,12,12,'ext','',red)
  k.label(a,-133,31,1.4,'外接',5);k.label(a,-133,21,1.4,'内接',5)
  const modeDot=k.cyl(a,-141,21,2.4,1.4,1.4,red,'z')
  dial(k,a,-89,71,79,52,'G',-100,100,(s,o)=>o.ig,'QJ23')
  for(const [x,key,labs] of [[10,'k',['.001','.01','.1','1','10','100','1k']],[95,'volt',['断','3','9','15']]]){
   k.knob(a,x,63,1,16,key)
   labs.forEach((v,i)=>{const t=-2.42+i*4.84/(labs.length-1);k.label(a,x+Math.sin(t)*29,63+Math.cos(t)*29,1.4,v,5)})
   k.label(a,x,29,1.4,key==='k'?'比率':'电源选择  V',6)
  }
  const lamp=k.cyl(a,147,78,3,5,5,red,'z');k.label(a,147,63,1.4,'电源指示',5)
  for(let i=0;i<4;i++){
   const x=-118+i*79
   k.knob(a,x,-15,1,19,'q'+i)
   for(let j=0;j<=10;j++){const t=-2.42+.484*j;k.label(a,x+Math.sin(t)*29,-15+Math.cos(t)*29,1.4,j,5.5)}
   k.label(a,x,-50,1.5,'×'+10**(3-i),7)
  }
  k.button(a,-125,-92,1,15,15,'B','B','#7f8878');k.button(a,-77,-92,1,15,15,'G','G','#7f8878')
  k.knob(a,-25,-91,1,12,'gain','灵敏度');k.knob(a,32,-91,1,12,'zero','调零')
  k.port(a,91,-91,1,'x','Rx',dark,9);k.port(a,136,-91,1,'y','',dark,9)
  const box=boxR(k,236,155,'r','标准电阻箱   Ω')
  const f=k.case(k.root,-108,94,-263,342,172,223,old?'温度传感实验装置':'HZDH    温度传感实验装置  DHW',old?'#91856a':'#334152',ivory)
  const color=old?'#fdb444':'#ff5348'
  k.label(f,-130,35,.4,'测量值',6);k.label(f,-130,4,.4,'设置值',6)
  k.display(f,-78,35,0,65,24,(s,o)=>s.power?o.temp.toFixed(1):'',color,4)
  k.display(f,-78,4,0,65,24,s=>s.power&&(s.pendingTemp==null||s.tempBlink<.7)?(s.pendingTemp??s.set).toFixed(1):'','#f45231',4)
  k.box(f,-28,19,.5,22,60,2,'#313d4b',1)
  Object.entries(tempKeys).forEach(([key,label],i)=>{
   const cap=k.bind(k.group(f,-28,38-19*i,1.5),key)
   k.box(cap,0,0,2,16,15,4,ivory,1)
   k.label(cap,0,0,4.2,label,8,dark)
  })
  k.button(f,-146,-32,0,12,17,'power','电源',red)
  k.display(f,88,36,0,68,25,(s,o)=>s.power?o.heat.toFixed(2):'','#ff5544',4)
  k.knob(f,70,-14,0,11,'current','电流 A')
  const lever=toggle(k,f,130,-15,'heat','加热')
  ;['t','u','e','f'].forEach((id,i)=>k.port(f,-112+i*31+(i>1?12:0),-60,0,id,['热敏','−','热电偶','−'][i],i%2?dark:red,7))
  const b=k.case(k.root,-108,270,-228,194,164,133,'',ivory)
  dial(k,b,0,19,130,99,'μA',(s,o)=>-o.full,(s,o)=>o.full,(s,o)=>o.raw,'西安理工大学')
  k.port(b,-51,-56,0,'n','−',dark,6);k.port(b,51,-56,0,'m','1000 μA',red,6)
  if(old)k.port(b,0,-56,0,'m5','500 μA',red,6)
  else {k.cyl(b,0,-56,3,6,6,'#b2ada3','z');k.label(b,0,-44,.3,'500 μA',5)}
  const z=k.group(k.root,232,0,-191),m=k.mat('#c7c7bf',.81,.25)
  k.box(z,0,9,0,202,18,185,dark,5);k.cyl(z,68,201,0,6,370,m)
  k.cyl(z,-20,77,0,58,118,m);k.cyl(z,-20,136,0,43,1.5,dark)
  const probe=k.group(z,-20,0,0)
  k.cyl(probe,0,140,0,18,82,'#be8742');k.cyl(probe,0,184,0,54,4,m)
  k.cyl(probe,0,231,0,8,91,m);k.cyl(probe,44,271,0,6,109,m,'x')
  k.box(probe,88,271,0,21,24,28,'#786748',4);k.bind(probe,'lift');k.tube(probe,[[0,275,0],[25,291,0],[86,271,0]],3,dark)
  const fan=toggle(k,k.group(z,0,0,82),-79,30,'fan','风扇')
  k.box(z,-79,35,69,26,37,25,dark,2)
  k.box(z,-79,35,82,24,34,1.42,ivory,.6)
  for(const x of [-88,-70])k.screw(z,x,21,82.7,1.25)
  for(let i=0;i<3;i++){
   const x=45+i*40
   k.cyl(f,x,-60,6,9,14,m,'z')
   k.tube(f,[[x,-60,12],[x+38,-81,68],[304,-83,102+i*8],[386,16,34],[408,175,-39-i*2]],3,dark)
  }
  return s=>{modeDot.position.y=s.ext?31:21;box(s);probe.position.y=s.lift?86:-44;fan(s);lever(s);lamp.material=k.mat(s.volt?'#ff5449':'#671b1b')}
 }}
}





