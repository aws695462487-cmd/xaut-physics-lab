import {decades,rotate,num,sw,ohm,circuit,ok,uniq,pair,boxR,slider,dial,red,dark,ivory,plate} from './elec.js'
import {net,clamp,mean} from './physics.js'
import thermal from './elecThermal.js'
import {jitter} from './bench.js'
const variants=['自组桥 · 59C2','QJ23 · 100 Ω 旧机','QJ23 · 3 kΩ 新机']
// Compare equipotential groups, independent of which end of a lead was grabbed first.
function sameBridge(a,b){
 const A={wires:[...a.wires,['W','W2']]},B={wires:[...b.wires,['W','W2']]}
 return A.wires.every(([x,y])=>net(B,x,y))&&B.wires.every(([x,y])=>net(A,x,y))
}
export default function make(variant=0,task=0){
 if(variant)return {...thermal(variant===1,task),variants}
 const swap=task===2,sens=task===1
 function evaluate(s){
  // Steps of 0.2 Ω keep both positions of the 1:2 swap on the 0.1 Ω dial.
  const e=s.on?s.E:0,rx=(5504+2*Math.round(24*jitter(s,900)))/10
  const parts=[['P','N',.3,e],['L','W',s.slide*5],['W','R',(100-s.slide)*5],['W','W2',.001],['g','b',240+Math.round(16*jitter(s,901))],['a0','a1',s.a],['c0','c1',s.c],['r0','r1',s.r],['x','y',rx],['x1','y1',219.8],['x3','y3',999.6]]
  let {I,V}=circuit(s,parts),limit=Math.abs(I[0])>.5
  if(limit){parts[0][3]*=.5/Math.abs(I[0]);({I,V}=circuit(s,parts))}
  const n=I[4]*250000,reading=+clamp(n,-25,25).toFixed(2),issues=[]
  const w={wires:[...s.wires,['W','W2']]},eq=(a,b)=>net(w,a,b)
  let bridge=false,feed=false,rev=false
  for(const A of ['a0','a1'])for(const C of ['c0','c1'])for(const D of ['g','b']){
   const B=D==='g'?'b':'g'
   if(!pair(w,'a0','a1',A,D)||!pair(w,'c0','c1',D,C))continue
   if([A,B,C,D].some((x,i,z)=>z.slice(i+1).some(y=>eq(x,y))))continue
   const normal=pair(w,'x','y',A,B)&&pair(w,'r0','r1',B,C)
   if(!normal&&!(pair(w,'x','y',B,C)&&pair(w,'r0','r1',A,B)))continue
   bridge=true;rev=!normal
   for(const [a,c] of [[A,C],[C,A]])for(const [p,m] of [['P','N'],['N','P']])
    if(eq(c,m)&&!eq(a,p)&&!eq(m,p)&&!eq(p,B)&&!eq(p,D)&&['L','R'].some(x=>{
     const spare=x==='L'?'R':'L'
     return pair(w,x,'W',a,p)&&(eq(spare,'W')||![A,B,C,D,p].some(node=>eq(spare,node)))
    }))feed=true
  }
  if(s.wires.flat().some(x=>['x1','y1','x3','y3'].includes(x)))issues.push('移除另外两对待测电阻的接线。')
  if(eq('P','N'))issues.push('电源正负端被短接，先关电源再拆掉跨线。')
  if(eq('g','b'))issues.push('检流计两端等电位，调 Rs 也不会偏转。将两根表线分别接到两个不同中点。')
  else if(e&&['g','b'].some(a=>!s.wires.flat().includes(a)))issues.push('检流计支路开路，零示值不能说明电桥平衡。')
  if(!bridge)issues.push('核对中间 550 Ω 接柱，两串联支路并联，G 跨中点。开路或同节点的零示值无效。')
  else if(!feed)issues.push('电源与滑变串联供电，取滑变一上、一下，另一固定端不接入回路。')
  if(!e)issues.push('检查接线后给桥供电。')
  if(limit||I.some((i,j)=>j>=5&&i*i*parts[j][2]>.6))issues.push('限流或电阻发热，断电检查短路并降低电压。')
  if(Math.abs(n)>25.02)issues.push('检流计顶格，减压并粗调比较臂。')
  if(!s.a||!s.c||!s.r)issues.push('桥臂不可为零。')
  if(!swap&&rev)issues.push('检查 Rx 与 Rs 的位置，Rx 应邻接 R₁。')
  if(swap?(s.a!==50||s.c!==100):sens?(![10,20,100].includes(s.a)||s.c!==100):s.a!==s.c)issues.push('检查题设比率臂。')
  // Estimate local sensitivity without changing the student's measured Rs or pointer.
  // A 4% trial change must be distinguishable at the 0.1-division reading tolerance.
  const near=Math.abs(n)<.055
  let responsive=false
  if(bridge&&feed&&e&&s.r&&!limit&&near){
   const trial=parts.slice()
   trial[7]=['r0','r1',s.r*1.04]
   responsive=Math.abs(circuit(s,trial).I[4]*250000-n)>=.1
  }
  const bal=responsive&&Math.abs(V('a0','a1'))>.03&&Math.abs(I[8])>.00005&&Math.abs(s.r-rx*(rev?s.a/s.c:s.c/s.a))<.55
  if(near&&bridge&&feed&&e&&!responsive&&!limit)issues.push('灵敏度不足，Rs 改变约 4% 时指针移动不到 0.1 格。检查倍率，在量程内提高桥压。')
  else if(!bal&&(!sens||Math.abs(n)<.3))issues.push('保持足够桥压，用 0.1 Ω 微调 Rs 至指针回零。')
  return {issues,bridge,feed,bal,rev,n,reading,U:V('P','N'),I:-I[0],values:[s.a,s.c,s.r,reading,...swap?[+rev]:[]],valid:!issues.length,
   readings:[['表盘 · 带方向',(reading*2).toFixed(1)],['小格数',reading.toFixed(2)],['输出电压',V('P','N').toFixed(2)+' V'],['输出电流',(-I[0]).toFixed(3)+' A']]}
 }
 function groups(rows){
  const a=ok(rows)
  return [100,20,10].map(q=>{
   let zero
   for(const r of a.filter(r=>r.s.a===q)){
    if(Math.abs(r.ref?.[3]??r.v[3])<.15)zero=r
    else if(zero&&r.s.E===zero.s.E&&r.s.slide===zero.s.slide&&sameBridge(r.s,zero.s)){
     const d=+(r.v[2]-zero.v[2]).toFixed(3)
     if(d>0&&d<=zero.v[2]*.1+1e-8)return [q/100,Math.abs(r.v[3]-zero.v[3])*zero.v[2]/d]
    }
   }
  }).filter(Boolean)
 }
 return {variants,tasks:['等臂平衡','灵敏度 · 三种倍率','互换法'],
 onBench(s){
  s.on=s.E=0
  s.slide=85+Math.round(15*jitter(s,902))
  s.a=70+10*Math.round(2*jitter(s,903))
  s.c=120+10*Math.round(2*jitter(s,904))
  s.r=450+10*Math.round(7*jitter(s,905))
  for(const key of ['a','c','r'])rotate(s,key)
 },
 goal:'测中间标称 550 Ω 的电阻。表盘每 2 单位为 1 小格，偏转带正负号。'+(swap?'R₁/R₂ = 50/100，交换待测臂和比较臂，测两次平衡值，原接记 0、互换记 1。':sens?'R₁ 取 100、20、10 Ω，R₂ 固定 100 Ω。每档先记录平衡，再仅增加 Rs（不超过 10%），求三档灵敏度的最大值。':'按 1∶1 接线，记录一组平衡数据。'),
 theory:'A—Rx—B—Rs—C 与 A—R₁—D—R₂—C 并联。G 跨 B、D。平衡时 Rx = Rs R₁/R₂。表盘每 2 单位为 1 小格，正负按偏向记。S = |Δn| Rs / |ΔRs|，使用初始平衡 Rs。互换时只交换 Rx、Rs，Rx = √(Rs Rs′)，位置码原接 0、互换 1。',
 limitations:'电源仅使用一路，合并粗细调，滑变按 500 Ω、检流计内阻按 240 Ω 模拟。判零时估算 Rs 增大 4% 能否引起至少 0.1 格偏转，排除灵敏度不足的零示值。过载仅提示和限幅，无永久损伤。',
 change:rotate,controls:decades({on:sw('电源','稳压源'),E:num('设定','稳压源',12,0,.1,'V'),slide:num('A→B','限流滑变',100,50,1,'%'),a:ohm('R₁',0),c:ohm('R₂',0),r:ohm('Rs',0)}),
 ports:{P:'电源 +',N:'电源 −',W:'滑端左',W2:'滑端右',L:'滑变 A',R:'滑变 B',g:'G +',b:'G −',a0:'R₁ 红',a1:'R₁ 黑',c0:'R₂ 红',c1:'R₂ 黑',r0:'Rs 红',r1:'Rs 黑',x:'550 红',y:'550 黑',x1:'220 红',y1:'220 黑',x3:'1k 红',y3:'1k 黑'},
 columns:['R₁ / Ω','R₂ / Ω','Rs / Ω','偏转 / 格',...swap?['位置码']:[]],tolerance:[0,0,.05,.1,0],evaluate,
 check(s,o,rows){
  const a=ok(rows),z=a.filter(r=>Math.abs(r.ref?.[3]??r.v[3])<.15)
  return [['组成四臂','左端节点 A 接 550 红、R₁ 红。右端 C 接 Rs 黑、R₂ 黑。550 黑和 Rs 红接 G 红；R₁ 黑与 R₂ 红接 G 黑。',o.bridge||!!a.length,'x'],
   ['限流供电','电源正接滑变 A，滑端接桥 A，桥 C 接电源负。滑片先靠 B 侧。',o.feed||!!a.length,'W'],
   ['寻找平衡','置题设比率，Rs 先按 550 × R₂/R₁ 估算，接通约 3 V，调 Rs 找零并记录。',!!z.length,'r'],
   ...(sens?[['扰动读数','每档调零记录后，仅增加 Rs 约 4%～5%，记带符号小格数。三档均需成对记录。',groups(rows).length===3,'r']]:swap?[['互换再平衡','断电，互换 Rx 和 Rs 两臂，保持 R₁ 与 R₂。重新调平并记录。',new Set(z.map(r=>r.v[4])).size===2,'r']]:[])]
 },
 analyze(rows){
  const a=ok(rows).map(r=>r.v)
  if(sens){const points=groups(rows);return {result:points.length===3?Math.max(...points.map(p=>p[1])):null,tol:1,label:'最大灵敏度 / 格',text:points.length?points.map(([q,S])=>'倍率 '+q+'，S = '+S.toFixed(2)+' 格').join('。'):'各倍率先记平衡，再只增加 Rs。',plot:{x:'R₁/R₂',y:'S / 格',points,line:false}}}
  const u=uniq(a,v=>v[4]),r=swap?(u.length===2?Math.sqrt(u[0][2]*u[1][2]):null):a.length?mean(a.map(([x,y,z])=>x*z/y)):null
  return {label:'Rx / Ω',tol:.25,result:r,text:r===null?'补齐平衡读数。':(swap?'两次 Rs 的几何平均值':'每次 Rs × R₁/R₂ 后取平均')+'为 '+r.toFixed(2)+' Ω。'}
 },
 views:[['桥路全景',[0,907,769],[0,111,0]],['59C2',[-160,295,181],[-160,230,-167]],['桥臂',[-80,905,294],[-80,75,171]],['电源与滑变',[0,493,475],[0,115,-199]]],
 build(k){
  const a=k.case(k.root,-160,81,-284,326,146,225,'JWY-30F    直流稳压电源')
  k.meter(a,-46,20,0,78,45,0,15,'V',(s,o)=>o.U);k.meter(a,46,20,0,78,45,0,.5,'A',(s,o)=>o.I)
  k.knob(a,-125,14,0,16,'E','电压','#998452');k.button(a,0,-46,0,18,18,'on','电源',red)
  k.port(a,-126,-46,0,'P','+',red,8);k.port(a,-81,-46,0,'N','−',dark,8)
  k.label(a,94,-44,.4,'Ⅱ   备用',7)
  const b=k.case(k.root,-160,236,-232,192,148,113,'',ivory)
  dial(k,b,0,15,147,98,'G',-50,50,(s,o)=>o.n*2,'59C2  ±100 μA')
  k.port(b,38,-54,0,'g','+',red,7);k.port(b,-38,-54,0,'b','−',dark,7)
  const move=slider(k,183,-204,true)
  const boxes=[boxR(k,-239,45,'a','R₁   比率臂    Ω'),boxR(k,74,45,'c','R₂   比率臂    Ω'),boxR(k,74,256,'r','Rs   比较臂    Ω')]
  const q=plate(k,-239,256,226,132,38,'#392946','#693d69')
  for(const [i,suffix] of ['1','','3'].entries()){
   const x=(i-1)*67
   k.port(q,x,34,1,'x'+suffix,'',red,8);k.port(q,x,-34,1,'y'+suffix,'',dark,8)
   k.label(q,x,0,1.3,['220 Ω','550 Ω','1 kΩ'][i],8,ivory)
  }
  return s=>{move(s);boxes.forEach(f=>f(s))}
 }}
}




