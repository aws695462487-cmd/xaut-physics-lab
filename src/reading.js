import {db,save,btn,ib,act,modal,esc,$,$$,shuffled,date} from './core.js'
import {modelState} from './physics.js'
import makeArgon from './lab28.js'
import makeField from './lab36.js'

const names={1:'光杠杆标尺',7:'声速测微鼓轮',23:'分光计游标',9:'59C2 检流计',17:'示波器周期',28:'板流倍率与峰谷',32:'光电管双窗',36:'平台与临界励磁',38:'指针万用表量程'}
const ids=Object.keys(names)
const ink='#173431',red='#bf421c',green='#06695a',white='#effff9',yellow='#ffd779'
const line=(x,y,X,Y,c=ink,w=2)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}"/>`
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
const txt=(x,y,s,size=22,c=ink)=>`<text text-anchor="middle" x="${x}" y="${y}" font-size="${size}" fill="${c}">${s}</text>`
const range=(a,b,f)=>Array.from({length:b-a+1},(_,i)=>f(a+i)).join('')
const field=(title,value,units,dp=0,tol=0)=>({title,key:value.toFixed(dp),units:units.split('|'),dp,tol})
const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
// Use the same quantized readings as the instruments. Cache each curve once
// so zooming, submitting an answer and replaying a miss show identical data.
const argonCurves=new Map(),cutoffCurves=new Map()
function argonCurve(scale){
 if(argonCurves.has(scale))return argonCurves.get(scale)
 const m=makeArgon(),s={...modelState(m),power:1,sel:3,warm:4,range:scale,
  f:[3,3,3.6,4.2][scale],bias:scale?2:1,ret:scale?6:7}
 const curve=Array.from({length:137},(_,i)=>{
  const u=10+i*.5,{reading,values}=m.evaluate({...s,u})
  return {u,reading,nA:values[1]}
 })
 argonCurves.set(scale,curve)
 return curve
}
function cutoffCurve(u){
 if(cutoffCurves.has(u))return cutoffCurves.get(u)
 const m=makeField(0,2),s={...modelState(m),power:1,mode:1,f:.72,heat:.72,u}
 const values=Array.from({length:351},(_,j)=>m.evaluate({...s,i:j/1000}).values[3])
 cutoffCurves.set(u,values)
 return values
}
function rulerQuestion(rand,pick,show){
 const n=15+rand(65),tenth=rand(10),y0=180+tenth*1.9
 let drawing=rect(0,0,900,360,'#172624')+dot(450,180,177,'#060f11')+dot(450,180,165,'#99aca9')
 drawing+=rect(354,49,192,262,'#e8e1c6',5)
 drawing+=range(-8,8,j=>{
  const y=y0-19*j,v=n+j
  if(y<61||y>296)return ''
  const c=show&&!j?red:'#342e24'
  return line(354,y,v%5?430:470,y,c,2)+(v%5?'':txt(506,y+7,v,22,c))
 })
 drawing+=line(285,180,615,180,'#181a19',1.8)+line(450,15,450,345,'#181a19',1.5)
 drawing+=txt(139,134,'望远镜目镜',24,white)+txt(139,190,'正像  ↑',26,white)+txt(139,234,'分度  1 mm',22,white)
 drawing+=line(596,180,665,180,show?yellow:white,2)+txt(771,187,'水平叉丝',24,white)
 if(show)drawing+=line(354,180,449,180,red,2.2)+txt(771,245,n+' + '+(tenth/10).toFixed(1)+' mm',23,yellow)
 return {drawing,fields:[field('标尺读数',n+tenth/10,'mm|cm|m',1,.1)],
  prompt:'估读水平叉丝所指的位置。标尺向上递增，分度为 1 mm，读到 0.1 mm，允许 ±0.1 mm。可放大细看。',
  why:'从下方已到的整毫米线 '+n+' mm 起，向上估读 '+(tenth/10).toFixed(1)+' 格。这里读的是尺像位置，钢丝伸长还需用光杠杆关系换算。'}
}
function argonQuestion(rand,pick,show){
 const scale=rand(4),curve=argonCurve(scale),peak=!!rand(2),sign=peak?1:-1
 const j=pick(curve.map((_,i)=>i).filter(i=>i>=3&&i<curve.length-3&&[-3,-2,-1,1,2,3].every(d=>
  (curve[i].nA-curve[i+d].nA)*sign>0)))
 const selected=curve[j],start=j-1-rand(3),kind=peak?'峰顶':'谷底',dp=scale?0:1
 const ranges=['1 μA','10 μA','100 μA','1 mA'],factor=10**(1+scale)
 let drawing=rect(10,10,880,340,'#c9d2cc',18)+txt(135,56,'氩管  ·  手动',25)
 drawing+=txt(297,55,'量程',21)+range(0,3,i=>{
  const x=359+i*136
  return dot(x,47,10,'#3c524c')+dot(x,47,7,i===scale?'#78ff60':'#697975')+txt(x+57,55,ranges[i],21,i===scale?green:'#515c57')
 })
 drawing+=rect(29,86,842,245,'#243836',10)+txt(134,151,'加速电压',24,white)+txt(134,185,'VG2K / V',22,white)
 drawing+=txt(134,266,'板流表头',24,white)+txt(134,298,'× 10⁻'+['⁸','⁷','⁶','⁵'][scale]+' A',23,show?yellow:white)
 drawing+=range(0,4,i=>{
  const x=227+i*126,q=curve[start+i],hit=show&&q===selected
  return rect(x,111,116,196,hit?'#67582e':'#142222',8)+txt(x+58,179,q.u.toFixed(1),32,hit?yellow:'#b3fdbd')+
   line(x+8,211,x+108,211,'#475d58',1.4)+txt(x+58,273,q.reading,32,hit?yellow:'#b3fdbd')
 })
 return {drawing,fields:[field(kind+'电压',selected.u,'V|mV',1),field('对应板流',selected.nA,'nA|μA|A',dp)],
  prompt:'从同一量程的五列记录中找出'+kind+'。加速电压保留一位小数，板流按倍率换成 nA，'+(dp?'保留一位小数。':'填整数。'),
  why:kind+'两侧的板流都更'+(peak?'小':'大')+'。'+ranges[scale]+' 档的表头数乘 '+factor+' 才是 nA，所以 '+selected.reading+' × '+factor+' = '+selected.nA.toFixed(dp)+' nA。'}
}
function cutoffQuestion(rand,pick,show){
 const u=1+rand(5),a=cutoffCurve(u),platform=a[0],target=platform/4
 const first=a.findIndex(y=>y<=target),lo=first-1-rand(4),hi=first+1+rand(4)
 const ix=lo+(hi-lo)*(a[lo]-target)/(a[lo]-a[hi])
 const rows=[0,Math.floor(.78*first),lo,hi,hi+10],X=i=>103+370*i/rows[4],Y=y=>290-195*y/platform
 let drawing=rect(8,8,884,344,'#e6ebe3',14)+txt(250,53,'磁控曲线    UA = '+u+'.0 V',23)
 drawing+=line(103,80,103,290)+line(103,290,482,290)+txt(288,333,'励磁 IS / A',20)+txt(60,103,'μA',19)
 drawing+=range(0,rows[4]-1,j=>line(X(j),Y(a[j]),X(j+1),Y(a[j+1]),green,3))
 drawing+=rect(510,28,352,302,'#203a37',12)+txt(599,66,'IS / A',23,white)+txt(770,66,'IA / μA',23,white)
 drawing+=range(0,4,j=>{
  const i=rows[j],active=show&&(j===2||j===3),y=114+46*j
  return line(528,y-30,843,y-30,'#526864',1)+txt(599,y,(i/1000).toFixed(3),25,active?yellow:white)+
   txt(770,y,a[i],25,active?yellow:white)+dot(X(i),Y(a[i]),5,active?red:ink)
 })
 if(show)drawing+=line(103,Y(target),X(ix),Y(target),red,2)+line(X(ix),Y(target),X(ix),290,red,2)+
  txt(238,Y(target)-12,'¼ = '+target.toFixed(2)+' μA',21,red)+line(X(lo),Y(a[lo]),X(hi),Y(a[hi]),red,2)
 // Round at the mA step before converting, including exact half-step cases.
 return {drawing,fields:[field('平台电流',platform,'μA|mA|A'),field('平台的 ¼',target,'μA|mA|A',2),field('临界励磁 Ic',Math.round(ix)/1000,'A|mA',3)],
  prompt:'取零励磁时的阳极电流为平台值，填整数。算出平台的四分之一，保留两位小数。用表中跨过该值的相邻两点线性插值，求临界励磁电流，单位 A，保留三位小数。',
  why:'平台 '+platform+' μA，目标 '+target.toFixed(2)+' μA 落在 '+a[lo]+' 和 '+a[hi]+' μA 之间。Ic = ['+lo+' + '+(hi-lo)+' × ('+a[lo]+' − '+target.toFixed(2)+') / ('+a[lo]+' − '+a[hi]+')] mA，再除以 1000 换成 A。'}
}
function multiQuestion(rand,pick,show){
 const mode=rand(3),ohm=mode===2,unit=['mA','V','Ω'][mode]
 const n=ohm?pick([5,6,8,10,12,15,20,24,25,30,40,50]):rand(51),f=n/50
 const point=(i,r)=>[340+Math.sin((i-25)*.031)*r,483-Math.cos((i-25)*.031)*r]
 let drawing=rect(9,9,882,342,'#415250',20)+rect(24,24,634,312,'#fffae9',15)
 drawing+=range(0,50,i=>line(...point(i,335),...point(i,i%5?355:370),ink,i%5?2:3)+
  (i%10?'':txt(...point(i,396),(i/50).toFixed(1),22,show&&i===n?red:ink)))
 drawing+=txt(340,218,'mA',32)+txt(340,256,'44C2-A',18)
 drawing+=line(...point(n,148/Math.cos((n-25)*.031)),...point(n,350),red,3)
 drawing+=txt(774,78,'改装量程',22,white)+rect(680,98,189,76,'#192927',9)+txt(774,147,['5 mA','5 V','Ω 挡'][mode],32,yellow)
 drawing+=txt(774,222,ohm?'短接已调零':'右表头',21,white)+txt(774,262,ohm?'E = 1.5 V':'满偏 1 mA',21,white)
 if(show)drawing+=txt(774,306,n+' / 50 格',21,yellow)
 const fields=[field('原表头示值',f,'mA|μA|V',2),field(ohm?'被测电阻':'改装示值',ohm?300/f-300:5*f,unit+(ohm?'|kΩ|mA':mode?'|mA|mV':'|V|μA'),ohm?0:1)]
 return {drawing,fields,
  prompt:'读右侧 1 mA 表头，原示值保留两位小数。'+(ohm?'用改装后的 5 mA 模块和 1.5 V 电源测电阻，短接已调零。求被测电阻，按 Ω 填整数。':'再按图中选定的改装量程读数，保留一位小数。'),
  why:'指针在第 '+n+' 格，原表头每格 0.02 mA。'+(ohm?'回路电流为 '+(5*f).toFixed(1)+' mA。短接内阻为 1500 / 5 = 300 Ω，Rx = 1500 / '+(5*f).toFixed(1)+' − 300 Ω。':'改装后每格 0.1 '+unit+'，改装值等于满量程乘 '+n+'/50。')}
}
function question({id,seed},show){
 id=String(id)
 let state=seed
 const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)}
 const pick=a=>a[rand(a.length)]
 let drawing='',prompt='',why='',fields=[]
 const extra={1:rulerQuestion,28:argonQuestion,36:cutoffQuestion,38:multiQuestion}[id]
 if(extra){
  const q=extra(rand,pick,show)
  ;({drawing,prompt,why,fields}=q)
 }else if(id==='7'){
  const n=12+rand(100),part=26+rand(958),edge=490+.085*part
  drawing=rect(0,83,600,194,'url(#rdmetal)')+line(0,180,edge,180,ink,2)
  drawing+=range(-5,0,i=>{
   const x=490+85*i,c=show&&!i?red:ink
   return line(x,127,x,180,c,3)+txt(i?x:Math.min(x,edge-22),116,n+i,23,c)
  })
  drawing+=rect(edge,7,246,346,'url(#rdmetal)',4)+rect(edge+246,7,175,346,'#31504e')+range(0,15,i=>line(edge+250+i*11,10,edge+250+i*11,350,'#52706c',5))
  drawing+=range(Math.ceil(part/10-7),Math.floor(part/10+7),j=>{
   const y=180+(part/10-j)*22,k=(j+100)%100,c=show&&Math.round(part/10)===j?red:ink
   return line(edge,y,edge+(k%5?53:96),y,c,2)+(k%5?'':txt(edge+131,y+8,k,25,c))
  })
  drawing+=txt(233,238,'主尺   /   mm',21)+txt(230,322,'1 圈 = 1 mm     •     100 分格',22)
  if(show)drawing+=line(edge-60,180,edge+85,180,red,2)+txt(242,49,'已越过 '+n+' mm',24,red)
  fields=[field('接收器位置',n+part/1000,'mm|cm|m',3,.001)]
  prompt='读鼓轮左缘前的主尺与水平基准线对应的鼓轮刻度。用 mm 记录到小数点后三位，估读允许 ±0.001 mm。'
  why='主尺 '+n+' mm，加鼓轮 '+(part/10).toFixed(1)+' × 0.01 mm。每小格再估一位，末尾的零也要保留。'
 }else if(id==='23'){
  const h=pick([718,719,rand(720),rand(720)]),m=rand(30),step=25,x=64+step*m/30,align=x+step*m*29/30
  drawing=rect(0,0,900,178,'#f6f1df')+rect(0,182,900,178,'#e1e9e6')+txt(451,42,'主尺    /    °     →',22)
  drawing+=range(-2,33,i=>{
   const p=64+i*step,d=(h+i+720)%720,c=show&&i===0?red:ink
   return line(p,d%2?136:110,p,178,c,1.8)+(d%2?'':txt(p,97,d/2,21,c))
  })+range(0,30,i=>{
   const p=x+i*step*29/30,c=show&&(i===0||i===m)?red:ink
   return line(p,182,p,i%5?222:249,c,1.8)+(i%5?'':txt(p,279,i,23,c))
  })+txt(450,334,'游标    /    ′     →',22)
  if(show)drawing+=line(align,117,align,247,red,3)+txt(align,72,m+'′',17,red)+line(x,285,x,305,red,1)+txt(x,332,'零线',18,red)
  fields=[field('整度',Math.floor(h/2),'°|′'),field('角分',h%2*30+m,'′|°')]
  prompt='读出游标零线指示的角度，按 0° 至不足 360° 记录。主尺每格 30′，游标分度 1′。可放大找重合线。'
  why='零线已到 '+Math.floor(h/2)+'°'+(h%2?'30′':'00′')+'，游标第 '+m+' 条线重合，加 '+m+'′。'+(h>=690?'主尺过 359°30′ 后回到 0°，以零线所在位置为准。':'游标 30 格占主尺 29 格，相邻线差 1′。')+(m?'':'零线重合时读 0′，末线也会重合。')
 }else if(id==='9'){
  const n=rand(51)-25,point=(i,r)=>[450+Math.sin(i*.033)*r,561-Math.cos(i*.033)*r]
  drawing=rect(12,9,876,342,'#334945',26)+rect(24,21,852,318,'#fffae9',19)
  drawing+=range(-25,25,i=>line(...point(i,449),...point(i,i%5?471:485),ink,i%5?2:3)+(i%5?'':txt(...point(i,505),Math.abs(i*2),24,show&&i===n?red:ink)))
  drawing+=txt(284,245,'−',32)+txt(616,245,'+',32)+txt(450,213,'G',42)+txt(450,253,'59C2',22)+txt(450,289,'±100 μA')
  drawing+=line(...point(n,225/Math.cos(n*.033)),...point(n,468),red,3)
  if(show)drawing+=`<circle cx="${point(n,452)[0]}" cy="${point(n,452)[1]}" r="11" fill="none" stroke="${green}" stroke-width="3"/>`+txt(n>0?176:724,319,n+' 小格',22,green)
  fields=[field('带符号偏转',n,'小格|μA|mA')]
  prompt='为电桥灵敏度实验记录带符号的偏转小格数。右正左负，指针恰好落在刻线上，按整数填写。'
  why='表盘每 10 单位分 5 小格。带方向的表盘数为 '+n*2+'，除以 2 得 '+n+' 小格。±100 μA 是电流量程。'
 }else if(id==='17'){
  const span=10+rand(26),t=pick([1,2,5,10,20,50]),period=span*8,end=290+period
  drawing=rect(0,0,900,360,'#092b2a')+txt(450,36,'CH 1     •     TIME/DIV   '+t+' ms     •     CAL',22,white)
  drawing+=range(0,50,i=>line(250+i*8,60,250+i*8,300,i%5?'#214742':'#527670',i%5?1:1.6))+range(0,30,i=>line(250,60+8*i,650,60+8*i,i%5?'#214742':'#527670',i%5?1:1.6))
  drawing+='<polyline stroke="#87ffb6" fill="none" stroke-width="2.6" points="'+range(250,650,x=>x+','+(180-90*Math.cos((x-290)*2*Math.PI/period))+' ')+'"/>'
  if(show)drawing+=line(290,90,290,55,yellow)+line(end,90,end,55,yellow)+line(290,65,end,65,yellow)+txt(450,339,span+' 小格 ÷ 5 = '+span/5+' div',23,yellow)
  prompt='从左起前两个完整波峰之间相隔多少大格？每大格分 5 小格，时基已校准。格数和周期均保留一位小数。'
  fields=[field('横向大格',span/5,'div|ms',1),field('周期',span*t/5,'ms|s|μs',1)]
  why='相邻波峰同相，横向距离为 '+(span/5).toFixed(1)+' 大格。乘 '+t+' ms/div 得周期，不使用纵向振幅。'
 }else{
  const u=-(1500+rand(495))/1000,i=(rand(601)-300)/10
  drawing=rect(14,12,872,336,'#a7bfcc',18)+txt(450,65,'HZDH     /     光电效应测试仪',26)
  ;[u.toFixed(3),i.toFixed(1)].forEach((s,j)=>{
   const x=60+408*j
   drawing+=rect(x,98,368,130,'#425466',9)+rect(x+7,105,354,116,'#211b20',6)+txt(x+184,190,s.replace('-','−'),77,'#ff6957')+txt(x+184,287,j?'I    /    10⁻¹³ A':'U    /    V',28,show?red:ink)
   if(show)drawing+=line(x+75,300,x+292,300,red,3)
  })
  prompt='记录左窗电压和右窗光电流，按窗下标示的单位填写，保留符号及全部显示位。'
  fields=[field('电压',u,'V|mV',3),field('光电流',i,'10⁻¹³ A|A|μA',1)]
  why='电压窗分辨率 0.001 V。右窗每个单位是 10⁻¹³ A，末位对应 10⁻¹⁴ A。这里记录测量点，不取绝对值。'
 }
 return {prompt,fields,why,svg:`<svg role="img" aria-label="${names[id]}模拟读数图" viewBox="0 0 900 360" font-family="Consolas, Microsoft YaHei UI, monospace" font-weight="600"><defs><linearGradient id="rdmetal" x2="0" y2="1"><stop stop-color="#a4b1af"/><stop offset=".48" stop-color="#fffefa"/><stop offset="1" stop-color="#a7b4b3"/></linearGradient></defs>${drawing}</svg>`}
}

function grade(f,value,unit){
 const v=value.trim().normalize('NFKC').replace('−','-')
 if(!/^[+-]?(?:\d+|\d*\.\d+)$/.test(v))return '请填十进制数'
 const errors=[]
 if(Math.abs(+v-Number(f.key))>f.tol+1e-9)errors.push('读数有误')
 if(unit!==f.units[0])errors.push('单位应为 '+f.units[0])
 if((v.split('.')[1]||'').length!==f.dp)errors.push(f.dp?'保留 '+f.dp+' 位小数':'请写整数')
 return errors.join('，')
}
export function reading(el,param){
 const data=db.reading??={stats:{},errors:[]}
 const stats=id=>data.stats[id]||{total:0,right:0}
 const weak=()=>shuffled(ids).sort((a,b)=>{
  const risk=i=>(stats(i).total-stats(i).right+1)/(stats(i).total+2)
  return risk(b)-risk(a)
 })[0]
 const sample=id=>({id,seed:Math.floor(Math.random()*4294967296)})
 let current=sample(ids.includes(String(param))?String(param):'7'),mode='single',queue=[],score=0,attempt=null,zoom=null
 const root=document.createElement('section')
 root.className='rd'
 el.replaceChildren(root)
 const row=(...items)=>'<div class="rd-row">'+items.join('')+'</div>'
 function draw(){
  const {id}=current, q=question(current,!!attempt),test=mode==='test',finished=test&&attempt&&!queue.length
  const inputs=q.fields.map((f,i)=>{
   const v=attempt?.values[i],err=attempt?.errs[i]
   return `<div class="rd-field"><label for="rd${i}">${f.title}</label><input aria-label="${f.title}" id="rd${i}" autocomplete="off" inputmode="${['9','32'].includes(id)?'text':'decimal'}" required maxlength="24" placeholder="填写数值" value="${esc(v?.[0]??'')}" ${attempt?'disabled':''}><select aria-label="${f.title}单位" required ${attempt?'disabled':''}><option value="">单位</option>${[...f.units].sort().map(u=>'<option '+(v?.[1]===u?'selected':'')+'>'+u+'</option>').join('')}</select>${err?'<strong>'+err+'</strong>':''}</div>`
  }).join('')
  const answer=attempt?`<div role="status" class="rd-result ${attempt.ok?'':'rd-miss'}"><b>${attempt.ok?'正确':'再看一遍'}　${q.fields.map(f=>'<span>'+f.key+' '+f.units[0]+'</span>').join(id==='23'?' ':'　')}</b><div>${q.why}</div></div>`:''
  root.innerHTML=`<div class="rd-row"><h1>仪器读数</h1>${test||!__COURSE_PACK__?'':'<a href="#identify" class="btn">实拍认机</a>'}${test?btn('结束小测','stop'):btn('薄弱项强化','weak',mode==='weak'?'primary':'','Target')+btn(ids.length+' 题小测','test','','ClipboardCheck')}</div>
  <div class="rd-grid"><div class="rd-card">
  ${row('<h2>'+names[id]+'</h2>',test?'<b>第 '+(ids.length-queue.length)+' / '+ids.length+' 题 · 已答对 '+score+'</b>':mode==='retry'?'错题重练':mode==='weak'?'薄弱项强化':'随机练习',btn('放大','zoom','','Expand'))}
  <p>${q.prompt}</p>
  <div class="rd-view"><button type="button" aria-label="放大仪表" data-act="zoom">${q.svg}</button></div>
  <form>${inputs}${answer}
  ${finished?'<h2>本次小测答对 '+score+' / '+ids.length+' 题</h2>':''}
  ${row(attempt?btn(finished?'再测一次':'下一题',finished?'test':'next','primary','ArrowRight'):'<button class="btn primary" type="submit">提交读数</button>',!test&&!attempt?btn('换一题','next','','RefreshCw'):'',finished?btn('返回练习','stop'):'')}</form>
  </div><aside><div class="rd-card"><h3>专项练习 <small>答对 / 作答</small></h3>
  ${ids.map(k=>`<button class="rd-topic ${k===id?'chosen':''}" data-act="pick-${k}" ${test?'disabled':''}>${names[k]}<span>${stats(k).right} / ${stats(k).total}</span></button>`).join('')}
  <small>强化模式优先抽取错误率高的项目，未练项目按 50% 起算。小测每项各一题。</small></div>
  <div class="rd-card"><h3>最近错题 <small>${data.errors.length} / 20</small></h3>
  <div class="rd-history">${data.errors.map((v,i)=>`<button class="rd-topic" data-act="retry-${i}" ${test?'disabled':''}><span>${names[v.id]}<small>${date(v.time)}</small></span><span>${v.solved?'已订正':'重练'} ›</span></button>`).join('')||'<small>答错的仪表图会保存在本机。</small>'}</div></div></aside></div>`
  $('form',root).onsubmit=e=>{
   e.preventDefault()
   if(attempt)return
   const values=$$('.rd-field',root).map(a=>[$('input',a).value,$('select',a).value])
   const errs=q.fields.map((f,i)=>grade(f,...values[i]))
   const ok=!errs.some(Boolean)
   attempt={values,errs,ok}
   const stat=data.stats[id]=stats(id)
   stat.total++
   if(ok){stat.right++;score++}
   const index=data.errors.findIndex(v=>v.seed===current.seed&&String(v.id)===id)
   if(!ok){
    if(index>=0)data.errors.splice(index,1)
    data.errors.unshift({...current,time:Date.now(),solved:false})
    data.errors.length=Math.min(20,data.errors.length)
   }else if(index>=0)data.errors[index].solved=true
   save(true)
   draw()
   $('.rd-result',root).scrollIntoView({block:'nearest'})
  }
 }
 const off=act(root,(a,t)=>{
  if(a==='zoom'){
   const q=question(current,!!attempt)
   zoom=modal(names[current.id],row(ib('缩小','minus','ZoomOut'),'<output></output>',ib('放大','plus','ZoomIn'),btn('适应屏幕','fit'))+'<div class="rd-pan">'+q.svg.replaceAll('rdmetal','rdmetalzoom')+'</div>','rd-full')
   let scale=1
   const pan=$('.rd-pan',zoom),pic=$('svg',pan)
   function resize(next){
    const w=pan.clientWidth,h=pan.clientHeight,base=Math.min(w,h*2.5)
    const pos=pic.style.width?(pan.scrollLeft+w/2)/Math.max(pic.clientWidth,w):.5
    scale=Math.min(Math.max(1,next),8)
    pic.style.width=base*scale+'px'
    pan.scrollLeft=pos*pic.clientWidth-w/2
    $('output',zoom).textContent=Math.round(scale*100)+'%'
   }
   const observer=new ResizeObserver(()=>resize(scale))
   observer.observe(pan)
   zoom.addEventListener('close',()=>observer.disconnect(),{once:true})
   act(zoom,k=>resize(k==='plus'?scale*1.5:k==='minus'?scale/1.5:1))
   resize(pan.clientWidth<600?2.2:1)
   return
  }
  if(a==='test'){mode='test';queue=shuffled(ids);score=0}
  if(a==='weak')mode='weak'
  if(a==='stop'||a.startsWith('pick-'))mode='single'
  if(a.startsWith('retry-')){
   mode='retry'
   const {id,seed}=data.errors[+a.split('-')[1]]
   current={id:String(id),seed}
  }else{
   if(mode==='retry')mode='single'
   current=sample(mode==='test'?queue.shift():mode==='weak'?weak():a.split('-')[1]||current.id)
  }
  attempt=null
  draw()
  if($('.rd-grid',root).getBoundingClientRect().top<0)root.scrollIntoView({block:'start'})
 })
 draw()
 return ()=>{off();zoom?.close()}
}



