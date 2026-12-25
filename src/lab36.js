import {jitter} from './bench.js'
import {rim,pot,ticks,meterLine,latch,rocker} from './modernFinish.js'
import * as T from 'three'
import {clamp} from './physics.js'
import {num,sel,good,unique,reg,crossing,circuit,inspectPairs,red,dark,green} from './modTools.js'
const F=[.65,.7,.75,.8],K=[1840,1900,1970,2030],B=.0102,R=.005,bk=8.617333e-5
const pairs=[['f','F'],['n','N'],['a','A'],['s','S'],['g','G']]
function temp(f){
 const i=clamp(Math.floor((f-.65)*20),0,2)
 return Math.max(290,K[i]+(K[i+1]-K[i])*(f-F[i])*20)
}
function branches(s){
 const {ok,connected,crossed}=inspectPairs(s,pairs)
 const on=s.power&&!crossed.length
 const heater=on&&connected[0]&&connected[1],anode=on&&connected[1]&&connected[2],coil=on&&connected[3]&&connected[4]
 return {on,ok,connected,crossed,anode,f:heater?s.f:0,u:on?s.u:0,i:coil&&s.mode?s.i:0}
}
function evaluate(s){
 const issues=[],{on,ok,connected,crossed,anode,f,u,i}=branches(s),T=temp(s.heat)
 // Shift the actual Richardson slope and the reference emission together.
 const delta=.06*jitter(s,360)
 const I0=226*(T/1970)**2*Math.exp(4.5/bk*(1/1970-1/T)-delta/(bk*T))
 const cap=171*u**1.5
 const emission=I0*Math.exp(.021*Math.sqrt(u)*1970/T)
 const sat=anode?Math.min(cap,emission):0
 const ic=Math.sqrt(8*u/1.759e11)/(B*R)
 // Change the spread of the cutoff, holding the quarter-height crossing at ic.
 const width=.135+.014*jitter(s,361)
 const a=Math.round(sat*(s.coil?1:ic?Math.exp(-Math.log(4)*(Math.max(0,i/ic-(1-width))/width)**2):0))
 if(s.coil)issues.push('线圈移开，电子管不在磁场中。断电后将线圈放回原位再测。')
 if(crossed.length)issues.push('不同支路混接，模拟保护切断输出。关机后核对管座和电源同名端。')
 else if(!ok){
  if(!connected[0]||!connected[1])issues.push('灯丝或阴极回路断开，IF 归零。断电检查 F、K 两端。')
  if(!connected[2])issues.push('阳极回路断开，UA 仍显示电源电压，但 IA 为零。断电检查 A 端。')
  if(!connected[3]||!connected[4])issues.push('励磁回路断开，IS 为零，阳极电流不会随励磁旋钮变化。断电检查 S+ 和 S−。')
 }
 if(s.coilBlocked)issues.push('通电时线圈位置已锁定。先关闭右下角电源，再移动线圈。')
 if(!s.power)issues.push('右侧船形电源尚未打开。')
 if(on&&!f&&s.heat===0)issues.push('灯丝无电流，阴极不发射。')
 if(Math.abs(f-s.heat)>.0001)issues.push('灯丝温度变化中，等待阳极电流稳定。')
 if(!u)issues.push('阳极未加正压。')
 if(!s.mode&&s.i)issues.push('红钮弹起，励磁旋钮与线圈断开。')
 if(cap<emission&&u&&!s.mode)issues.push('空间电荷限制，不能用于零场外推。')
 if(a>1999)issues.push('阳极电流超量程，降低灯丝电流。')
 const v=[f,u,i,a],d=[f.toFixed(3),u.toFixed(1).padStart(4,'0'),i.toFixed(3),a>1999?'1   ':String(a).padStart(4,'0')]
 return {issues,values:s.power?v:[null,null,null,null],d,valid:!!(!s.coil&&ok&&on&&f&&u&&(s.mode||cap>=emission)&&Math.abs(f-s.heat)<=.0001&&a<=1999),readings:['灯丝 IF','阳极 UA','励磁 IS','阳极 IA'].map((x,j)=>[x,s.power?d[j]+[' A',' V',' A',' μA'][j]:'—'])}
}
function calc(rows,t,targetF=.72){
 const a=good(rows).filter(r=>r.s.mode===+!!t).map(r=>r.v)
 if(!t){
 const groups=F.map((f,j)=>{
 const data=unique(a.filter(v=>v[0]===f&&v[1]>=4&&v[3]>0),1),p=data.map(v=>[Math.sqrt(v[1]),Math.log10(v[3])])
 const b=reg(p).intercept
 return {x:f,n:p.length,p,b,y:[1000/K[j],b-2*Math.log10(K[j])],ok:p.length>=4&&p.at(-1)[0]-p[0][0]>=1.9}
 })
 const points=groups.filter(g=>g.ok).map(g=>g.y),m=reg(points).slope
 return {groups,plot:points.length>=2?{points,line:true,x:'1000 K/T',y:'lg(I₀/T²)'}:{points:groups.find(g=>g.p.length&&!g.ok)?.p||groups.find(g=>g.p.length)?.p||[],line:true,x:'√UA / √V',y:'lg IA（μA）'},result:points.length===4?-m*1000*bk*Math.LN10:null,label:'钨丝逸出功 / eV',tol:.07,
 text:groups.map(g=>g.x.toFixed(3)+' A · '+g.n+' 点 '+(Number.isFinite(g.b)?'lg I₀ = '+g.b.toFixed(4)+'，I₀ = '+(10**g.b).toFixed(2)+' μA':'')+(g.ok?'':'，补测 ≥4 V 并拉开间距')).join('\n')+(points.length===4?'\n二次拟合斜率 '+m.toFixed(4)+'，W = '+(-m*1000*bk*Math.LN10).toFixed(3)+' eV':'')}
 }
 const groups=(t===1?[5]:[5,4,3,2,1]).map(x=>{
 const p=unique(a.filter(v=>v[1]===x&&v[0]===targetF),2).map(v=>v.slice(2))
 const y=p[0]?.[0]===0?p[0][1]:null,c=y?crossing(p,y/4):null
 const left=p.findLast(q=>q[1]>=y/4),right=p.find(q=>q[1]<=y/4)
 const gap=c!==null&&left&&right?right[0]-left[0]:0
 const sparse=gap>c*.1+1e-9
 return {x,n:p.length,p,c,y,sparse,gap,ok:c!==null&&!sparse&&p.length>=(t===1?8:10)&&p.filter(v=>v[1]<y*.97&&v[1]>y*.25).length>=3&&p.some(v=>v[1]<y*.25)}
 })
 const points=groups.filter(g=>g.ok).map(g=>[g.c**2,g.x])
 const m=reg(points).slope,res=8*m/(B*R)**2/1e11
 return {groups,plot:t===1||points.length<2?{points:groups.find(g=>g.n&&!g.ok)?.p||groups.find(g=>g.n)?.p||[],x:'IS / A',y:'IA / μA'}:{points,line:true,x:'Ic² / A²',y:'UA / V'},result:t===1?(groups[0].ok?groups[0].c:null):points.length===5?res:null,label:t===1?'临界励磁电流 / A':'荷质比大小 / (10¹¹ C/kg)',tol:t===1?.003:.03,
 text:groups.map(g=>g.x+' V · '+g.n+' 点 '+(g.y?'平台 '+g.y+' μA，¼ = '+g.y/4+' μA':'缺 IS=0 的平台点')+(g.sparse?'，¼ 两侧相隔 '+g.gap.toFixed(3)+' A，间距过大，需加密':g.c?'，Ic ≈ '+g.c.toFixed(4)+' A':'，未跨过 ¼')+(g.ok?'':'，待补点')).join('\n')+(points.length===5?'\n斜率 '+m.toFixed(3)+' V/A²，|e|/m = '+res.toFixed(3)+' × 10¹¹ C/kg':'')}
}
export default function make(v=0,t=0,profile=''){
 const targetF=profile==='magnet'?.75:.72
 const g='LB-MEP · 面板'
 return {variants:['LB-MEP 金属电子综合实验仪'],tasks:['钨丝逸出功','磁控法 · 单条曲线','磁控法 · 电子荷质比'],
 goal:t?'固定 IF = '+targetF.toFixed(3)+' A，'+(t===1?'UA = 5 V 取至少 8 点，求临界励磁电流。':'UA 依次为 5、4、3、2、1 V，每组至少 10 点，求电子荷质比。')+'含零励磁、平台 97% 至 25% 之间至少三点和低于平台 ¼ 的尾段。按 ¼ 平台电流插值，跨越该值的两点间距不超过估计 Ic 的 10%。R = 5.00 mm，β = 0.0102 T/A。':'IF 取 0.650、0.700、0.750、0.800 A，对应 1840、1900、1970、2030 K。kB = 8.617333×10⁻⁵ eV/K。各测至少四组近饱和数据，UA ≥ 4 V，√UA 跨度至少 1.9，外推求钨丝逸出功。',
 theory:t?'固定温度及阳极电压，磁场使电子轨迹弯曲。以 IS=0 的 IA 为平台，取降至平台 ¼ 的 IS 为 Ic，相邻点线性插值。模拟管 R=5.00 mm，B=βIS，β=0.0102 T/A。拟合 UA 对 Ic² 斜率 k，|e|/m = 8k/(βR)²。':'IF 依次对应 1840、1900、1970、2030 K。选择近饱和段，lg IA 对 √UA 拟合截距为 lg I₀。以 μA 统一计量，lg(I₀/T²) 对 1000/T 拟合斜率 m，W = −1000 m ln(10) × 8.617333×10⁻⁵ eV。低压受空间电荷影响，勿直接把零压读数当 I₀。',
 limitations:'参考实拍 421、422 和报告温度表。接线标识简化为同名端，预接后无需拆动。管径与线圈系数是模拟标定值。用热发射、空间电荷上限与经验截止曲线近似，热稳定已加速。10% 是本练习对局部插值间距的要求。',
 route(id1,id2,a,b,c,d){
  const j=['s','g'].indexOf(id1.toLowerCase())
  if(j<0||id1.toLowerCase()!==id2.toLowerCase())return
  const rev=id1===id1.toUpperCase(),[p,q,u,v]=rev?[d,c,b,a]:[a,b,c,d],pt=(x,y,z)=>a.clone().set(x,y,z)
  const x=u.x+22+j*17
  const route=[p,q,pt(q.x+14,134,-217-j*12),pt(x*.84,180,-190-j*12),pt(x,Math.max(158,u.y-20),-110),pt(x,u.y-4,u.z-14),u,v]
  return rev?route.reverse():route
 },
 wireColor:a=>['n','g'].includes(a.toLowerCase())?dark:'#c02835',
 feedback(k,s){
  if(k==='coil'&&s.power)return '通电时线圈位置已锁定。先关闭右下角电源，再移动线圈。'
 },
 controls:{coil:{...sel('线圈位置','电子管结构',['套在管外','移至一旁观察']),hint:'断电后可移开线圈观察，正常测量保持套好。'},power:sel('电源',g,['关','开']),mode:sel('红色模式钮',g,['弹起 · 逸出功','按下 · 荷质比']),f:num('灯丝 IF',g,0,.8,.001,'A',0,.004),u:num('阳极 UA',g,0,90,.1,'V'),i:num('励磁 IS',g,0,.5,.001,'A')},
 ports:Object.fromEntries(pairs.flatMap(([a,b],i)=>[a,b].map((q,j)=>[q,(j?'管座':'电源')+' · '+['灯丝','阴极','阳极','励磁＋','励磁−'][i]]))),initial:{wires:pairs,heat:0,coilBlocked:false},change(s,key,old){s.coilBlocked=key==='coil'&&!!s.power;if(s.coilBlocked)s.coil=old},
 tick(s,dt){const {f}=branches(s);if(f===s.heat)return false;s.heat+=(f-s.heat)*(1-Math.exp(-5*dt));if(Math.abs(f-s.heat)<.0001)s.heat=f;return true},
 evaluate(s){
  const o=evaluate(s),mode=s.mode===+!!t,filament=t?s.f===targetF:F.includes(s.f)
  const voltage=t===1?s.u===5:t===2?[1,2,3,4,5].includes(s.u):s.u>=4
  if(!mode)o.issues.push(t?'红钮弹起时励磁支路不通。按下红钮进入荷质比模式。':'请弹起红钮，断开励磁支路后再测逸出功。')
  if(!filament)o.issues.push(t?'本组需固定灯丝电流 '+targetF.toFixed(3)+' A。':'灯丝电流请选择 0.650、0.700、0.750 或 0.800 A。')
  if(!voltage)o.issues.push(t===1?'本曲线要求固定 UA = 5 V。':t===2?'请按 1、2、3、4、5 V 分组，各组内保持 UA 不变。':'外推请使用至少 4 V 的近饱和段。')
  o.valid=o.valid&&mode&&filament&&voltage
  return o
 },columns:['IF / A','UA / V','IS / A','IA / μA'],analyze:r=>calc(r,t,targetF),
 check(s,o,r){
 const a=calc(r,t,targetF).groups
 return [['检查预接与供电','断电检查，确保线圈套在管外，保持管座与电源同名连接，打开右下角电源。',!s.coil&&!!s.power&&circuit(s,pairs),'power'],['选择模式',t?'按下红钮使励磁接通。':'弹起红钮，确认励磁电流为零。',s.mode===+!!t,'mode'],['稳定热发射',t?'调 IF 至 '+targetF.toFixed(3)+' A，等数值稳定。':'依次设置题定的四档灯丝电流，等示数稳定。',!!s.power&&circuit(s,pairs)&&(t?s.f===targetF:F.includes(s.f))&&Math.abs(s.f-s.heat)<=.0001,'f'],...a.map(q=>[q.x+(t?' V 磁控曲线':' A 外推组')+' · 已录 '+q.n+' 点',q.sparse?'在 ¼ 两侧加密，当前跨距 '+q.gap.toFixed(3)+' A。逐步减小至约 0.005 A。':t?'从 IS=0 开始，先找持续下降，再以约 0.005 A 步进。平台 97% 到 25% 之间取至少三点，越过 ¼ 再补尾段。':'可选 4、9、16、25 V，低温可增至 49、64 V。每组保持 IF 不变。',q.ok,t?'i':'u'])]},
 views:[['仪器全貌',[240,360,834],[0,138,25]],['四表联读',[0,105,620],[0,78,150]],['电子管',[158,367,205],[0,257,-8]],['接线盒',[-196,520,-372],[0,187,-88]]],build}
}
function build(k){
 const p=k.case(k.root,0,78,0,410,140,300,'','#ddd9cc','#c4cdce'),moves=[]
 rim(k,p,410,140,'#e0dace',7,5)
 for(let n of [-1,1]){
  k.box(p,n*129,-70,0,20,16,21,'#e3ded3',1)
  k.box(p,n*129,-77,0,21,2,22,dark)
 }
 k.label(p,-145,55,.4,'LB-MEP',8,red);k.label(p,-44,55,.4,'金 属 电 子 综 合 实 验 仪',9)
 k.label(p,66,-58,.4,'南京浪博科教仪器研究所',5.7)
 const plate=k.mat('#47505b',.21,.48)
 for(const [x,y,j,key,l,max] of [[-125,22,0,'f','灯丝电流',.8],[-125,-27,2,'i','励磁电流',.5],[24,22,3,'','阳极电流'],[24,-27,1,'u','阳极电压',90]]){
  k.box(p,x+(key?23:0),y,.42,key?137:92,43,.85,plate,.39)
  meterLine(k,p,x,y,.95,84,39,['IF   A','UA   V','IS   A','IA   μA'][j])
  k.display(p,x,y+2,1,68,22,(s,o)=>s.power?o.d[j]:'',green,4)
  if(key){
   const rotate=pot(k,p,x+70,y-4,1,9.6,key,'#c4c0ba',2.03,'#9b9a97')
   ticks(k,p,x+70,y-4,1.06,11.7,20,2.42,'#c3c4bc')
   moves.push(s=>rotate(s[key],0,max))
   k.label(p,x+70,y+14,1,l,5.1,'#eeeade')
  }
 }
 moves.push(rocker(k,p,161,-25,.3,'power'),latch(k,p,161,27,.25,'mode','逸出功','荷质比'))
 const base=k.group(k.root,0,150,-14)
 k.box(base,0,37,0,155,68,158,'#bcbec2',3)
 k.box(base,0,39,0,155.5,1.6,158.5,'#919396')
 k.box(base,0,54,0,156,27,159,'#cacccd',2)
 k.box(base,0,70.6,0,144,1,146,'#e2dfd5',.42)
 for(let x of [-65,65])for(let z of [-69,69]){
  k.cyl(base,x,1,z,5,6,dark)
  const head=k.group(base,x,71.2,z);head.rotation.x=-Math.PI/2;k.screw(head,0,0,0)
 }
 const coil=k.bind(k.group(base),'coil')
 for(let j=0;j<5;j++){
  const x=(j-2)*27,c=[red,dark,red,red,dark][j]
  const g=j<3?k.group(base,-63,71,(j-1)*30):k.group(coil,46,84,j===3?-6:16)
  if(j<3){g.rotation.x=-Math.PI/2;g.rotation.z=Math.PI/2}else g.rotation.y=Math.PI/2
  const tag=['F','K','A','S+','S−'][j]
  k.port(g,0,0,0,pairs[j][1],tag,c)
  const h=k.group(k.root,x,106,-150);h.rotation.y=Math.PI
  k.port(h,0,0,0,pairs[j][0],tag,c)
 }
 // One continuous surface per bobbin part, including the central bore.
 function shell(parent,points,mat,cast=true,arc=2*Math.PI,angle=0){
  const mesh=new T.Mesh(new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),64,angle,arc),mat)
  mesh.position.z=5;mesh.castShadow=mesh.receiveShadow=cast;parent.add(mesh);return mesh
 }
 for(const [y,h] of [[71.2,13],[129,8]]){
  shell(coil,[[24,y+1],[25,y],[47,y],[48,y+1],[48,y+h-1],[47,y+h],[25,y+h],[24,y+h-1],[24,y+1]],k.mat('#eee5d4',.08,.45))
 }
 const wrap=[[24,84],[45,84]]
 for(let i=0;i<38;i++)wrap.push([45.5,84+(i+.5)*45/38],[45,84+(i+1)*45/38])
 wrap.push([24,129],[24,84])
 shell(coil,wrap,k.mat('#a06d39',.12,.58))
 k.box(coil,45,85,5,4,22,38,'#e8cf9e',1)
 for(let z of [-6,16])k.tube(coil,[[44,84,z],[50,89,z],[47,112,z],[43,108,z]],1.25,'#d4b479')
 const glass=new T.MeshPhysicalMaterial({color:'#e3dfdc',roughness:.085,metalness:.25,transparent:true,opacity:.3,depthWrite:false,clearcoat:1,side:T.DoubleSide})
 shell(base,[[14,80],[16,94],[17,110],[17,147],[16,151],[13,155],[8,157],[0,158]],glass,false)
 const flash=k.mat('#dbd6c9',.88,.17).clone()
 flash.transparent=true;flash.opacity=.52;flash.depthWrite=false
 shell(base,[[16.86,149],[16.18,151],[13.2,155],[8,157.2],[.1,158.2]],flash,false,4.9,1.36)
 const chrome=k.mat('#b9b6ad',.86,.2)
 k.cyl(base,0,76,5,22,9,dark);k.cyl(base,0,81,5,18,3,chrome)
 k.cyl(base,0,86,5,14,7,'#898580')
 for(const x of [-11,11])k.cyl(base,x,112,5,.94,48,chrome)
 // Open cylinder with a narrow inspection slot, held between two mica rings.
 const arc=2*Math.PI-.66
 shell(base,[[11.4,98],[11.4,141],[10.45,141],[10.45,98],[11.4,98]],k.mat('#928b82',.73,.26),true,arc,.97)
 for(const y of [96,143])shell(base,[[6,y],[13,y],[13,y+1.3],[6,y+1.3],[6,y]],k.mat('#b9aa91',.42,.39))
 const wire=k.mat('#6f5037',.44,.5).clone()
 wire.emissive.set('#ff701a')
 k.tube(base,[[-3,89,5],[-3,120,5],[-3,146,5],[-2,150,5],[0,151,5],[2,150,5],[3,146,5],[3,120,5],[3,89,5]],.82,wire)
 const glow=new T.PointLight('#ff8739',0,39);base.add(glow);glow.position.set(0,147,5)
 return s=>{
  coil.position.set(s.coil?138:0,s.coil?-73.2:0,0)
  moves.forEach(f=>f(s))
  const hot=(s.heat/.8)**5
  wire.emissiveIntensity=hot*7;glow.intensity=hot*115
 }
}
