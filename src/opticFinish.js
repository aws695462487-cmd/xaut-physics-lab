import * as T from 'three'
import {deg,tau,ink,lens,finish,shaft} from './optTools.js'

// Reference photos 429–431. The lower illuminator is fixed to the reticle.
// The green return and the sodium image have independent focus and position.
const plates=new Map()
function plate(green){
 if(plates.has(green))return plates.get(green)
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=900
 const c=sheet.getContext('2d')
 c.translate(450,450);c.scale(1.5,1.5)
 c.fillStyle='#251709ee';c.beginPath()
 c.rect(-320,-1.24,640,2.48);c.rect(-1.16,-320,2.32,398)
 c.rect(-93,-121.15,186,2.3)
 for(let i=1;i<=20;i++){
  if(i===10)continue
  let span=i%5===0?40:26
  c.rect(-span,-12*i-.9,span*2,1.8)
 }
 c.fill()
 c.fillStyle='#100e0aff';c.fillRect(-83,78,166,240)
 const edge=c.createLinearGradient(-78,0,77,0)
 edge.addColorStop(0,'#534930');edge.addColorStop(.17,'#262519');edge.addColorStop(.96,'#0f0e0c');edge.addColorStop(1,'#776e55')
 c.fillStyle=edge;c.fillRect(-76,85,152,239)
 if(green){
  c.shadowColor='#66ff00';c.shadowBlur=28;c.filter='blur(5px)'
  c.fillStyle='#66cf02';c.fillRect(-64,95,13,127);c.fillRect(58,95,7,76)
  c.fillStyle='#91ed10';c.fillRect(-58,138,118,20)
  c.beginPath();c.ellipse(0,94,53,17,0,0,Math.PI);c.fill()
  c.fillStyle='#92ff05';c.fillRect(-66,210,132,22)
 }
 plates.set(green,sheet)
 return sheet
}
function halo(c,x,y,r,color){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function field(c,w,h,s,o){
 lens(c,w,h,'#8d7966')
 let heat=s.light?Math.min(1,s.hot/4):0
 let g=c.createRadialGradient(-96,-78,35,-68,-35,387)
 for(const [r,col] of [[0,'#cbbba6'],[.6,'#a99c90'],[1,'#37322e']])g.addColorStop(r,col)
 c.fillStyle=g;c.fillRect(-300,-300,600,600)
 c.globalAlpha=s.light?.4+.6*heat:0
 g=c.createLinearGradient(-260,0,309,-69)
 for(const [r,col] of [[0,'#bc6c22'],[.29,'#d68a35'],[.62,'#d99753'],[.81,'#d5ae8f'],[.9,'#d4bdad'],[1,'#70737f']])g.addColorStop(r,col)
 c.fillStyle=g;c.fillRect(-300,-300,600,600)
 c.globalAlpha=1
 halo(c,7,238,280,'#3b210c42')
 halo(c,-87,-184,240,'#fff9cb33')
 if(s.green)halo(c,2,164,147,'#8fff2033')
 // Only unlabelled contrast variation, no spurious secondary spectral lines.
 for(const [x,y,r] of [[-55,-59,19],[135,-16,23],[-178,72,9],[45,17,10],[21,-79,17],[-83,-48,23],[106,-24,6],[-183,-206,6],[189,64,20]]){
  halo(c,x,y,r,'#3e240e1b')
 }
 c.save()
 const blur=n=>c.filter=n>.12?'blur('+n*h/600+'px)':'none'
 if(o.cross){
  // Fit the full initial pitch error inside the circular pupil.
  let x=o.u*3.6,y=-120-o.horizon*3.15
  const scale=Math.min(1,266/Math.hypot(x,y))
  x*=scale;y*=scale
  const defocus=Math.hypot(o.focus*.41,o.eye*.31)
  halo(c,x,y,90+defocus,'#c4ff788a')
  c.shadowBlur=16;c.shadowColor='#79ff13';blur(.7+defocus)
  c.fillStyle='#afff1b';c.beginPath();c.rect(x-38,y-5,76,10);c.rect(x-5,y-38,10,76);c.fill()
  c.fillStyle='#eeffb2';c.beginPath();c.rect(x-36,y-3,72,6);c.rect(x-3,y-36,6,72);c.fill()
 }
 if(o.spot){
  c.translate(o.dx*4,-o.dy*3.9);if(s.roll)c.rotate(Math.PI/2)
  const defocus=Math.hypot(o.focus,Math.abs(s.tube-60),o.eye*.74)*.40
  const width=s.width*66,flux=Math.min(1,s.width*10)*(s.item===2?[1,.96,.87][Math.abs(o.order)]:1)
  c.globalAlpha=flux
  halo(c,0,0,148+width,'#ff9b108f')
  blur(6+defocus);c.fillStyle='#ff8a00';c.fillRect(-width*.5-4,-68,width+8,136)
  blur(.72+defocus);c.shadowBlur=12;c.shadowColor='#fff02a'
  c.fillStyle='#ffd618';c.fillRect(-width*.5,-67,width,134)
  c.fillStyle='#fffaaa';c.fillRect(-width*.34,-66,width*.68,132)
 }
 c.restore()
 blur(o.eye*.34)
 c.drawImage(plate(!!s.green),-300,-300,600,600)
 finish(c)
}
function vernier(c,w,h,value){
 c.scale(w/1200,h/400)
 const grad=(y,height,colors)=>{
  const g=c.createLinearGradient(0,y,1140,y+150)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  c.fillStyle=g;c.fillRect(0,y,1200,height)
 }
 grad(0,202,['#202325','#464849','#303337','#202123','#343535'])
 grad(202,198,['#b9b9ad','#e7e5d9','#d4d3c8','#b7b7ae','#d3d0c6'])
 c.fillStyle='#ffffff12'
 for(let i=0;i<400;i+=3)c.fillRect(0,i,1200,.75)
 c.fillStyle='#141518';c.fillRect(0,200,1200,2)
 c.textAlign='center'
 // In 30 divisions the vernier spans exactly 29 main half-degrees.
 for(let i=-3;i<=33;i++){
  let x=94+35*(i-value%30/30),a=(value-value%30+30*i+21600)%21600
  c.fillStyle='#faf5e8';c.font='600 26px Arial';c.fillRect(x-1.1,200,2.2,a%60?-56:-92)
  if(!(a%120))c.fillText(a/60+'°',x,92)
  if(i<0||i>30)continue
  x=94+35*29/30*i;c.fillStyle='#1c1e1e';c.fillRect(x-1.1,202,2.2,i%5?65:94)
  if(!(i%5))c.fillText(i,x,332)
 }
}

// Use a single fluted shell per handwheel in place of the many separate ribs.
function serrated(k,p,r,h,color){
 const geo=new T.CylinderGeometry(r,r,h,96),a=geo.attributes.position
 for(let i=0;i<194;i++){
  const factor=i%97%2?1.055:1
  a.setX(i,a.getX(i)*factor);a.setZ(i,a.getZ(i)*factor)
 }
 geo.computeVertexNormals()
 const shell=new T.Mesh(geo,k.mat(color));p.add(shell)
 shell.receiveShadow=shell.castShadow=true
 return shell
}
function turned(k,p,points,color){
 const mesh=new T.Mesh(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),72),k.mat(color))
 mesh.castShadow=mesh.receiveShadow=!mesh.material.transparent;p.add(mesh)
 return mesh
}
function ring(c,x,y,r,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
}
function degreeRing(c,w,h){
 c.translate(w/2,h/2)
 ring(c,0,0,w/2-7,'#939395',2)
 c.fillStyle='#e5e0d9';c.textAlign='center';c.font='22px Arial'
 // A is on +X. Its zero stroke is 14.97 mm left of the window centre.
 // The reading at arm zero, before the simulated eccentricity, is 358°51′.
 c.rotate((90+69/60)*deg-Math.atan2(35.5*(.5-94/1200),119))
 for(let i=0;i<720;i++){
  c.fillRect(-.85,4-w/2,1.7,i%2?19:i%10?29:42)
  if(!(i%10))c.fillText(i/2,0,70-w/2)
  c.rotate(tau/720)
 }
 ring(c,0,0,w/2-83,'#7a7776',1.4)
}
function platform(c,w,h){
 c.translate(w/2,h/2)
 for(let i=1;i<=5;i++)ring(c,0,0,w*.092*i,'#a49e90',1.8)
 c.fillStyle='#bbb8a7';c.fillRect(-w*.47,-1.8,w*.94,3.6);c.fillRect(-1.8,-w*.47,3.6,w*.94)
}
function coatedFace(k,p,y,z,d,mirror=false){
 const a=k.texture(p,0,y,z,d,d,(c,w,h)=>{
  c.beginPath();c.arc(w/2,h/2,w/2,0,tau);c.clip()
  const g=c.createLinearGradient(w*.15,0,w*.8,h)
  const stops=mirror?['#dcecf3cf','#a9c7c946','#f1f5ff99','#86a19a8f','#25484485','#334a4d82']:['#9abeda87','#406a7a43','#6571833b','#14272ba2','#06060fc7','#353d54a8']
  ;[0,.21,.34,.36,.72,1].forEach((r,i)=>g.addColorStop(r,stops[i]))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const v=c.createRadialGradient(w/2,h/2,w*.29,w/2,h/2,w*.5)
  v.addColorStop(0,'#00000000');v.addColorStop(1,mirror?'#0f221e35':'#04040bd6')
  c.fillStyle=v;c.fillRect(0,0,w,h)
  ring(c,w*.5,h*.5,w*.48,'#eeeeff3d',1.8)
 },256)
 if(z<0)a.rotation.y=Math.PI
}
function sodiumLamp(k,root,steel){
 const lamp=k.group(root,0,0,-372)
 k.box(lamp,0,23,0,120,46,104,'#343333',7)
 k.box(lamp,0,43,0,119,6,103,'#575a58',2)
 k.button(lamp,32,24,52,17,22,'light','', '#ac3018')
 k.label(lamp,-11,24,52.2,'钠灯',9,'#fff2d9')
 const mount=k.bind(k.group(lamp,0,46,0),'feed')
 const ceramic=k.mat('#e5dfcf',.04,.23)
 turned(k,mount,[[0,0],[41,0],[45,3],[45,45],[42,50],[31,50],[31,60],[29,67],[25,72],[25,93],[24,96],[0,96]],ceramic)
 k.cyl(mount,0,95,0,20,12,steel)
 k.cyl(mount,0,104,0,15,9,'#30261a')
 const bulb=new T.MeshStandardMaterial({color:'#eadcc3',roughness:.16,metalness:.26,transparent:true,opacity:.2,depthWrite:false})
 turned(k,mount,[[15,103],[16,111],[20,117],[22,126],[22,218],[20,226],[14,233],[6,236],[0,237]],bulb)
 const core=new T.MeshStandardMaterial({color:'#796644',metalness:.16,roughness:.42,emissive:'#ff9800'})
 for(let x of [-6,6]){
  k.cyl(mount,x,165,0,5.6,88,core)
  k.cyl(mount,x,116,0,1.2,18,steel)
 }
 k.cyl(mount,0,208,0,5.5,12,core,'x')
 for(let y of [118,218])k.cyl(mount,0,y,0,15,3,steel)
 const haze=(y,w,h,z=0)=>{
  let glow=k.texture(lamp,0,y,z,w,h,(c,W,H)=>{
   c.scale(W/200,H/200);halo(c,100,100,100,'#ff6300ac');halo(c,100,100,60,'#ff9600bc')
  },160)
  glow.material.blending=T.AdditiveBlending
  return glow
 }
 const glow=haze(217,144,214),spot=haze(.4,378,274,26)
 // Billboard the flare, without an extra point light or a real-time shadow.
 const normal=new T.Vector3()
 glow.onBeforeRender=(_,scene,camera)=>{
  glow.quaternion.copy(camera.quaternion)
  normal.set(0,0,1).applyQuaternion(glow.quaternion)
  glow.position.set(0,217,0).addScaledVector(normal,24+Math.abs(normal.y)*56)
  glow.updateMatrixWorld()
 }
 spot.rotation.x=-Math.PI/2
 return s=>{
  const power=s.light?Math.min(1,s.hot/4):0
  lamp.position.x=s.feed?0:48
  core.emissiveIntensity=s.light?.55+2.6*power:0
  core.emissive.setRGB(1,.12+.55*power,.003+.155*power)
  spot.material.opacity=glow.material.opacity=s.light?.3+.7*power:0
 }
}
export function instrument(k,v,views,n){
 const root=k.root,steel=k.mat('#b9bec1',.72,.24),base=k.mat('#929a9a',.36,.37),silver=k.mat('#c6cbca',.51,.27)
 const brass=k.mat('#ceab67',.63,.26),black=k.mat('#242629',.27,.43),hard=k.mat('#414346',.69,.22)
 const moves=[]
 function wheel(p,x,y,z,r,h,key,axis='y',color=black){
  const g=k.bind(k.group(p,x,y,z),key)
  if(axis==='x')g.rotation.z=-Math.PI/2
  if(axis==='z')g.rotation.x=Math.PI/2
  const hub=k.group(g)
  serrated(k,hub,r,h,color)
  k.cyl(hub,0,h/2+.3,0,r*.78,.7,color)
  k.box(hub,0,h/2+.8,-r*.57,r*.12,.28,r*.37,'#d8d3bf')
  moves.push(s=>hub.rotation.y=s[key]*(key==='width'?10:key==='lock'?1.36:.17))
  return g
 }
 // Casting with three rounded feet and a turned bearing housing.
 for(let a of [0,120,240]){
  const g=k.group(root);g.rotation.y=a*deg
  const leg=k.box(g,0,33,69,66,40,155,base,18)
  leg.rotation.x=.13
  k.cyl(g,0,11,122,21,14,hard);k.cyl(g,0,4,122,22,8,ink)
 }
 turned(k,root,[[0,15],[63,15],[79,21],[79,37],[74,45],[61,50],[51,53],[49,57],[49,69],[0,69]],base)
 for(let [y,r,h,col] of [[72,54,16,hard],[83,129,8,base],[93,136,18,silver],[102,134,3,steel],[105,126,5,black],[124,31,35,base],[136,34,5,steel]])k.cyl(root,0,y,0,r,h,col,'y',96)
 const stage=k.group(root),arm=k.group(root),top=k.group(stage,0,176,0)
 k.texture(arm,0,107.68,0,250,250,degreeRing,2048).rotation.x=-Math.PI/2
 for(const side of [1,-1]){
  const pivot=k.group(root,119*side,111,0)
  pivot.rotation.y=-side*Math.PI/2
  const win=k.group(pivot);win.rotation.x=-Math.PI/2
  k.box(win,0,0,-1.7,46,16,4.4,silver,2)
  k.screen(win,0,0,.6,35.5,35.5/3,(c,w,h,s,o)=>vernier(c,w,h,side>0?o.va:o.vb),1420)
  for(const x of [-20.5,20.5])k.screw(win,x,0,.5,1.55)
 }
 k.cyl(stage,0,145,0,50,10,base)
 k.cyl(stage,0,151,0,46,2,steel)
 for(const [x,z,key] of [[12,35,'a'],[12,-35,'b'],[-39,0,'c']]){
  k.cyl(stage,x,161,z,3,22,brass)
  const knob=wheel(stage,x,159,z,11,8,key,'y',steel)
  moves.push(s=>knob.position.y=159+s[key]*.022)
  const tag=k.group(knob);tag.rotation.y=Math.atan2(x,z)
  k.label(tag,0,0,11.8,key.toUpperCase(),6,'#211c16')
 }
 k.bind(k.cyl(top,0,0,0,55,12,black,'y',80),'table')
 const cover=k.texture(top,0,6.15,0,109,109,platform,768);cover.rotation.x=-Math.PI/2
 // Only the centre of the platform changes specimens. The outer rim rotates the stage.
 const holder=k.bind(k.cyl(top,0,6.07,0,31,.08,black,'y',52),'item')
 holder.material=holder.material.clone();Object.assign(holder.material,{transparent:true,opacity:0,depthWrite:false});holder.castShadow=holder.receiveShadow=false
 k.cyl(root,78,85,111,4.5,27,brass,'z')
 k.cyl(root,78,85,117,7,5,steel,'z')
 wheel(root,78,85,132,10,18,'lock','z')
 const mirror=k.bind(k.group(top),'item'),grating=k.bind(k.group(top),'item'),tri=k.bind(k.group(top),'offset')
 for(const a of [mirror,grating])k.box(a,0,11,0,60,9.7,25,black,2)
 k.cyl(mirror,0,41,0,29,9,black,'z',80)
 k.cyl(mirror,0,41,0,25.7,9.6,hard,'z',80)
 k.cyl(mirror,0,41,0,24,10,k.mat('#dbe6ed',.97,.075),'z',80)
 for(const side of [-1,1])coatedFace(k,mirror,41,5.07*side,47.9,true)
 for(const x of [-25,25])k.box(grating,x,41,0,6,57,6,black)
 k.box(grating,0,70,0,56,6,6,black)
 const pane=k.texture(grating,0,41,0,44,53,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h*.2)
  for(const [f,col] of [[0,'#738999a9'],[.4,'#b2c6dd8c'],[.65,'#d9e6da8f'],[1,'#8b96a499']])g.addColorStop(f,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#e0eff77a'
  for(let i=0;i<w;i+=6)c.fillRect(i,0,1.3,h)
 },384)
 pane.material.side=T.DoubleSide
 k.label(grating,0,70,3.2,n+' / mm',4,'#fff')
 const glass=new T.MeshStandardMaterial({color:'#afcad3',roughness:.11,metalness:.23,transparent:true,opacity:.56,side:T.DoubleSide,depthWrite:false})
 const prism=k.cyl(tri,0,36,0,29,59,glass,'y',3);prism.rotation.y=Math.PI
 k.box(tri,0,36,14.5,49.6,58,.33,k.mat('#abb8b7',.31,.58))


 const tubes=[]
 for(const i of [0,1]){
  const g=k.group(i?root:arm);g.rotation.y=i?Math.PI:0
  k.bind(k.box(g,0,70,136,35,21,153,base,5),i?'pipe':'angle')
  k.cyl(g,0,132,184,13,117,silver)
  k.cyl(g,0,87,184,16,13,steel)
  k.box(g,0,181,194,42,16,100,base,4)
  k.cyl(g,0,170,232,4,18,steel)
  wheel(g,0,164,232,9,12,i?'pipe':'pitch','y',steel)
  const tube=k.group(g,0,217,184);tubes.push(tube)
  for(const [z,l,r,col] of [[-89,24,19,black],[-78,4,20,hard],[-68,17,17,steel],[0,121,25,silver],[-58,5,25.5,steel],[0,19,28,base],[53,4,25.4,steel],[61,3,23,black],[78,30,20,steel],[95,6,20,black],[108,22,18,i?black:brass]])shaft(k,tube,z,l,r,col)
  shaft(k,tube,-101.3,1,16,hard)
  shaft(k,tube,-102,1.2,14,k.mat('#3b5359',.8,.095))
  coatedFace(k,tube,0,-102.65,27.9)
  for(const sign of [-1,1]){
   k.box(tube,sign*27,-16,0,6,40,19,base,2)
   k.cyl(tube,sign*30,0,0,9.5,6,steel,'x');k.cyl(tube,sign*33,0,0,5,2,hard,'x')
  }
  k.cyl(tube,27,0,40,6,16,steel,'x')
  wheel(tube,39,0,40,11,13,i?'tube':'focus','x',!i&&v?'#9570c1':silver)
  if(i){
   wheel(tube,0,23,105,9,12,'width','y',steel)
   const slit=k.bind(k.group(tube,0,0,122),'roll')
   shaft(k,slit,0,6,14,hard)
   const blades=[-1,1].map(d=>k.box(slit,d*6,0,3.3,11.8,15,1,steel))
   moves.push(s=>{
    slit.rotation.z=s.roll*Math.PI/2
    blades.forEach((b,j)=>b.position.x=(2*j-1)*(5.9+s.width*.5))
   })
  }else{
   k.cyl(g,20,82,202,4,18,steel,'x')
   wheel(g,35,82,202,10,21,'fine','x')
   wheel(tube,0,0,124,16,11,'eye','z',black)
   shaft(k,tube,133,8,15,hard)
   const switchHousing=k.group(tube,-19,0,74);switchHousing.rotation.y=-Math.PI/2
   k.box(switchHousing,0,0,4,23,21,12,black,2)
   k.button(switchHousing,0,0,10,10,12,'green','', '#398345')
   if(v){
    k.box(tube,0,0,163,65,55,54,black,4)
    k.box(tube,0,0,190,60,50,2,hard,1)
    for(const x of [-25,25])for(const y of [-20,20])k.screw(tube,x,y,191,1.8)
    shaft(k,tube,195,8,8,steel)
    k.tube(tube,[[0,0,198],[0,-3,218],[-4,-52,214],[-18,-62,183],[-21,-52,164]],2.4,ink)
    k.box(tube,-21,-33,164,10,40,11,black,2)
    k.ball(tube,-14,5,192,2.9,new T.MeshBasicMaterial({color:'#ff4d51'}))
    k.label(tube,-14,13,191.3,'CCD',4.5,'#d9d7d0')
   }else{
    shaft(k,tube,137.4,1.2,13,ink)
    const ocular=k.screen(tube,0,0,138.15,23,23,field)
    const circle=new T.CircleGeometry(11.5,80)
    // Keep the screen dimensions available to the common glazing pass.
    Object.assign(circle.parameters,{width:23,height:23})
    ocular.geometry=circle
   }
  }
 }
 const light=sodiumLamp(k,root,steel)
 if(v){
  const panel=k.group(root,-347,210,0)
  k.box(panel,0,0,-14,269,216,27,ink,5)
  k.cyl(panel,0,-157,-14,17,104,base);k.box(panel,0,-205,-14,174,10,130,ink,4)
  k.screen(panel,0,0,1,246,192,field)
  k.ball(panel,112,-102,.5,1.6,new T.MeshBasicMaterial({color:'#b7ef91'}))
 }
 return(s,o)=>{
  for(const move of moves)move(s)
  arm.rotation.y=o.angle*deg/60;stage.rotation.y=s.table*deg
  top.rotation.x=(s.b-s.a)*deg/120;top.rotation.z=((s.a+s.b)/2-s.c)*deg/60
  mirror.visible=s.item===1;grating.visible=s.item===2;tri.visible=s.item===3;tri.position.z=s.offset
  tubes[0].rotation.x=s.pitch*deg/60;tubes[1].rotation.x=s.pipe*deg/60
  light(s)
  if(!v)for(const [j,r] of [[1,391],[2,320]])views[2][j]=[r*Math.sin(arm.rotation.y),217-(r-184)*s.pitch*deg/60,r*Math.cos(arm.rotation.y)]
 }
}
