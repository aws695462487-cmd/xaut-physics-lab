
const ink='#213944', teal='#087768', orange='#b9541c', grid='#ccdbd9', paper='#fffefa'
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const stroke=(d,c=ink,w=2,dash='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''}/>`
const line=(x,y,X,Y,...style)=>stroke(`M${x} ${y}L${X} ${Y}`,...style)
const guide=d=>stroke(d,orange,1.7,'5 5')
const txt=(x,y,t,c=ink,s=17,a='middle')=>`<text x="${x}" y="${y+0.34*s}" text-anchor="${a}" fill="${c}" font-size="${s}">${t}</text>`
const dot=(x,y,c=ink,r=4,b=c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${b}" stroke-width="2"/>`
const box=(x,y,w,h,c=ink,r=0,f=paper)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${c}" stroke-width="2"/>`
const turn=(x,y,a,shape)=>`<g transform="translate(${x} ${y}) rotate(${a})">${shape}</g>`
const head=(x,y,a,c=ink)=>turn(x,y,a,`<path d="M0 0L-11 -4V4Z" fill="${c}"/>`)
const arrow=(x,y,X,Y,c=ink)=>line(x,y,X,Y,c)+head(X,Y,Math.atan2(Y-y,X-x)*180/Math.PI,c)
const trace=(n,point,c=teal)=>stroke(series(n+1,i=>(i?'L':'M')+point(i/n).map(x=>x.toFixed(2)).join(' ')),c,3.3)
const axes=(x,y,X,Y)=>arrow(x,y,X,y)+arrow(x,y,x,Y)
const meter=(x,y,m)=>dot(x,y,paper,22,teal)+txt(x,y,m,teal,21)
const resistor=(x,y,a=0)=>turn(x,y,a,box(-25,-9,50,18))
const tau=Math.PI*2
function circuit(name){
 if(name==='bridge')return stroke('M240 34H48V145M48 155V266H240L385 150L240 34L95 150L240 266M95 150H385M30 145H66M39 155H57')
   +txt(20,130,'+',orange)+txt(20,172,'−')+txt(25,99,'E')
   +meter(240,150,'G')
   +resistor(167.5,92,-38.66)+resistor(167.5,208,38.66)+resistor(312.5,92,38.66)+resistor(312.5,208,-38.66)
   +txt(144,64,'R₁')+txt(144,237,'R₂')+txt(337,64,'Rₓ')+txt(337,237,'Rₛ')
   +[[240,34,'A',240,15],[95,150,'B',94,129],[240,266,'C',240,284],[385,150,'D',406,150]].map(([x,y,l,X,Y])=>dot(x,y)+txt(X,Y,l,teal,19)).join('')
 const amp=name==='ammeter'
 let svg=stroke('M54 64V213H202M278 213H426V64H54')
    +box(202,192,76,42,ink,5)+txt(240,213,'可调源')+txt(189,195,'+',orange)+txt(291,195,'−')
    +txt(88,45,'+',orange)+meter(122,64,'G')
 if(amp)svg+=stroke('M69 64V140H188V64')+resistor(128,140)+txt(128,115,'R 并')+txt(122,24,'1 mA',teal)
    +dot(69,64)+dot(188,64)+meter(262,64,'A')+txt(229,45,'+',orange)+txt(262,108,'标准表')+resistor(366,64)+txt(366,108,'保护电阻')
    +txt(239,251,'5 mA 量程 · 表头满偏时分流 4 mA',teal)
 else svg+=resistor(287,64)+txt(287,34,'R 串')+line(54,137,426,137)+dot(54,137)+dot(426,137)+meter(240,137,'V')+txt(207,117,'+',orange)+txt(310,114,'标准表')+txt(240,251,'R 串 = U / Ig − Rg',teal)
 return svg
}
function scope(name){
 const xy=name==='liss'||name==='three', triple=name==='three'
 return box(40,10,400,320,grid,4,'#f6fbf8')
   +series(9,i=>line(80+40*i,10,80+40*i,330,grid,1.3))
   +series(7,i=>line(40,50+i*40,440,50+i*40,grid,1.3))
   +stroke('M40 170H440M240 10V330','#718b8a',1.6)
   +series(49,i=>line(48+i*8,167,48+i*8,173,ink,1))
   +series(39,i=>line(237,18+i*8,243,18+i*8,ink,1))
   +txt(456,170,xy?'X':'t')+txt(221,26,xy?'Y':'U')
   +trace(640,t=>{
    const y=Math.sin(2.5*t*tau)
    return xy?[240+125*Math.sin((triple?3:2)*tau*t),170-125*Math.sin(tau*t+(triple?tau/8:0))]:[40+400*t,170-80*(name==='half'?Math.max(0,y):y)]
   })+(triple?txt(240,349,'fY ∶ fX = 1 ∶ 3',teal):'')
}
function rect(){
 return series(3,i=>{
   const y=66+i*109
   return series(5,j=>line(94+80*j,y-43,94+80*j,y+41,grid,1.5))+axes(94,y,447,y-50)+txt(462,y,'t')+txt(76,y-48,'U')
    +txt(39,y-10,['输入','半波','全波'][i])+txt(39,y+16,i===2?'T/2':'T',orange)
    +trace(400,t=>{const s=Math.sin(t*tau*2);return [94+320*t,y-38*[s,Math.max(0,s),Math.abs(s)][i]]})
  })+txt(254,331,'T')+txt(414,331,'2T')
}
function phase(){
 return series(5,i=>{
   const x=50+95*i
   return line(x-43,64,x+43,64,grid)+line(x,21,x,107,grid)+txt(x,130,['0','π/2','π','3π/2','2π'][i])
    +(i%2?dot(x,64,'none',34,teal)+head(x+(i===1?6:-6),30,i===1?0:180,orange):line(x-34,i===2?30:98,x+34,i===2?98:30,teal,3.5))
  })
}


function plot(name,answer){
 const axis=axes(60,220,455,12)
 switch(name){
 case 'photo':
  return axis+txt(30,24,'Uₛ / V')+txt(391,269,'ν / (10¹⁴ Hz)')+txt(46,235,'0')
   +guide('M60 160H324V220M60 78H412V220')
   +line(60+44*(6-.6/.41),220,438.4,53.4,teal,3.4)
   +txt(30,160,'0.60')+txt(30,78,'1.42')+txt(324,238,'6.0')+txt(412,238,'8.0')
   +dot(324,160,orange)+dot(412,78,orange)+(answer?txt(260,239,'ν₀',teal,20)
   +txt(181,99,'图上斜率 0.41 V',teal)+txt(181,130,'ΔUₛ / Δν = h / e',teal)+txt(165,263,'ν₀ = W / h',teal):'')
 case 'fh':
  return axis+txt(99,24,'板极电流')+txt(373,268,'加速电压 U / V')+
   series(6,i=>line(60+72*i,220,60+72*i,226)+txt(60+72*i,239,i*12))
   +guide('M216 220V64M288 220V64')
   +arrow(216,66,288,66,orange)+head(216,66,180,orange)+txt(252,46,'ΔU',orange)
   +stroke('M60 220C105 220 115 161 144 161C159 161 157 195 174 195S199 128 216 128S230 175 246 175S273 97 288 97S302 153 318 153S342 66 360 66S374 130 390 130S417 35 432 35Q442 35 448 68',teal,3.4)
 case 'iv':
  return axes(182,220,453,18)+line(22,220,182,220)+txt(159,23,'I')+txt(452,242,'U')+txt(180,239,'0')
   +stroke('M24 220H85C130 220 149 159 204 105S318 49 436 49',teal,3.4)
   +dot(85,220,orange)+txt(85,241,'−Uₛ',orange)+txt(377,27,'饱和区',teal)
 case 'mag':{
  const x=255+14*Math.log(3)
  return axis+txt(103,22,'Iₐ / μA')+txt(430,244,'Iₛ / A')+txt(45,237,'0')
   +guide(`M60 180H${x}V220`)+trace(400,t=>[60+t*376,220-160/(1+Math.exp((60+t*376-255)/14))])
   +txt(32,60,'I₀')+txt(32,180,'I₀/4',orange)+dot(x,180,orange)+txt(x,241,'I꜀',orange,20)
   +txt(142,88,'平台',teal)+txt(321,118,'急降段',teal)+arrow(289,121,256,139,teal)
 }
 case 'cal':{
  const points=[0,-6,-8,7,-8,8].map((v,i)=>[73+i*71,146-v*12])
  return series(9,i=>line(73,50+i*24,444,50+i*24,grid,1.3)+txt(39,50+i*24,((8-i*2)/1000).toFixed(3),ink,15))
   +series(6,i=>line(73+i*71,50,73+i*71,252,grid,1.3)+txt(73+i*71,266,i))
   +arrow(73,255,73,13)+arrow(73,146,460,146)+txt(150,18,'改正数 / mA')+txt(364,292,'改装电流 / mA')
   +stroke('M'+points.join('L'),teal,3)+points.map(([x,y])=>dot(x,y,orange)).join('')
 }
 }
}
function sound(){
 return box(14,22,185,100,teal,8)+box(281,22,185,100,teal,8)
 +txt(106,49,'连续波主机',teal,19)+txt(373,49,'示波器 · X–Y',teal,19)
 +txt(59,92,'换能器')+txt(151,92,'波形输出')+txt(330,92,'CH1 / X')+txt(421,92,'CH2 / Y')
 +stroke('M59 122V211H115M151 122V152H330V122M365 211H421V122')
 +[59,151,330,421].map(x=>dot(x,122,orange)).join('')
 +box(115,190,53,42)+box(312,190,53,42)+stroke('M168 184V238M312 184V238',teal,6)
 +txt(141,257,'发射')+txt(338,257,'接收')+arrow(199,211,284,211,orange)+txt(241,190,'声波',orange)
}
function grating(){
 return box(139,27,13,236,teal)+series(23,i=>line(139,35+i*10,152,35+i*10,teal,1))
 +arrow(17,145,139,145)+txt(77,120,'正入射')
 +arrow(152,145,408,145)+arrow(152,145,395,30,teal)+arrow(152,145,395,260,teal)
 +txt(428,145,'0 级')+txt(429,25,'+1 级',teal)+txt(429,264,'−1 级',teal)
 +stroke('M224 111A80 80 0 0 1 232 145M306 72A171 171 0 0 1 306 218',orange,2.5)
 +txt(251,123,'φ',orange,20)+txt(350,177,'2φ',orange,20)+txt(86,244,'光栅',teal)
 +txt(220,265,'d sin φ = λ')
}
function lever(){
 // Reverse ray from telescope. Mirror and lever rotate clockwise by 10°.
 return stroke('M83 45V238M350 28V210H450',ink,3)
 +series(20,i=>line(83,46+10*i,i%5?75:69,46+10*i))
 +txt(81,22,'标尺')+txt(421,21,'平面镜')
 +turn(350,210,10,stroke('M0 -182V0H100',teal,3.6))
 +stroke('M350 210L367.36 111.52M350 210V110',grid,1.4)
 +stroke('M350 87A123 123 0 0 1 371.36 88.87',orange,2.5)
 +txt(362,65,'α',orange,19)
 +line(83,210,350,210,ink,2.5)+head(254,210,0)+head(145,210,180)
 +arrow(350,210,83,112.82,teal)+dot(350,210)+txt(326,234,'前足')
 +stroke('M255 210A95 95 0 0 1 260.73 177.51',orange,2.3)+txt(225,188,'2α',orange)
 +stroke('M68 113H51V210H68M443 210H463V227.36H443',orange)
 +txt(29,160,'Δn',orange)+txt(448,248,'ΔL',orange)
 +txt(399,195,'b')+txt(189,234,'入射与原反射线')
 +arrow(83,262,350,262)+head(83,262,180)+txt(216,281,'D')
}
const figures={
 pot:['三端变阻器',143,()=>line(76,96,404,96)+box(147,82,186,28)
  +arrow(216,28,216,82,teal)+dot(216,28,paper,5,teal)+txt(260,28,'滑片',teal)
  +[76,404].map(x=>dot(x,96,paper,5)+txt(x,65,'固定端')).join('')],
 bridge:['电桥接线',300,circuit],ammeter:['电流表改装与校准',275,circuit],voltmeter:['电压表改装与校准',275,circuit],
 sine:['示波器读数',340,scope],half:['示波器读数',340,scope],liss:['X–Y 轨迹',340,scope],three:['X–Y 轨迹',370,scope],
 phase:['相位差与轨迹',150,phase],rect:['理想整流波形对照',350,rect],
 fh:['板极电流曲线',288,plot],iv:['光电流曲线',265,plot],photo:['遏止电压与频率',290,plot],
 mag:['磁控特性',265,plot],cal:['改正曲线',315,plot],sound:['相位法接线',277,sound],
 grating:['正入射衍射',290,grating],lever:['光杠杆光路',300,lever]
}
export function diagram(name,answer=false){
 if(!Object.hasOwn(figures,name))return ''
 const [title,height,draw]=figures[name]
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 ${height}" role="img" aria-label="${title}" style="display:block;width:100%;max-width:600px;height:auto;margin:auto;background:${paper};font-family:'Microsoft YaHei',sans-serif" stroke-linejoin="round" stroke-linecap="round"><title>${title}</title>${draw(name,answer)}</svg>`
}



