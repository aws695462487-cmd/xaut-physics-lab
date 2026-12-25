import {jitter} from './bench.js'
import {rim,pot,rocker} from './modernFinish.js'
import * as T from 'three'
import {clamp,net} from './physics.js'
import {num,sel,btn,good,unique,reg,crossing,circuit,inspectPairs,lamp,red,blue,dark,green} from './modTools.js'
const wave=[0,365,405,436,546,577],pairs=[['A','a'],['K','k'],['I','i']],g='光路与汞灯',d='测量放大器'
// Quantize the amplifier null to a reachable knob detent on both machines.
const zeroOffset=s=>s.bench?(Math.round(s.zero*10)-115-Math.round(90*jitter(s,320)))/10:s.zero-11.5
const settings=s=>[s.dist,s.stop,s.align].join('/')
const scale=['10⁻⁸','10⁻⁹','10⁻¹⁰','10⁻¹¹','10⁻¹²','10⁻¹³']
// Treat a run of displayed zeros as one interval. Its first sample alone
// cannot establish the sign change or locate the centre of that interval.
function zeroRegion(points){
 const lo=points.findLastIndex(([,i])=>i<0),hi=points.findIndex(([,i])=>i>0)
 if(lo<0||hi<=lo)return {c:null,sparse:false}
 // Include any quantized zero plateau without letting one isolated zero hide a large gap.
 const sparse=points.slice(lo,hi).some(([x],j)=>points[lo+j+1][0]-x>.03+1e-9)
 return {sparse,c:hi===lo+1?crossing([points[lo],points[hi]]):(points[lo+1][0]+points[hi-1][0])/2}
}
function calc(rows,v,t){
 const a=good(rows),sets=[...new Set(a.map(r=>settings(r.s)))]
 const studies=(sets.length?sets:['']).map(id=>{
 const groups=(t?wave.slice(1):[405]).map(w=>{
 const p=unique(a.filter(r=>settings(r.s)===id&&r.v[0]===w).map(r=>r.v.slice(1)),0)
 const {c,sparse}=zeroRegion(p),near=p.filter(([x])=>c!==null&&Math.abs(x-c)<=.15+1e-10)
 const n=near.filter(q=>q[1]<0).length,m=near.filter(q=>q[1]>0).length
 return {w,p,c,n,m,sparse,ok:!sparse&&c!==null&&n>=(v?3:7)&&m>=3&&near.length>=10}
 })
 return {id,groups,score:groups.reduce((s,q)=>s+100*Number(q.ok)+Math.min(10,q.p.length),0)}
 }).sort((a,b)=>b.score-a.score)
 const {groups,id}=studies[0],points=groups.filter(q=>q.ok).map(q=>[2997.92458/q.w,-q.c])
 const {slope,intercept,r2}=reg(points),h=16.02176634*slope
 return {groups,id,plot:t&&points.length>=2?{points,line:true,x:'ν / 10¹⁴ Hz',y:'Us / V'}:{points:groups.find(g=>g.p.length&&!g.ok)?.p||groups.find(g=>g.p.length)?.p||[],x:'U / V',y:'I / 10⁻¹³ A'},
 label:t?'普朗克常量 / (10⁻³⁴ J·s)':'遏止电压大小 / V',tol:t?.05:.004,result:t?points.length===5?h:null:groups[0].ok?-groups[0].c:null,
 text:(sets.length>1?'光路设置发生变化，按同一距离/光阑/偏心量分组，取完成度最高的 '+id+'。\n':'')+groups.map(q=>q.w+' nm · 近零负 '+q.n+'，正 '+q.m+(q.sparse?'，过零区间太宽，按约 0.01 V 补点':q.c===null?'，尚未包住零点':'，U₀ ≈ '+q.c.toFixed(4)+' V')+(q.ok?' ✓':'')).join('\n')+(points.length===5?'\nUs = '+slope.toFixed(5)+' × (ν/10¹⁴ Hz) '+intercept.toFixed(4)+' V，R² = '+r2.toFixed(5)+'，h ≈ '+h.toFixed(3)+' × 10⁻³⁴ J·s':'')}
}
export default function make(v=0,t=0,profile=''){
 const yellow=profile==='yellow',selected=yellow?577:405
 const targets=[-1.5,-1,-.5,0,.5,1,1.5]
 function scan(rows){
  const bySetup=new Map()
  for(const r of good(rows)){
   const id=settings(r.s)
   if(!bySetup.has(id))bySetup.set(id,new Map())
   const u=targets.find(b=>Math.abs(b-r.v[1])<.005)
   if(u!=null)bySetup.get(id).set(u,r.v[2])
  }
  const best=[...bySetup.values()].sort((a,b)=>b.size-a.size)[0]||new Map()
  const points=targets.filter(q=>best.has(q)).map(q=>[q,best.get(q)])
  return {text:'577 nm 伏安特性 · 同一光路已记录 '+points.length+' / 7 点。按电压从小到大作图。',label:'U = 1.5 V 时光电流 / μA',result:points.length===7?best.get(1.5):null,tol:1e-9,plot:{x:'U / V',y:'I / μA',points,line:true}}
 }
 const controls={power:sel('主机电源',d,['关','开']),lamp:sel('汞灯电源',g,['关','开']),wave:sel('滤光轮',g,['0 · 挡光',...wave.slice(1).map(w=>w+' nm')]),stop:sel('光阑',g,['关闭','1','2','3','4'],4),dist:num('管灯间距',g,160,400,1,'mm',260),align:num('横向偏心',g,-12,12,.5,'mm'),range:sel('电流倍率 / A',d,scale,3),span:sel('电压量程',d,['−2 至 30 V','±2 V']),zero:num('调零旋钮',d,-100,100,.1,'格',34,.5),...v?{coarse:num('电压粗调',d,-2,30,.01,'V',0,.03),fine:num('电压微调',d,-.1,.1,.001,'V')}:{test:sel('状态',d,['测试','调零']),volts:num('电压设定',d,-2,30,.001,'V',0,.01),up:btn('▲ 增压',d),down:btn('▼ 减压',d)}}
 function evaluate(s){
 const issues=[],w=wave[s.wave],{ok,connected,crossed}=inspectPairs(s,pairs),light=s.lamp&&!s.cool&&s.warm>=5
 const reversed=crossed.length===2&&circuit(s,[['A','k'],['K','a'],['I','i']])
 const short=crossed.length>0&&net(s,'A','K')
 const flux=s.lamp&&!s.cool&&w&&s.stop?(s.stop/4)**2*(260/s.dist)**2*Math.max(0,1-(s.align/7)**2)*Math.min(1,s.warm/5):0
 const raw=v?s.coarse+s.fine:s.volts,u=short?0:+raw.toFixed(s.span?3:1),over=u< -2||u>(s.span?2:30)
 // DH has only ~63 mV of headroom below its 365 nm zero on the ±2 V range.
 const work=(v?1.46:1.745)+(v?.024:.06)*jitter(s,321)
 const e=(reversed?-u:u)+(w?1239.842/w:0)-work
 const photo=flux*(v?360:1500)*(e<0?e/(1-4*e):e*(1+2.5*e)/(1+.07*e*e))
 const ia=zeroOffset(s)+(s.test||!ok&&!reversed?0:photo)+(s.power&&s.age<2?5*(2-s.age):0)
 const factor=10**(5-s.range),n=+(ia/factor).toFixed(v?1:0),sat=Math.abs(n)>(v?199.9:1999)
 const err=x=>v?(x<0?'-1   ':'1   '):'9999',U=over?err(u):u.toFixed(s.span?3:1),I=sat?err(n):n.toFixed(v?1:0)
 if(short)issues.push('A、K 电压输出短接，模拟保护将输出降为 0 V。关机拆除跨接线。')
 else if(reversed)issues.push('A、K 反接，管内实际偏压与面板符号相反。关机后将两端接回同名插孔。')
 else if(crossed.length)issues.push('接收电路混接，微电流信号未送入测量端。关机后分别核对 A、K 与 I。')
 else if(!ok)issues.push(pairs.filter((_,i)=>!connected[i]).map(([id])=>id).join('、')+' 断路，电流窗只剩本底。关机后检查同名接线。')
 if(!s.power)issues.push('测量仪电源未开。')
 if(!s.lamp)issues.push('汞灯熄灭。')
 if(s.cool)issues.push('汞灯冷却中，避免频繁开关。')
 else if(s.lamp&&!light)issues.push('待汞灯预热，光电流尚不稳定。')
 if(!t&&w&&w!==selected)issues.push('本题指定 '+selected+' nm 滤片。')
 if(!w)issues.push('0 位挡光，仅能测本底。')
 if(!s.stop)issues.push('光阑关闭，滤片透光也无法产生光电流。')
 if(Math.abs(s.align)>=7)issues.push('光束偏离通光孔，调横向偏心使光路对中。')
 if(s.test)issues.push('调零状态断开光电信号，调好后返回测试。')
 if(over||sat)issues.push((over?'电压':'电流')+'超量程。'+(v?'前导 1 表示溢出。':'连续 9 表示溢出。')+'调整偏压或换量程。')
 if(!s.span)issues.push('粗档分辨率 0.1 V，切换至 ±2 V 精测。')
 if(!yellow&&s.range!==5)issues.push('当前电流档为 '+scale[s.range]+' A，过零测量需用 10⁻¹³ A 档重新调零。')
 if(!yellow&&ok&&w&&s.power&&!s.test&&u>=0)issues.push('当前未施加反向偏压。减小电压，寻找负偏压下电流变号的位置。')
 if(!s.ready)issues.push(s.age<2?'放大器尚未稳定。':'尚未完成本底调零。')
 return {readings:[['电压',s.power?U+' V':'—'],['电流',s.power?I+' × '+scale[s.range]+' A':'—'],['放大器',s.age<2?'未稳':s.ready?'已调零':'待调零'],['汞灯',s.cool?'冷却 '+Math.ceil(s.cool)+' s':s.lamp?light?'稳定':Math.floor(s.warm*20)+'%':'关'],['滤光轮',w?w+' nm':'挡光']],issues,U,I,flux,values:[w||null,s.power&&!over?u:null,s.power&&!sat?(yellow?+(n*factor*1e-7).toPrecision(9):n*factor):null],valid:!!((t||w===selected)&&s.ready&&ok&&s.power&&light&&flux&&!s.test&&!over&&!sat&&s.span&&(yellow||s.range===5&&u<0))}
 }
 return {variants:['XD-P3 · 绿字按键式','DH-GD-1 · 红字旋钮式'],tasks:[selected+' nm 伏安曲线','五色光测普朗克常量'],
 goal:yellow?'选 577 nm 滤片，保持光路不变，按卷面给出的七个电压测量。电流换算为 μA。':(t?'依次测 365、405、436、546、577 nm 遏止电压，拟合 h。c = 2.99792458×10⁸ m/s，e = 1.602176634×10⁻¹⁹ C。':'用 405 nm 紫光测伏安曲线，求遏止电压。')+'固定光路，用 10⁻¹³ A 档，每色在过零前后 0.15 V 内取至少 10 点，'+(v?'正负各至少 3 点。':'至少 7 负、3 正。'),
 theory:'负偏压抑制光电子。异号点间 U₀ ≈ U₁ − I₁(U₂−U₁)/(I₂−I₁)，Us = |U₀|。ν = c/λ，c = 2.99792458×10⁸ m/s。eUs = hν − W。横轴 ν/10¹⁴ Hz 时，h = e × 斜率 /10¹⁴，e = 1.602176634×10⁻¹⁹ C。理想遏止电压取决于频率及阴极材料，光强影响光电流。',
 limitations:'参考实拍 415、419、420 及两版演示。回忆卷的 402 nm 在此取常用汞线 405 nm，滤轮标称及两管有效逸出功部分推定。光阑用档位，导轨为等效距离。滤片反光用示意色标出通光状态，365 nm 紫外线不可见。本练习要求从最近负电流点到最近正电流点之间，相邻采样电压间隔均不超过 0.03 V。预热 5 分钟压缩至 5 秒，冷却压缩至 3 秒。经验伏安曲线包含反向本底，未模拟光谱展宽。',
 onBench(s){s.zero=Math.round(400+150*jitter(s,322))/10;s.dist=Math.round(260+28*jitter(s,323))},
 wireColor:id=>id.toLowerCase()==='a'?red:dark,
 controls,ports:{A:'主机 A',a:'接收 A',K:'主机 K',k:'接收 K',I:'主机 I',i:'接收 I'},initial:{wires:pairs,age:0,warm:0,cool:0,ready:false},
 clickControl(s,h){if(!v&&h.key==='range')return (s.range+1)%scale.length},
 feedback(k,s){
  if(k==='lamp'&&!s.lamp&&s.cool>0)return '汞灯冷却中，约 '+Math.ceil(s.cool)+' 秒后可重新启动。'
 },
 change(s,key){
 if(key==='lamp'&&s.lamp&&s.cool>0)s.lamp=0
 if(key==='lamp'&&!s.lamp){s.cool=s.warm>0?3:s.cool;s.warm=0}
 if(key==='up'||key==='down')s.volts=+clamp(s.volts+(key==='up'?1:-1)*(s.span?.001:.1),-2,30).toFixed(3)
 if(['power','wires',...(yellow?[]:['range']),'zero'].includes(key))s.ready=false
 if(key==='power')s.age=0
 },
 tick(s,dt){
 const old=[s.age,s.warm,s.cool,s.ready].join()
 if(s.power)s.age=Math.min(2,s.age+dt)
 if(s.cool)s.cool=Math.max(0,s.cool-dt)
 else if(s.lamp)s.warm=Math.min(5,s.warm+dt)
 if(!s.ready&&s.power&&s.age>=2&&s.range===5&&circuit(s,pairs)&&Math.abs(zeroOffset(s))<(v?.05:.5)&&(v?!s.wave&&s.span&&s.coarse+s.fine>=-2&&s.coarse+s.fine<=-1.95:s.test))s.ready=true
 return old!==[s.age,s.warm,s.cool,s.ready].join()
 },evaluate,columns:['λ / nm','U / V',yellow?'I / μA':'I / 10⁻¹³ A'],analyze:r=>yellow?scan(r):calc(r,v,t),
 check(s,o,r){
 if(yellow)return [['接线与预热','检查 A、K、I 以及汞灯。',!!s.power&&s.warm>=5&&circuit(s,pairs),'lamp'],['本底调零','先在 10⁻¹³ A 档调零。',s.ready,'zero'],['黄光测量','选 577 nm 及 ±2 V，注意电流倍率。',!!o.valid,'wave'],['伏安曲线','固定光路，记录七组电压和电流。',scan(r).result!=null,'wave']]
 const {groups,id}=calc(r,v,t)
 const precision=o.valid&&(!id||settings(s)===id)
 return [['接线与预热','检查背面 A、K、I 对接，开主机和汞灯，等预热完成。',!!s.power&&s.warm>=5&&circuit(s,pairs),'lamp'],['本底调零',v?'电流档旋至 10⁻¹³，选 ±2 V，滤轮置 0，粗调约 −2 V 后旋调零钮使右表为 0.0。':'选 10⁻¹³ A 档，按调零键，旋调零钮使左表为 0。',s.ready,'zero'],['精测状态','测试态，电压 ±2 V，选通目标光，调负偏压至电流可读。'+(id?'保持原距离/光阑/偏心量 '+id+'。':'建议光阑 4 档，距离和偏心量保持不变。'),precision,'wave'],...groups.map(q=>[q.w+' nm · 负 '+q.n+' 正 '+q.m,q.sparse?'过零处相邻电压相差超过 0.03 V。在最靠近零的正负电流点之间每隔约 0.01 V 补测。':'电流为正则减压，为负则加压。先大步找零，再每次改约 0.01 V 取点，保留正负号。',q.ok,s.wave===wave.indexOf(q.w)?v?'fine':'volts':'wave'])]},
 views:[['实验台',[70,452,1120],[0,88,-4]],['电表',[-211,98,705],[-211,75,175]],['滤光轮',[130,297,12],[70,140,-142]],['导轨',[159,438,549],[153,97,-127]],['背面接线',[-336,354,-720],[-189,84,-136]]],build:k=>build(k,v)}
}
function build(k,v){
 const lamps=[],p=k.case(k.root,-211,75,153,360,134,236,'',v?'#495c70':'#cecec6',v?'#e5e1d9':'#dadad1')
 const band='#213848'
 if(v)rim(k,p,360,134,'#44586b',9,9)
 k.label(p,-139,46,.45,v?'HZDH':'XD-P3',9,red)
 k.label(p,-56,46,.45,'普朗克常数测试仪 '+(v?'DH-GD-1':''),8)
 if(v)k.label(p,116,46,.45,'杭州大华仪器制造有限公司',5.6)
 k.box(p,0,38,.22,340,.64,.32,v?'#65717c':red)
 const [x,y]=v?[-69,35]:[61,-41]
 for(const [X,key] of [[x,'U'],[y,'I']]){
  if(v){
   k.texture(p,X,16,.45,64,38,(c,w,h)=>{
    c.fillStyle=band;c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h*.76)
    c.quadraticCurveTo(w/2,h*1.24,0,h*.76);c.fill()
   },320)
  }else{
   k.box(p,X,15,.32,82,34,.44,dark);k.box(p,X,15,.6,81,33,.36,'#e1dfd1')
  }
  const display=k.display(p,X,19,.86,55,20,(s,o)=>s.power?o[key]:'',v?'#ff453b':green,5)
  if(v)display.children.at(-1).material.color.set('#ffbdb4')
  k.label(p,v?X:X+34,v?3:18,.98,key==='U'?'V':'A',6.3,v?'#ebece5':dark)
 }
 if(v){
  k.box(p,0,-42,.18,341,32,.32,band)
  function legend(x,y,text,w){
   k.box(p,x,y,.52,w,7.6,.3,dark)
   k.box(p,x,y,.7,w-.8,6.9,.2,'#d9d7d0')
   k.label(p,x,y,.9,text,4.8,dark,w-1.5)
  }
  for(const [x,key,lo,hi] of [[-90,'coarse',-2,30],[-46,'fine',-.1,.1],[35,'zero',-100,100]]){
   const rot=pot(k,p,x,-25,.5,7.5,key,'#201f1d',1.95,'#2a2927')
   lamps.push(s=>rot(s[key],lo,hi))
  }
  legend(-90,-10,'粗 调',17);legend(-46,-10,'细 调',17)
  legend(-68,-41,'电 压 调 节',42);legend(35,-41,'电 流 调 零',41)
  for(const [y,key,names] of [[22,'span',['−2～30','−2～2']],[-24,'power',['开','关']]]){
   const a=k.bind(k.group(p,-145,y,0),key)
   k.cyl(a,0,0,1.2,6.2,2.4,k.mat('#918774',.75,.26),'z')
   const cap=k.cyl(a,0,0,6,5.2,10,'#c2bcb1','z')
   lamps.push(s=>{cap.position.z=(key==='span'?!s[key]:s[key])?1.5:6})
   for(let j=0;j<2;j++){
    const Y=y+3-6*j
    k.box(p,-132,Y,.5,5,.85,.4,dark);k.box(p,-132,Y+1,.45,2.3,j?2.6:1.35,.5,dark)
    k.label(p,-121,Y,.65,names[j],4.4,j&&key==='power'?'#e2e0d8':dark)
   }
   legend(-145,y-15,key==='span'?'电 压':'电 源',25)
  }
  const rot=pot(k,p,117,0,.4,13,'range','#1c1c20',1.25,'#757476')
  lamps.push(s=>rot(s.range,0,5,1.58))
  for(let i=0;i<6;i++){
   const a=1.58-3.16*i/5
   k.label(p,117-28*Math.sin(a),28*Math.cos(a),.55,scale[i],5.4)
  }
  legend(117,-21,'电 流 量 程',48)
 }else{
  for(let i=0;i<6;i++){
   const y=-12+i*8
   k.box(p,-141,y,.38,25,7.6,.65,'#2a2c30')
   k.label(p,-141,y,.85,scale[i],5,'#e6e6d9')
   lamps.push(lamp(k,p,-160,y,s=>s.power&&s.range===i,'#ff3022',1.7))
  }
  const rot=pot(k,p,-77,-33,.5,7,'zero',dark,1.5)
  lamps.push(s=>rot(s.zero,-100,100),rocker(k,p,136,-29,0,'power',false,true))
  k.label(p,-77,-18,.45,'调零',5.5)
  for(const [x,y,key,name] of [[-115,2,'range','量程'],[-32,-30,'test','调零'],[31,-30,'span','±2 V'],[73,-23,'up','▲'],[73,-40,'down','▼']]){
   const a=k.bind(k.group(p,x,y,.35),key)
   k.cyl(a,0,0,1,6.5,2,'#6d6e77','z')
   k.cyl(a,0,0,2.1,5.7,2.5,blue,'z')
   k.label(a,0,0,3.49,name,4.5,'white')
   if(['span','test'].includes(key)){
    lamps.push(lamp(k,p,x+11,y,s=>s.power&&s[key],'#ff4935',1.74),lamp(k,p,x+11,y-9,s=>s.power&&!s[key],'#ff4935',1.74))
    k.label(p,x+23,y,.4,name,4.5);k.label(p,x+23,y-9,.4,key==='span'?'−2~30':'测试',4.5)
   }
  }
  k.label(p,42,-55,.4,'四川现代高校教仪研制中心',5.4)
 }
 const rear=k.group(k.root,-211,77,35);rear.rotation.y=Math.PI
 k.label(rear,-9,21,.5,'电 压 输 出',5)
 k.label(rear,47,21,.5,'光电流输入',5)
 k.box(rear,-59,1,.45,38,28,.8,'#d2d3d1')
 k.label(rear,-59,7,1,v?'DH-GD-1':'XD-P3',5)
 k.label(rear,-59,-5,1,'普朗克常数测试仪',4)
 const base=k.group(k.root,153,0,-143)
 k.box(base,0,19,0,594,36,160,dark,3)
 for(let z of [-46,46])k.box(base,0,37,z,572,1,5,'#16171b')
 k.texture(base,0,20,80.4,580,24,(c,w,h)=>{
  c.scale(w/580,h/24);c.translate(140,0);c.fillStyle='#e5dfd3';c.fillRect(-140,0,580,24)
  for(let i=-5;i<42;i++){c.fillStyle=i%2?'#dc7832':v?'#246fa3':'#c8c6b8';c.fillRect(i*10,0,10.15,24)}
  c.fillStyle='#181b1d';c.font='bold 5px Arial';c.textAlign='center'
  for(let i=0;i<=410;i++){
   c.fillRect(i,0,.24,i%10===0?10:i%5===0?6:3)
   if(i%50===0)c.fillText(i,i,18)
  }
  c.font='6px Arial';c.fillText('mm',429,15)
  c.font='bold 9px Arial';c.fillText(v?'HZDH':'XD-P3',-95,16)
 },2552)
 function housing(x,key){
  const a=k.group(base,x,0,0)
  const slide=k.bind(k.group(a),key)
  k.box(slide,0,40,0,92,5,136,'#343438',1)
  k.box(slide,0,40,73,4,4,15,'#949597')
  k.box(slide,0,39,80,.85,4.2,2,'#e22f14')
  k.box(a,0,120,0,86,156,125,'#1e1e22',2)
  k.box(a,0,198,0,87,3,126,'#28282c',1)
  for(let i of [-1,1])for(let j of [-1,1])k.screw(a,i*35,119+j*67,-63.3)
  return a
 }
 const tube=housing(-150,'align'),src=housing(150,'dist'),back=k.group(tube,0,125,-63);back.rotation.y=Math.PI
 pairs.forEach(([a,b],i)=>{
  const col=[red,dark,'#aba89f'][i]
  k.port(rear,[-22,6,47][i],0,0,a,a,col);k.port(back,[18,-18,0][i],i===2?23:-14,0,b,a,col)
 })
 for(let i=0;i<5;i++){
  k.box(src,0,74+i*11,62.7,58,6,6,'#303034',2.8)
  k.box(src,0,72+i*11,64.3,54,2,2.8,'#101014',.8)
 }
 const vents=k.group(src,0,199.6,0);vents.rotation.x=-Math.PI/2
 k.texture(vents,0,0,0,66,66,(c,w,h)=>{
  c.scale(w/66,h/66);c.translate(33,33)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<=5){
   c.beginPath();c.arc(i*10,j*10,2.55,0,Math.PI*2);c.fillStyle='#55545a';c.fill()
   c.beginPath();c.arc(i*10,j*10+.42,2.25,0,Math.PI*2);c.fillStyle='#08090c';c.fill()
  }
 },288)
 k.cyl(src,-56,143,0,19,26,dark,'x')
 k.cyl(src,0,74,-67,6,14,'#3c3f40','z')
 k.cyl(src,-64,143,0,20,5,'#343437','x')
 const bulb=k.cyl(src,-70,143,0,11,2,'#333439','x');bulb.material=bulb.material.clone()
 const supply=k.group(base,-60,0,214)
 k.box(supply,0,42,0,179,82,128,dark,3)
 const top=k.group(supply,0,84,0);top.rotation.x=-Math.PI/2
 if(v)k.label(top,46,34,.5,'HZDH',11,'white')
 k.label(top,0,2,.5,'汞 灯 电 源',13,'white')
 if(v)k.label(top,7,-27,.5,'杭州大华仪器制造有限公司',5.4,'white')
 lamps.push(rocker(k,top,-62,13,0,'lamp',false))
 k.label(top,-62,-5,.6,'开',6,'white');k.label(top,-62,31,.6,'关',6,'white')
 const cord=k.group(base),cables=[]
 for(let j=0;j<38;j++)cables.push(k.cyl(cord,0,0,0,2.8,1,dark,'z',10))
 let prevDist=-1
 function cable(dist){
 if(dist===prevDist)return
 prevDist=dist
 const points=new T.CatmullRomCurve3([[30,41,214],[153,12,207],[285,9,144],[337,8,80],[340,9,-72],[287,13,-113],[dist-125,23,-115],[dist-150,74,-72]].map(p=>new T.Vector3(...p))).getPoints(38)
 cables.forEach((c,j)=>{c.position.lerpVectors(points[j],points[j+1],.5);c.scale.y=points[j].distanceTo(points[j+1])+1.2;c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),points[j+1].clone().sub(points[j]).normalize())})
 }
 k.cyl(tube,52,119,0,42,18,dark,'x')
 const di=k.bind(k.group(tube,65,119,0),'stop'),wheel=k.bind(k.group(tube,76,119,0),'wave')
 function grip(group,r,d,col){
  const geo=new T.CylinderGeometry(r,r,d,192,1,false)
  const attr=geo.attributes.position
  for(let i=0;i<386;i++){
   const scale=(i%193)%2===0?1:.988
   attr.setX(i,attr.getX(i)*scale);attr.setZ(i,attr.getZ(i)*scale)
  }
  geo.computeVertexNormals()
  const m=new T.Mesh(geo,k.mat(col,.42,.52));m.rotation.z=-Math.PI/2;m.castShadow=true;group.add(m)
 }
 grip(di,43,9,'#666761');grip(wheel,43,11,'#333335')
 k.cyl(wheel,5.5,0,0,42,.5,'#27272a','x')
 k.cyl(wheel,6.1,0,0,9,1.4,'#111215','x')
 k.cyl(wheel,7,0,0,6,3,k.mat('#c9bfa3',.8,.21),'x',6)
 const stud=k.ball(wheel,8,0,0,4.5,k.mat('#c8bfab',.84,.16));stud.scale.x=.67
 const colors=['#141417','#533879','#6740a1','#365991','#227044','#8c6a1b']
 const lenses=[]
 for(let i=0;i<6;i++){
  const q=k.group(wheel);q.rotation.x=i*Math.PI/3
  k.cyl(q,6,24,0,10.8,1.5,'#101015','x')
  const mat=k.mat(colors[i],.58,.21).clone()
  k.cyl(q,6.75,24,0,8.3,.35,mat,'x')
  lenses.push(mat)
  const side=k.group(q,7,37,0);side.rotation.y=Math.PI/2;k.label(side,0,0,.1,i?wave[i]+' nm':'0',4.2,'#ede9de')
  const top=k.group(q,0,43.2,0);top.rotation.x=-Math.PI/2;top.rotation.z=-Math.PI/2
  k.box(top,0,0,0,28,7,.25,'#27262d')
  k.label(top,0,0,.2,i?wave[i]+' nm':'0',4.7,'#ede9de')
 }
 for(let i=0;i<5;i++){
  const q=k.group(di);q.rotation.x=i*Math.PI*2/5
  const side=k.group(q,0,43.2,0);side.rotation.x=-Math.PI/2;side.rotation.z=-Math.PI/2
  k.box(side,0,0,0,12,8,.25,'#434344')
  k.label(side,0,0,.2,'Φ'+i,4.7,'white')
 }
 k.box(tube,51,161,0,17,.7,.9,'#eeeadd')
 const glow=new T.PointLight('#b4cfff',0,160);src.add(glow);glow.position.set(-75,143,0)
 return (s,o)=>{
  cable(s.dist);glow.intensity=s.warm*230
  for(const f of lamps)f(s,o)
  wheel.rotation.x=-s.wave*Math.PI/3;di.rotation.x=-s.stop*Math.PI*2/5
  tube.position.z=s.align;src.position.x=s.dist-150
  bulb.material.emissive.set('#c2deff').multiplyScalar(s.warm*.46)
  for(let i=1;i<6;i++)lenses[i].emissive.set(colors[i]).multiplyScalar(i===s.wave?Math.min(1.5,o.flux)*3:0)
 }
}
