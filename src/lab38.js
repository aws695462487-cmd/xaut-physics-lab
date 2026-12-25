import {decades,rotate,num,sw,ohm,circuit,ok,uniq,pair,boxR,slider,dial,red,dark,ivory} from './elec.js'
import {net,clamp} from './physics.js'
import {jitter} from './bench.js'
// A zero current alone cannot certify a series branch. Walk the actual nodes
// from the wiper to the return, accepting either direction of the resistor.
function seriesPath(s,volt){
 const edges=volt?[['g','b'],['r0','r1']]:[['g','b'],['r0','r1'],['A','a']]
 function walk(node,remaining,visited){
  if(net(s,node,'P')||visited.some(t=>net(s,t,node)))return false
  if(!remaining.length)return net(s,node,'N')
  if(net(s,node,'N'))return false
  for(const edge of remaining){
   let [a,b]=edge
   if(a==='r0'&&net(s,node,b))[a,b]=[b,a]
   if(net(s,node,a)&&walk(b,remaining.filter(e=>e!==edge),[...visited,node]))return true
  }
  return false
 }
 return walk('W',edges,[])
}
export default function make(variant=0,task=0){
 const volt=task===1,rx=task===2,u=volt?'V':'mA',targets=[0,75,150,300,600,1200,-1]
 const evaluate=s=>{
  const E=s.on?s.E:0
  const parts=[['P','N',.05,E],['L','W',s.slide],['W','R',100-s.slide],['g','b',160.4],['l','d',1350],['A','a',1],['V','v',1e7],['p0','p1',s.p],['r0','r1',s.r],['x0','x1',s.x]]
  let {V,I}=circuit(s,parts),limit=Math.abs(I[0])>.25
  if(limit){parts[0][3]*=.25/Math.abs(I[0]);({V,I}=circuit(s,parts))}
  const G=I[3]*1000,micro=I[4]*1e6,amp=I[5]*1000,U=V('V','v')
  // Scale error changes between meters, with zero, half and full scale anchored.
  const deflection=G+(.0026+.0022*jitter(s,3800))*Math.sin(2*Math.PI*G)
  const indication=clamp(deflection,0,1)*5
  const mod=+indication.toFixed(2),std=+(volt?U:amp).toFixed(3)
  const par=pair(s,'p0','p1','g','b')&&!net(s,'g','b')
  const divide=pair(s,'L','R','P','N')&&!net(s,'N','P')
  const series=(x,y)=>!net(s,x,y)&&pair(s,'r0','r1',x,y)
  const open=
    !['N','P','g'].some(t=>net(s,'b',t))&&!pair(s,'x0','x1','b','N')&&Math.abs(G)<1e-6
  const load=net(s,'b','N')?0:pair(s,'x0','x1','b','N')?s.x:-1
  const bypass=rx&&net(s,'b','N')&&pair(s,'x0','x1','b','N')
  const path=rx?!s.wires.flat().some(t=>['W','L','R','A','a','V','v','l','d'].includes(t))&&series('P','g')&&!net(s,'g','N')&&!net(s,'b','P')&&(load>=0||open)&&!bypass&&!['x0','x1'].some(x=>net(s,x,'P')||net(s,x,'g')):
    divide&&seriesPath(s,volt)&&(!volt||net(s,'V','W')&&net(s,'v','N'))
  const issues=[]
  if(bypass)issues.push('短路线仍跨在 X 箱两端，电流绕过已知负载。断电后拆掉表笔短路线。')
  if(net(s,'g','b'))issues.push('右表头两端被导线短接。即使标准表有读数，指针也不会偏转。')
  if(net(s,'r0','r1'))issues.push('串联箱被短接，调 R 已不起作用。请断电检查两端连线。')
  if(net(s,'P','N')||!rx&&(net(s,'W','N')||net(s,'W','P'))||!volt&&!rx&&net(s,'A','a'))issues.push('存在跨接短路，请断电检查输出、滑片与标准表。')
  if(!rx&&s.wires.flat().some(t=>(volt?['A','a']:['V','v']).includes(t)||['x0','x1','l','d'].includes(t)))issues.push('移除未参与本题的标准表、左表头及 X 箱接线。')
  if(!s.on)issues.push('先在零电压接线，检查后开机。')
  if(!par)issues.push('右表头两端各接分流箱一端，检查是否有短路线。')
  else if(Math.abs(s.p-40.1)>.35)issues.push('按表头 1 mA、约 160 Ω 算分流，满偏附近再微调。')
  if(!path&&!bypass)issues.push(rx?'检查串联调零箱与表笔回路。':!divide?'滑变两固定端接电源正负，滑端取压。':volt?'标准电压表跨接整个串联支路，分压箱与改装表之间不能另接电源。':'滑端依次串标准电流表、改装表、保护箱回负极。检查支路中点是否误接电源。')
  if(!volt&&!rx&&s.r<100)issues.push('保护箱阻值过低，断电并增至数百欧。')
  if(rx&&s.E!==1.5)issues.push('欧姆挡电源应置 1.5 V。')
  if(limit)issues.push('电源进入限流，检查短路及低阻跨接。')
  if(G<-.002||micro<-.2)issues.push('表针反偏，断电核对极性。')
  const overload=deflection>1+.012/5||Math.abs(micro)>100.2||Math.abs(amp)>19.999||Math.abs(U)>19.999
  if(overload)issues.push('过量程，立即降压。顶在限位的指针不能用于满偏校准，检查分流和串联电阻。')
  if(Math.abs(micro)>.2)issues.push('左侧 100 μA 表头不参加改装。')
  if(!rx&&Math.round(mod)===5&&Math.abs(std-5)>.015)issues.push('继续微调至标准表接近 5，核对右表满偏。')
  if(!rx&&Math.abs(indication-Math.round(indication))>.012)issues.push('先把改装表对准整刻度，再抄标准表。')
  if(!rx&&Math.abs(indication-std)>.055)issues.push('示值差过大，重新核对满偏及扩程电阻。')
  if(rx&&Math.abs(s.r+32.08-300)>2)issues.push('短接表笔，调串联电阻至满偏。')
  if(rx&&load===0&&(!net(s,'b','N')||mod<4.99))issues.push('请直接短接两支表笔，微调至右表满偏。')
  if(rx&&!targets.includes(load))issues.push('按刻盘表选择已知负载。')
  const digits=x=>!s.on?'—':Math.abs(x)>19.999?'OL':x.toFixed(3)
  const right=G<-.002?'反偏':deflection>1+.012/5?'超过满偏':(mod/5).toFixed(3)+' mA'
  return {G,pointer:clamp(deflection,-.015,1.015),micro,amp:digits(amp),U:digits(U),source:s.on?V('P','N').toFixed(3):'—',par,path,divide,load,issues,
   readings:[['右表头',right],['标准电流',digits(amp)+' mA'],['标准电压',digits(U)+' V'],['电源输出',s.on?V('P','N').toFixed(3)+' V':'—'],...(rx?[['被测端',bypass?'X 箱被旁路':load===-1?(open?'开路':'检查接线'):load+' Ω']]:[])],
   values:rx?[load,mod]:[issues.length?mod:Math.round(mod),std],valid:!issues.length}
 }
 return {
 variants:['组合实验仪 · 立式双表头','课堂接线 · 平放双表头'],tasks:['电流表 · 5 mA','电压表 · 5 V','欧姆挡 · 刻盘'],
 onBench(s){
  s.on=s.E=0
  s.slide=10+Math.round(10*jitter(s,3801))
  s.p=80+Math.round(20*jitter(s,3802))
  s.r=600+10*Math.round(15*jitter(s,3803))
  s.x=400+10*Math.round(5*jitter(s,3804))
  for(const key of ['p','r','x'])rotate(s,key)
 },
 goal:'右表头满偏 1 mA，内阻约 160 Ω。'+(rx?'保留 5 mA 模块，用 1.5 V 电源短接表笔调零并记录 0 Ω，测 75、150、300、600、1200 Ω 和开路（记 −1），求半偏电阻。':'改装至 5 '+u+'，满偏校准后逐格测 0～5 共六点，求最大引用误差。'+(volt?'保留 5 mA 分流模块。':'')),
 theory:'R并 = Ig Rg / (I−Ig)，模块内阻 Rm = Rg ∥ R并。R串 = U/I − Rm。裸表每小格 0.02 mA，改装一格 0.1。'+(rx?'短接表笔满偏，R中 = E/I满。Rx = E/I − R中，电流用 A。∞ 在左、0 Ω 在右。记录用 −1 代表开路。':'改正量 = 标准表示值 − 改装示值，最大引用误差 = max|改正量| / 量程 × 100%。等级取不小于误差百分数的最小规定值。'),
 limitations:'表头内阻、非线性、分压器 100 Ω 及限流 250 mA 为模拟值，过载无永久损坏。扩压接法依报告补充。电阻箱按总值联动，采用千分位可调电源方便对线。',
 change:rotate,controls:decades({on:sw('总电源','组合仪'),E:{...num('输出设定','组合仪',12,0,.001,'V'),drag:.025},slide:{...num('滑片 A→B','分压器',100,50,.01,'%'),drag:.25},p:ohm('P · 分流箱',100),r:ohm('R · 串联箱',500),x:ohm('X · 已知负载',300)}),
 ports:{P:'电源 +',N:'电源 −',A:'标准 mA +',a:'标准 mA −',V:'标准 V +',v:'标准 V −',g:'1 mA +',b:'1 mA −',l:'100 μA +',d:'100 μA −',L:'滑变 A',W:'滑片',R:'滑变 B',p0:'P 红',p1:'P 黑',r0:'R 红',r1:'R 黑',x0:'X 红',x1:'X 黑'},
 columns:rx?['负载 / Ω（开路 −1）','改装 / mA']:['改装 / '+u,'标准 / '+u],tolerance:rx?[0,.015]:[0,.0006],evaluate,
 check(s,o,rows){
  const a=ok(rows).filter(r=>r.s.p===s.p&&r.s.r===s.r),got=n=>a.some(r=>r.v[0]===n)
  const first=a.findIndex(r=>r.v[0]===(rx?0:5)&&(!rx||r.v[1]>=4.99))
  const done=first>=0&&(rx?[75,150,300,600,1200,-1]:[0,1,2,3,4]).every(n=>a.slice(first+1).some(r=>r.v[0]===n))
  return [['并联分流','右表头红黑柱分别接 P 箱两端，先设约 40 Ω。',o.par&&Math.abs(s.p-40.1)<.36,'p0'],
   [rx?'接表笔':'分压取样',rx?'电源正→R 箱→右表红。右表黑与电源负作两表笔，先把两表笔短接。':'滑变 A、B 各接电源一极。'+(volt?'滑片→R 箱→右表红，右表黑回负。标准 V 正接滑片，负回电源负。R 约 968 Ω。':'滑片→标准 mA 正，标准负→右表红，右表黑→R 箱→电源负，R 约 500 Ω。'),o.path||a.length>0,rx?'P':'W'],
   [rx?'短路调零':'满偏校准',rx?'R 先设 300 Ω，电源 1.5 V，减小 R 至满偏并记录。':'缓慢升压并调滑片，标准表接近 5 时微调扩程电阻，让右针指 1，记录满偏。',rx?a.some(r=>r.v[0]===0&&r.v[1]>=4.99):got(5),'E'],
   ['完整记录',rx?'拆掉表笔短路线，两笔跨 X 箱，依次测 75、150、300、600、1200 Ω。断开 X 再记开路。':'保持 P 与 R 不变，降压使右表依次指 0.8、0.6、0.4、0.2、0 mA。按五倍抄改装读数。',done,rx?'x':'E']]
 },
 analyze(rows){
  const good=ok(rows),same=good.filter(r=>r.s.p===good.at(-1).s.p&&r.s.r===good.at(-1).s.r)
  const first=same.findIndex(r=>r.v[0]===(rx?0:5)&&(!rx||r.v[1]>=4.99))
  const a=uniq(first<0?[]:same.slice(first),r=>r.v[0]).map(r=>r.v).sort((a,b)=>a[0]-b[0])
  if(rx){
   const zero=a.find(v=>v[0]===0),half=a.find(v=>v[0]>0&&zero&&Math.abs(v[1]-zero[1]/2)<.04)
   return {label:'半偏电阻 / Ω',result:half&&a.length===targets.length?half[0]:null,tol:2,text:half&&a.length===targets.length?'短接 '+zero[1]+' mA，接入 '+half[0]+' Ω 时约半偏。开路对应 0 mA。':'先记录短接满偏，再补齐五个已知负载与开路点。',plot:{x:'负载 / Ω',y:'电流 / mA',points:a.filter(v=>v[0]>=0),line:false}}
  }
  const points=a.map(([m,t])=>[m,+(t-m).toFixed(4)]),e=Math.max(...points.map(v=>Math.abs(v[1])))*20,g=[.1,.2,.5,1,1.5,2.5,5].find(n=>n>=e-1e-8)
  return {result:a.length===6?e:null,label:'最大引用误差 / %',tol:.011,text:a.length===6?'最大改正量绝对值 '+(e/20).toFixed(3)+' '+u+'，引用误差 '+e.toFixed(2)+'%，'+(g?g+' 级':'超 5 级')+'，'+(e<=1.5?'达到':'未达到')+' 1.5 级要求。':'同一扩程电阻组合先记录满偏，再测其余五个整刻度。',plot:{x:'改装 / '+u,y:'改正量 / '+u,points,line:false}}
 },
 views:[['接线台',[5,833,801],[0,111,0]],['双表头',variant?[0,430,92]:[-185,264,293],variant?[0,80,0]:[-185,210,-148]],['标准表',[-149,185,201],[-149,73,-145]],['电阻箱',[0,990,335],[0,70,210]],['分压器',[211,298,191],[211,47,-143]]],
 build(k){
  const f=k.case(k.root,-149,75,-273,352,134,248,'组合式万用电表实验仪','#c1bdab','#d9d4bc')
  ;['直流电压源  V','标准电流表  mA','标准电压表  V'].forEach((t,i)=>{
   const x=(i-1)*106
   k.label(f,x,39,.4,t,6)
   k.display(f,x,15,0,84,30,(s,o)=>s.on?o[['source','amp','U'][i]]:'','#44ff96',5)
   k.port(f,x-22,-44,0,['N','a','v'][i],'−',dark,7);k.port(f,x+22,-44,0,['P','A','V'][i],'+',red,7)
   if(i<2)k.box(f,x+53,-7,.2,.65,102,.4,dark)
  })
  k.knob(f,-106,-16,0,10,'E','',ivory);k.button(f,-156,-37,0,11,18,'on','电源',red)
  const a=variant?k.group(k.root,0,84,22):k.group(k.root,-185,235,-170)
  if(variant)a.rotation.x=-Math.PI/2
  k.box(a,0,0,-42,248,186,84,ivory,5)
  for(const i of [-1,1]){
   const x=i*56
   dial(k,a,x,25,101,99,i<0?'μA':'mA',0,i<0?100:1,(s,o)=>i<0?o.micro:o.pointer)
   k.label(a,x,-40,.3,i<0?'量程 100 μA':'量程 1 mA',6)
   k.port(a,x-22,-65,0,i<0?'l':'g','+',red,8);k.port(a,x+22,-65,0,i<0?'d':'b','−',dark,8)
  }
  const move=slider(k,211,-171)
  const boxes=[boxR(k,-253,211,'p','P   分流电阻箱    Ω'),boxR(k,0,211,'r','R   串联电阻箱    Ω'),boxR(k,253,211,'x','X   标准负载    Ω')]
  return s=>{move(s);boxes.forEach(f=>f(s))}
 }
 }
}





