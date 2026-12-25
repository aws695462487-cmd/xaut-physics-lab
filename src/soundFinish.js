import {printPanel} from './scopeFinish.js'
import {clamp} from './physics.js'

// Front panel BNC leads. Strain relief and the first bend leave each socket along its normal.
export function soundRoute(v){
 const center=v?259:-284
 return function route(id1,id2,p,q,u,r){
  const pt=(x,y,z)=>p.clone().set(x,y,z)
  const bridge=['s1','s2'].includes(id1)||['s1','s2'].includes(id2)
  const reverse=bridge?!['s1','s2'].includes(id1):['x','y'].includes(id1)
  const [a,b,c,d]=reverse?[r,u,q,p]:[p,q,u,r]
  const from=reverse?id2:id1,to=reverse?id1:id2
  const extension=b.clone().addScaledVector(b.clone().sub(a).normalize(),19)
  let path
  if(bridge&&['x','y'].includes(to)){
   path=[a,b,extension,pt(b.x+16,b.y+22,169),pt(b.x+35,149,190),pt(b.x+51,33,199),
    pt(.74*b.x+.26*c.x,7,221),pt(.45*b.x+.55*c.x,4,232),pt(c.x-21,6,173),pt(c.x,21,135),c,d]
  }else if(bridge){
   const h=from==='s1'?0:1,dx=v?1:-1
   path=[a,b,extension,pt(b.x+dx*31,233+21*h,134+25*h),pt(.68*b.x+.32*c.x,252+23*h,148+25*h),
    pt(.33*b.x+.67*c.x,224+16*h,160+30*h),pt(c.x-18,181-7*h,139+22*h),c,d]
  }else if(['tx','ref','out','rx'].includes(from)&&['x','y'].includes(to)){
   const n=to==='x'?0:1
   path=[a,b,pt(b.x+4,180,132+n*16),pt(center-26+n*12,171,148+n*23),pt(center-15+n*10,110,164+n*25),
    pt(center-10+n*13,44,177+n*17),pt(center+14+n*55,7,184+n*25),pt(c.x+26,8,148),pt(c.x+16,20,118),c,d]
  }
  return reverse?path?.reverse():path
 }
}
export function sourcePanel(k,a,v,freq){
 const metal=k.mat('#dddad0',.53,.31)
 const blue=v?'#27334b':'#7d2e26',pal=v?'#e2e2df':'#efe7d7',dark='#22272a'
 printPanel(k,a,298,104,({bar,text,ticks,strip})=>{
  bar(0,0,298,104,v?'#384155':'#bbad8a',4)
  bar(0,0,288,97,pal,7)
  bar(0,-37,287,21,v?'#414957':'#d4cdc2',4)
  bar(0,-33,287,13,v?'#414957':'#d4cdc2')
  text(-125,40,'HZDH',8,'#9c3e37')
  text(-54,40,v?'多功能声速测定仪信号源   SVX-7':'声速测定仪信号源',6.8,blue,111)
  text(94,40,'杭州大华仪器制造有限公司',4.7,blue,85)
  bar(-82,12,105,37,'#464241',3)
  for(let [i,str] of ['换能器','波形','波形','换能器'].entries()){
   const x=[-117,-94,-62,-39][i]
   bar(x,-14,20,8,'#b5afa3',3);bar(x,-14,19.3,7.3,pal,3)
   text(x,-14,str,4.3,dark,24.5)
  }
  for(let [i,s] of ['接收增益','连续强度','频率粗调','频率微调'].entries()){
   if(!v&&i===1)continue
   const x=-4+42*i
   text(x,-11,s,5,blue,30);ticks(x,-29,10,undefined,9)
   text(x-13,-40,'−',5,pal);text(x+13,-40,'+',5,pal)
  }
  text(-8,21,'kHz',5.3);text(-8,5,'μs',5.3)
  strip(29,28,40,'输出方式',4.4)
  text(14,16,'连续',4);text(14,7,'脉冲',4)
  strip(77,28,41,v?'接收指示':'强度',4.4)
  if(v)for(let [i,txt] of ['过强','适中','过弱'].entries())text(68,18-i*7,txt,4)
  text(117,28,'电源',5)
  text(-105,-42,'发 射 端',4.1,pal);text(-50,-42,'接 收 端',4.1,pal);bar(57,-42,v?130:102,.5,pal)
 },1640)
 k.display(a,-82,12,1,100,32,(s,o)=>!s.on?'':s.mode?(o.us?.toFixed(1)??'-----'):freq(s).toFixed(3),'#ff505b',5)
 for(let [i,id] of ['tx','ref','out','rx'].entries()){
  const x=[-117,-94,-62,-39][i]
  k.cyl(a,x,-29,1.2,7,2.3,metal,'z',6)
  k.port(a,x,-29,2.4,id,'',metal,5.5)
 }
 k.button(a,35,11,1,11,11,'mode','',dark)
 k.button(a,116,11,1,18,12,'on','',v?'#bdbcb6':'#404346')
 const lamps=[0,1].map(i=>k.cyl(a,-21,21-i*16,1,2.8,2,dark,'z',24))
 const strength=v?[0,1,2].map(i=>k.cyl(a,82,18-i*7,1,1.85,2,dark,'z',20)):[]
 for(const [i,key] of ['gain','amp','f','df'].entries()){
  if(!v&&i===1)k.bind(k.box(a,77,12,3,13,11,5,dark,1),key)
  else k.knob(a,-4+42*i,-29,1,9.3,key,'',v?'#a2a19c':'#9a9890')
 }
 return (s,o)=>{
  lamps.forEach((l,i)=>l.material=k.mat(s.on&&s.mode===i?'#ff3945':'#411d1e'))
  strength.forEach((l,i)=>l.material=k.mat(s.on&&s.mode&&o.us!=null&&(o.stable?1:o.rec>=.47?0:2)===i?i===1?'#86e94e':'#ff3945':'#392322'))
 }
}
export function soundRail(k,rail,steel,scale){
 const edge=k.mat('#8e928f',.66,.25),ink='#252d31',cream='#e1decf',navy='#304564'
 const box=(...a)=>k.box(rail,...a),cyl=(...a)=>k.cyl(rail,...a)
 // The screw travels inside the housing. The two external feedthroughs stay fixed.
 box(0,12,0,461,12,166,cream,3);box(0,21,0,452,7,156,edge,2)
 box(0,83,-77,452,126,9,navy,2)
 box(0,167,-8,455,11,92,cream,2)
 const glazing=k.mat('#668bbb',.04,.16);glazing.transparent=true;glazing.opacity=.19;glazing.depthWrite=false
 box(0,76,81,446,106,2,glazing,.6)
 for(let sign of [-1,1]){
  box(226*sign,78,0,11,145,169,cream,2);box(226*sign,157,-10,11,31,92,cream,2)
  box(226*sign,149,58,11,44,57,cream,2).rotation.x=-.74
  box(226*sign,149,-57,11,44,57,cream,2).rotation.x=.74
  for(let j of [-1,1])box(211*sign,4,68*j,32,9,26,ink,2)
  for(let y of [24,125])k.screw(rail,226*sign,y,85,2.35)
 }
 cyl(0,53,-37,6,447,steel,'x');cyl(0,40,36,4.6,447,steel,'x')
 cyl(0,112,-42,6,447,edge,'x')
 const elements=[]
 for(let i of [0,1]){
  const u=k.group(rail,170,0,0),j=i?1:-1;elements.push(u)
  k.box(u,0,57,-25,37,27,50,edge,3)
  k.cyl(u,0,82,-5,12,49,steel,'y')
  k.cyl(u,0,86,7,25,45,steel,'x',64)
  k.cyl(u,22*j,86,7,25.6,4,edge,'x',64)
  k.cyl(u,25*j,86,7,22,3,ink,'x',64)
  k.cyl(u,27*j,86,7,18.5,1.2,'#c9ab6c','x',64)
  k.cyl(u,-19*j,86,7,25.5,3,edge,'x',64)
  k.tube(u,[[-23*j,86,7],[-32*j,95,6],[-32*j,123,-5],[-26*j,141,-15]],1.8,ink)
 }
 const face=k.group(rail,0,149,59);face.rotation.x=-.77
 k.box(face,0,0,-2,449,74,8,cream,2)
 k.label(face,-145,16,2.3,'SV-DH-7    声 速 测 定 仪',9,ink)
 k.label(face,-137,-16,2.3,'HZDH',12,'#9e4138')
 k.label(face,-47,-16,2.3,'杭 州 大 华 仪 器 制 造 有 限 公 司',6,ink,110)
 k.box(face,58,6,4,51,30,6,'#fcfbeb',2)
 k.box(face,58,6,7,42,21,1.2,'#8a998b',.6)
 k.label(face,58,6,7.7,'24.0 °C',10,'#293a37')
 k.label(face,58,-19,2.3,'温度表',7,ink)
 let nut
 for(const [x,id,caption] of [[125,'s2','接收'],[184,'s1','发射']]){
  k.cyl(face,x,10,4,10.8,4,steel,'z',6)
  const port=k.port(face,x,10,6,id,'',steel,6.55)
  k.label(face,x,-11,2.4,caption,7.7,ink);k.label(face,x,-23,2.4,id==='s2'?'输出':'输入',7.7,ink)
  if(id==='s2'){
   nut=k.cyl(port,0,0,1.6,8.2,3.2,edge,'z',12)
   const tab=k.box(port,-11,0,1,6,8,3,edge,.5);k.bind(tab,'loose')
  }
 }
 const ruler=k.texture(rail,-9,173,0,411,30,(c,w,h)=>{
  c.fillStyle='#ecebde';c.fillRect(0,0,w,h);c.fillStyle='#1c2626';c.font='30px Arial';c.textAlign='center'
  for(let i=0;i<=300;i++){const x=(304-i)*w/411;c.fillRect(x,h-1,2,i%10?i%5?-43:-25:-60);if(!(i%10))c.fillText(i,x,h-65)}
 },2048);ruler.rotation.x=-Math.PI/2
 ruler.userData.interaction={kind:'screen',index:1}
 const index=k.group(rail,0,174,0)
 k.box(index,0,0,12,2,2.5,19,'#a73527')
 const bearing=k.group(rail,-234,117,0);bearing.rotation.y=-Math.PI/2
 k.cyl(bearing,0,0,0,32,9,edge,'z',56)
 const wheel=k.group(bearing,0,0,25)
 k.bind(wheel,'dist')
 k.cyl(wheel,0,0,0,28,40,steel,'z',64)
 for(let i=0;i<100;i++){
   const t=Math.PI*2*i/100
   k.box(wheel,28*Math.cos(t),28*Math.sin(t),-16+i%5,.45,.5,i%5?4:8,ink)
 }
 k.cyl(wheel,0,0,20,28.2,2,edge,'z',64)
 k.cyl(wheel,0,0,23,10,6,ink,'z')
 k.cyl(wheel,0,0,27,5,4,steel,'z',6)
 k.cyl(wheel,0,20,36,5,32,steel,'z');k.cyl(wheel,0,20,46,6.5,21,edge,'z')
 const scaleView=k.screen(rail,-108,174,0,125,50,scale,1024)
 scaleView.visible=false
 return s=>{
  elements[1].position.x=115-s.dist-s.lash
  index.position.x=90-s.dist;wheel.rotation.z=Math.PI*2*s.dist
  nut.rotation.z=s.loose?.83:0
 }
}

