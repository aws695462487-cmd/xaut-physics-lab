import {ivory,dark,red} from './elec.js'
import {crtFrame,crtGrid,printPanel,surround} from './scopeFinish.js'
import {clamp} from './physics.js'
const blue='#244e73'
function crt(c,W,H,s,o,t){
 crtGrid(c,W,H,s.power)
 const d=W/10
 c.translate(W*.5,H*.5)
 if(!s.power||!s.light||!o.xy&&!o.triggered&&s.auto)return
 const blur=Math.abs(s.focus-50)*.26
 c.lineWidth=3.4+blur;c.lineJoin=c.lineCap='round';c.shadowBlur=10+blur;c.shadowColor='#20ffa3'
 c.globalAlpha=clamp(s.light/61,0,1)/(1+.055*blur)
 if(o.xy&&!s.z&&!s.gen){
  c.fillStyle='#acffd5';c.beginPath();c.arc(s.xp*d,-s.yp2*d,3.5+blur*.65,0,Math.PI*2);c.fill();return
 }
 const path=(mode)=>{
  const duration=o.xy?.04:o.ms*.01
  const phase=o.phaseAt(t)
  c.beginPath()
  for(let i=0;i<=2400;i++){
   const dt=i/2400,tx=phase+duration*dt
   const X=o.x(tx),Y=o.y(tx)
   const x=s.xp+(o.xy?X:(dt-.5)*10),y=o.xy?Y+s.yp2:mode===0?X+s.yp1:mode===1?Y+s.yp2:X+Y+s.yp1+s.yp2
   if(!i)c.moveTo(d*x,-d*y)
   else c.lineTo(d*x,-d*y)
  }
  c.strokeStyle='#20ff9f';c.stroke()
  c.save();c.shadowBlur=0;c.lineWidth=1.7;c.strokeStyle='#c3ffe2';c.stroke();c.restore()
 }
 if(!o.xy&&s.mode===2){path(0);path(1)}else path(s.mode)
}
function stand(k,f){
 // Support the rear of the chassis and run the folding bail down to the bench.
 const a=f.parent,plastic='#cfc6a5'
 for(const i of [-1,1]){
  k.cyl(a,i*144.57,-103.5,-124.56,12,23,'#373939')
  k.cyl(a,i*188,-6,-29,19,12,plastic,'x')
  k.cyl(a,i*194,-6,-29,13,2,'#b0a888','x')
  const leg=k.group(a,i*189,-57,99)
  leg.rotation.x=Math.atan2(102,256)
  k.box(leg,0,0,0,10,14,279,plastic,3)
  k.box(leg,i*4.94,0,0,.3,7,252,'#9f9779')
 }
 k.box(a,0,-108,227,388,14,28,plastic,3)
 k.box(a,0,-101,215,366,2,4,'#e1d7ba',1)
 const grip=k.texture(a,0,-100.7,228,117,19,(c,W,H)=>{
  for(let i=0;i<20;i++){
   c.fillStyle='#655d4a';c.fillRect(i*W/20,0,W/42,H)
   c.fillStyle='#373428';c.fillRect(i*W/20,0,W/55,H)
  }
 },512)
 grip.rotation.x=-Math.PI/2
}
function led(k,p,x,y,key,color='#cfff35'){
 k.cyl(p,x,y,.84,2.65,1.68,'#575644','z')
 const a=k.ball(p,x,y,1.6,1.94,'#33392b'),off=a.material,on=off.clone()
 on.emissive.set(color);on.emissiveIntensity=1.4
 const bloom=k.texture(p,x,y,3.62,14,14,(c,W,H)=>{
  const g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2)
  g.addColorStop(0,'#fffec7');g.addColorStop(.23,color+'bf');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(0,0,W,H)
 },64)
 bloom.renderOrder=5
 return s=>{bloom.visible=!!s[key];a.material=s[key]?on:off}
}
function jack(k,p,x,y,id){
 const metal=k.mat('#c0bdb0',.72,.24)
 k.cyl(p,x,y,1.6,8,3.2,metal,'z',6)
 k.cyl(p,x,y,3.5,7,1.5,'#55544c','z')
 const port=k.port(p,x,y,4,id,'',metal,5.6)
 k.cyl(port,0,0,4.8,6,1.4,metal,'z')
 k.cyl(port,0,0,8.27,3.8,.33,'#dedbd0','z')
 k.cyl(port,0,0,8.49,1.66,.22,'#222320','z')
}
// All three benches share the same chassis and front-panel geometry.
// Bind only controls and terminals supported by the current physical experiment.
export function gos620(k,parent,x,y,front,moves,config){
 const {trace,keys,voltages,scale,unit,slots={},bail=false}=config
 const f=k.case(parent,x,y,front-173,366,168,346,'','#c7c5b8','#dfded3')
 const keyOf=id=>keys?keys[id]:id
 const parts={}
 f.userData.gos620=true
 k.gos620={face:f,parts}
 if(bail)stand(k,f)
 crtFrame(k,f,-94,10,135,108,trace)
 surround(k,f,81,0,189,154,4,4.2,'#d6cbaa')
 const shell='#d5c9a7'
 k.cyl(f,-96,-67,1.1,3.4,2.2,dark,'z')
 k.cyl(f,-96,-67,2.3,2.3,.4,'#10100e','z')
 parts.power=k.button(f,-33,-66,.3,13,8,keyOf('power'),'',shell)
 moves.push(led(k,f,-55,-70,keyOf('power')))
 const voltage=voltages.map(n=>String(n).replace(/^0\./,'.'))
 const times=scale.map(s=>String(s).replace(' ms','').replace(/^0\./,'.').replace('–','-'))
 printPanel(k,f,362,164,({text,bar,strip,ticks,ink})=>{
  bar(-94,76,144,8.5,'#eeeae0',1.3)
  bar(-158,76,11,6,blue,.5);text(-158,76,'GW',4.2,'#f3efe2')
  text(-142,76,'INSTEK',5.2,blue);text(-88,76,'OSCILLOSCOPE      GOS-620',5)
  text(-33,76,'20MHz',4.7,blue)
  text(-96,-58,'TRACE ROTATION',3.5)
  bar(-55,-60,20,6,ink,.8);text(-55,-60,'POWER',4,'#f6efdc')
  text(-33,-75,'I      O',3.5)
  strip(43,72,103,'HORIZONTAL');strip(136,72,75,'TRIGGER')
  strip(81,1,184,'VERTICAL');bar(95,37,.48,66)
  bar(81,-12,.46,19);bar(81,-53,.46,6)
  ticks(68,37,14,times);text(68,61,'TIME/DIV',4.5)
  text(68,13,unit,4.3,blue)
  text(5,46,'◀ POSITION ▶',3.65);text(35,46,'SWP. VAR.',3.9)
  text(35,20,'◀ CAL',3.2)
  text(9,24,'×10 MAG',3.65)
  text(109,31,'LEVEL',3.8);text(132,31,'SLOPE',3.65)
  text(156,33,'TRIG IN',4);text(156,28.5,'1 MΩ / 25 pF',3.2)
  text(81,-25,'MODE',4)
  text(99,-40,'CH2 INV',3.5)
  text(81,-59,'GND',3.7)
  for(let [x,sign,i] of [[14,1,1],[148,-1,2]]){
   ticks(x,-25,11,voltage);text(x,-5,'VOLTS/DIV',3.9)
   text(x,-48,'CH'+i,4.8);bar(x+11,-48,7,5,blue,.6);text(x+11,-48,i===1?'X':'Y',3.7,ivory)
   text(x,-54,'1 MΩ / 25 pF',3.2)
   text(x+sign*35,-9,'▲ POSITION ▼',3.5)
   text(x+sign*35,-33,'VAR',3.7)
   text(x+sign*35+10,-48,'CAL',3.2)
   ticks(x+sign*35,-43,5,null,6)
   bar(x+sign*55,-14,5.7,5.7,'#262522',3)
   text(x+sign*62,-14,'DC',3.2);text(x+sign*62,-18,'BAL',3.2)
  }
  for(const [x,y] of [[-152,-68],[-120,-68],[5,33],[35,33],[109,18],[49,-21],[113,-21]])ticks(x,y,6,null,6)
  text(-152,-57,'INTEN',4);text(-120,-57,'FOCUS',4)
  text(120,64,'MODE',3.8);text(157,64,'SOURCE',3.8)
  for(const [x,y,key,labels] of [[126,51,'auto',['AUTO','NORM']],[164,49,'trig',['CH1','CH2','LINE','EXT']],[85,-39,'mode',['CH1','CH2','DUAL','ADD']],[43,-65,'couple1',['AC','GND','DC']],[119,-65,'couple2',['AC','GND','DC']]]){
   const group=k.group(f,x,y,.36),step=key==='auto'?10:6.45,height=(labels.length-1)*step
   k.box(group,0,0,.7,3,height+5,1.4,dark,.7)
   const tip=k.box(group,0,0,4,11,5,7,shell,2)
   parts[key]=group
   const id=keyOf(key)
   if(id){
    k.bind(group,id)
    moves.push(s=>tip.position.y=height/2-step*(slots[key]?.indexOf(s[id])??s[id]))
   }else tip.position.y=height/2
   const side=key==='couple1'?1:-1
   labels.forEach((s,i)=>text(x+side*12,y+height/2-step*i,config.xy&&key==='mode'&&i===3?'X-Y':s,3.6,ink,11))
  }
 },2560)
 for(const [x,y,r,key] of [[-152,-68,6,'light'],[-120,-68,6,'focus'],[5,33,6,'xp'],[35,33,6,'sweep'],[68,37,14,'timebase'],[109,18,6,'level'],[14,-25,11,'sy1'],[148,-25,11,'sy2'],[49,-21,6,'yp1'],[113,-21,6,'yp2'],[49,-43,5,'var1'],[113,-43,5,'var2']]){
  const knob=parts[key]=k.knob(f,x,y,.4,r,keyOf(key),'',key.startsWith('var')?'#706856':shell)
  if(r>=10)knob.scale.set(.87,.87,.56)
 }
 for(const [x,y,key] of [[9,14,'mag'],[132,18,'slope'],[99,-49,'invert']])parts[key]=k.button(f,x,y,.4,8,6,keyOf(key),'',shell)
 for(let [x,y,key] of [[156,17,'ext'],[14,-66,'ch1'],[148,-66,'ch2'],[81,-69,'ground']])jack(k,f,x,y,keyOf(key))
}
function zlDial(c,W,H,s,o){
 c.scale(W/800,H/650)
 const g=c.createLinearGradient(0,0,0,398)
 g.addColorStop(0,'#c7c8bb');g.addColorStop(.15,'#efeee3');g.addColorStop(1,'#deded4')
 c.fillStyle=g;c.fillRect(0,0,800,650)
 c.fillStyle=c.strokeStyle='#282723';c.textAlign='center';c.font='24px Arial'
 c.fillText('GB/T 7676–98',107,39);c.fillText('85C1',104,345)
 c.fillText('2.5   ⊥   ☆',694,345);c.font='bold 88px Arial';c.fillText('V',400,258)
 c.fillRect(370,270,60,7)
 for(let i=0;i<3;i++)c.fillRect(370+22*i,282,16,5)
 c.save();c.translate(400,492);c.lineWidth=3.6;c.beginPath()
 c.arc(0,0,354,-Math.PI/2-.9,-Math.PI/2+.9);c.stroke()
 for(let i=0;i<=30;i++){
  c.save();c.rotate((i/30-.5)*1.8)
  c.lineWidth=i%10?2.1:4;c.beginPath();c.moveTo(0,-354);c.lineTo(0,i%10?(i%2?-371:-379):-395);c.stroke()
  if(i%10===0){c.font='36px Arial';c.fillText(i/2,0,-409)}
  c.restore()
 }
 const u=!s.z?0:s.dc?o.w.m:o.w.A/Math.sqrt(2)
 c.rotate((clamp(u/15,0,1)-.5)*1.8)
 c.strokeStyle='#ae2819';c.shadowColor='#36251475';c.shadowOffsetX=3;c.shadowOffsetY=4
 c.beginPath();c.moveTo(0,0);c.lineTo(0,-364);c.stroke();c.restore()
 c.fillStyle='#39372d';c.beginPath();c.arc(400,435,72,Math.PI,2*Math.PI);c.fill()
 c.fillStyle='#c9c6b7';c.fillRect(0,386,800,264)
 c.fillStyle='#f1edda';c.fillRect(0,386,800,8)
 c.fillStyle='#8e8b7a';c.fillRect(0,397,800,4)
 c.fillStyle='#898774';c.beginPath()
 for(let j=0;j<12;j++)for(let i=0;i<39;i++)c.rect(12+i*20,408+j*20,14,14)
 c.fill();c.fillStyle='#e2dfca';c.beginPath()
 for(let j=0;j<12;j++)for(let i=0;i<39;i++)c.rect(12+i*20,408+j*20,13,10)
 c.fill()
 for(let [x,y,r] of [[400,556,45],[64,482,21],[736,482,21]]){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=r===45?'#191b1f':'#695b44';c.fill()
  c.strokeStyle='#f4efd0';c.lineWidth=3;c.stroke()
  c.fillStyle='#0c0e11';c.fillRect(x-r*.68,y-4,r*1.36,8)
 }
}
function rectifier(k,z,moves){
 const silver=k.mat('#bdb9ad',.72,.24),brass=k.mat('#d9b368',.66,.33)
 printPanel(k,z,273,130,({text,bar,c,ink})=>{
  c.font='bold 10.6px SimSun,serif';c.textAlign='center';c.fillStyle='#211e1c';c.fillText('Z L – 2  整 流 波 形 仪',0,-46)
  c.font='bold 8px SimSun,serif';c.fillText('西 安 理 工 大 学',-8,54)
  text(-109,-33,'电源',4.4);text(-63,-32,'开',5);text(-63,-57,'关',5)
  text(64,-31,'＋',6,red);text(102,-31,'−',6)
  text(83,-31,'输 出',5)
  for(let i=0;i<4;i++){
   const x=-6+i*39
   text(x,24,['整流','全波','一次滤波','二次滤波'][i],5.7)
   text(x,-12,['交流','半波','断','断'][i],5.3)
   const g=c.createRadialGradient(x,-7,6,x,-7,22)
   g.addColorStop(0,'#46391640');g.addColorStop(1,'#49301500');bar(x,7,44,44,g)
  }
 },1664)
 k.box(z,-80,7,4,84,68,8,'#bfbba8',2)
 k.screen(z,-80,7,8.24,80,64,zlDial,800)
 moves.push(led(k,z,-109,-46,'z','#ff541e'))
 for(const [x,y,key] of [[-6,7,'dc'],[33,7,'full'],[72,7,'f1'],[111,7,'f2'],[-63,-45,'z']]){
  const base=k.bind(k.group(z,x,y,.4),key)
  k.cyl(base,0,0,1.1,7,2.2,'#5d5141','z')
  k.cyl(base,0,0,3.2,6.45,2.4,silver,'z',6)
  k.cyl(base,0,0,5.2,4.8,2.1,silver,'z')
  k.ball(base,0,0,5.7,3.6,'#38342d')
  const lever=k.group(base,0,0,6),metal=key==='f2'||key==='dc'?brass:silver
  k.cyl(lever,0,0,7,1.72,14,metal,'z')
  k.cyl(lever,0,0,13,2,5,metal,'z')
  k.ball(lever,0,0,15.5,2,metal)
  moves.push(s=>lever.rotation.x=s[key]?-.59:.59)
 }
 for(let [x,id,col] of [[64,'plus',red],[102,'minus',dark]]){
  const a=k.port(z,x,-45,0,id,'',col,7)
  k.cyl(a,0,0,3,8,5,col,'z')
  k.cyl(a,0,0,9.9,4.8,1.6,brass,'z',8)
  k.cyl(a,0,0,10.8,2.7,.3,dark,'z')
 }
}
function generator(k,m,moves){
 const steel=k.mat('#a7a9a3',.74,.33),mute='#646b70',pvc='#dcd4b9'
 surround(k,m,0,-5,274,78,4.8,5.3,'#d9d2b9')
 k.display(m,-82,20,0,87,18,(s,o)=>s.gen?o.f.toFixed(1):'','#62ffc2',6)
 moves.push(led(k,m,-33,18,'gen','#4cffb8'))
 const bank=(x,key,labels,title,text,strip)=>{
  const mid=x+(labels.length-1)*6.45
  k.bind(k.group(m,mid,19,0),key)
  strip(mid,32,13*labels.length,title,3.7)
  labels.forEach((s,i)=>{
   const X=x+i*12.9
   text(X,27,s,key==='wave'?5:3.6)
   const base=k.bind(k.group(m,X,18,.25),key+'Pick'+i)
   k.box(base,0,0,1,9.7,14.3,2,dark,.85)
   const cap=k.box(base,0,0,5,8.1,12.5,8,pvc,.9)
   const up=cap.material,down=k.mat('#b1a588')
   moves.push(s=>{cap.position.z=s[key]===i?.5:4.9;cap.material=s[key]===i?down:up})
  })
 }
 printPanel(k,m,285,96,({text,bar,ticks,strip,ink})=>{
  bar(-41,42,169,8.6,'#f1efe3',1)
  text(-41,42,'MFG-8216A   FUNCTION GENERATOR   3MHz',5.9,ink,161)
  text(-33,25,'Hz',3.8)
  bank(-18,'range',['1','10','100','1k','10k','100k','1M'],'RANGE (Hz)',text,strip)
  bank(92,'wave',['∿','△','⊓'],'FUNCTION',text,strip)
  for(const [i,name] of ['FREQUENCY','FINE','CMOS LEVEL','DC OFFSET','AMPL / INV','SYM'].entries()){
   const x=-105+i*42
   text(x,6,name,4.1,i===2||i===5?mute:ink)
   ticks(x,-6,8,null,9)
  }
  text(7,-15,'−',4);text(35,-15,'+',4)
  strip(-117,-20,31,'POWER',3.8);strip(-66,-20,64,'COUNTER',3.8)
  strip(4,-20,33,'ATT',3.8)
  text(-63,-26,'INT',3.2,mute);text(-48,-26,'0 dB',3.2,mute)
  text(-85,-40,'INPUT',3.3,mute)
  text(-2,-26,'20 dB',3.2);text(11,-26,'40 dB',3.2)
  bar(78,-20,110,5,'#303943',.6)
  text(44,-20,'OUTPUT (50Ω)',3.75,'#f7f6e9')
  text(82,-20,'TTL / CMOS OUT',3.4,'#d8d9d5');text(118,-20,'VCF IN',3.4,'#d8d9d5')
  for(let x of [-100,-30,23,65,102])bar(x,-32,.38,19,mute)
 },1664)
 for(const [i,id] of ['coarse','fine',null,'offset','ampl',null].entries()){
  const x=-105+i*42
  if(id)k.knob(m,x,-6,.5,8,id,'',pvc)
  else{
   k.cyl(m,x,-6,4.9,7.7,9.8,'#bfbba8','z',24)
   k.cyl(m,x,-6,10,6,1.6,'#d7d0bd','z')
  }
 }
 for(let x of [-85,82,118]){
  k.cyl(m,x,-32,4,6.8,8,steel,'z',20)
  k.cyl(m,x,-32,8.5,4.8,1,dark,'z')
  k.cyl(m,x,-32,9.2,2.6,.55,ivory,'z')
  k.cyl(m,x,-32,9.6,1.4,.33,dark,'z')
 }
 for(let x of [-63,-48])k.box(m,x,-34,3.7,7,10,7.4,'#bfbba8',1)
 k.button(m,-117,-32,.45,9,12,'gen','',red)
 const att=k.bind(k.group(m,4.5,-34,.34),'att')
 k.box(att,0,0,.1,22,11,.4,'#797969')
 for(let i=0;i<2;i++){
  const x=i?6.5:-6.5
  k.box(att,x,0,1,9,11,2,dark,.8)
  const cap=k.box(att,x,0,4.4,7,9,8,pvc,.7)
  const up=cap.material,down=k.mat('#b1a588')
  moves.push(s=>{cap.position.z=s.att===i+1?.5:4.4;cap.material=s.att===i+1?down:up})
 }
 jack(k,m,44,-32,'out')
}
export default function buildScope(k,variant,controls){
 const moves=[]
 gos620(k,k.root,-147,115,-11,moves,{trace:crt,bail:true,voltages:[.005,.01,.02,.05,.1,.2,.5,1,2,5],scale:controls.timebase.options,unit:'ms'})
 const z=k.case(k.root,204,variant?181:75,variant?-146:-165,277,134,244,'','#b6b1a5','#d9d3c1')
 rectifier(k,z,moves)
 const m=k.case(k.root,204,variant?57:199,variant?-180:-165,289,98,287,'','#c6c5ba','#d6d5c9')
 generator(k,m,moves)
 return (s,o)=>moves.forEach(update=>update(s,o))
}

