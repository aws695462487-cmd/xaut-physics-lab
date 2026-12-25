import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Keep the desktop occlusion in table coordinates. Only rebuild the mask when
// a low part moves (including the sliding optical bench and loose weights).
function tabletop(world,k,top){
 const canvas=document.createElement('canvas')
 canvas.width=1536;canvas.height=838
 const w=canvas.width,h=canvas.height,scale=w/2200
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.anisotropy=4
 top.geometry=top.geometry.clone()
 const {position,uv}=top.geometry.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/2200,.5-position.getZ(i)/1200)
 top.material.map=map
 top.material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','').replace('#include <opaque_fragment>',`
   outgoingLight *= texture2D(map,vMapUv).rgb;
   #include <opaque_fragment>`)
 }
 const base=document.createElement('canvas')
 base.width=w;base.height=h
 const b=base.getContext('2d')
 const grad=b.createLinearGradient(0,h*.4,w,h*.78)
 grad.addColorStop(0,'#fdffff');grad.addColorStop(.44,'#cad5d4');grad.addColorStop(1,'#79898b')
 b.fillStyle=grad;b.fillRect(0,0,w,h)
 // Diffuse streaks from the window bays and faint abrasion in the vinyl.
 b.save();b.transform(1,.22,-.65,1,0,-235)
 for(let i=-1;i<5;i++){
  const g=b.createLinearGradient(0,i*320,0,i*320+320)
  for(const [u,a] of [[0,0],[.2,.42],[.6,.36],[1,0]])g.addColorStop(u,'rgba(255,247,221,'+a+')')
  b.fillStyle=g;b.fillRect(0,320*i,2100,320)
 }
 b.restore()
 let seed=831
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<840;i++){
  const x=random()*w,y=random()*h
  b.strokeStyle=i%2?'#ffffff26':'#05131920';b.lineWidth=.55;b.beginPath();b.moveTo(x,y);b.lineTo(x+random()*59-27,y+random()*36-17);b.stroke()
 }
 const candidates=[]
 k.root.traverse(m=>{
  if(!m.castShadow||!m.isMesh||m.material.transparent)return
  const g=m.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const size=g.boundingBox.getSize(new T.Vector3())
  if(Math.min(size.x,size.z)<6||size.y<2)return
  candidates.push(m)
 })
 const box=new T.Box3(),size=new T.Vector3(),center=new T.Vector3()
 let prev=''
 world.onBeforeRender=()=>{
  const parts=[[0,-571,2160,57,0,false]]
  for(const m of candidates){
   box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
   if(box.min.y>38||box.max.y<0)continue
   let p=m
   while(p&&p.visible)p=p.parent
   if(p)continue
   box.getSize(size);box.getCenter(center)
   if(Math.min(size.x,size.z)<7)continue
   parts.push([Math.round(center.x),Math.round(center.z),Math.round(size.x),Math.round(size.z),Math.max(0,Math.round(box.min.y)),m.geometry.type==='CylinderGeometry'&&Math.abs(size.x-size.z)<2])
  }
  const key=parts.join('|')
  if(key===prev)return
  prev=key
  c.drawImage(base,0,0)
  // Move the opaque shape off-canvas so only its soft shadow is stamped.
  c.save();c.shadowOffsetX=3000;c.translate(w/2-3000,h/2);c.scale(scale,scale)
  for(const [x,z,s,d,y,round] of parts){
   const r=Math.min(s,d)
   for(const [blur,strength] of [[Math.min(75,r*.43),.63],[Math.min(10,r*.21),.78]]){
    c.shadowBlur=(blur+y*1.4)*scale;c.shadowColor='rgba(0,6,8,'+strength*Math.exp(-y/46)+')'
    c.fillStyle='black';c.beginPath()
    if(round)c.ellipse(x,z,s/2,d/2,0,0,Math.PI*2)
    else c.roundRect(x-s/2,z-d/2,s,d,Math.min(6,r*.2))
    c.fill()
   }
  }
  c.restore();map.needsUpdate=true
 }
}

export function room(world,renderer,k,solid){
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 const target=pm.fromScene(env,.036)
 env.dispose();pm.dispose()
 world.environment=target.texture;world.environmentIntensity=.39
 world.background=new T.Color(0xdadbd5)
 const {box,mat,cyl,group,texture}=k
 const hemi=new T.HemisphereLight(0xe6efff,0x8c9a90,.78)
 const sun=new T.DirectionalLight(0xfff3e2,2.31);sun.position.set(-1780,1720,1010)
 sun.shadow.camera.near=500;sun.shadow.camera.far=4600
 Object.assign(sun.shadow.camera,{left:-1270,right:1270,top:1350,bottom:-970})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=1.18;sun.shadow.bias=-.00017;sun.shadow.radius=2.4;sun.castShadow=true
 const side=new T.DirectionalLight(0xc7e6ff,.69);side.position.set(240,720,-1150)
 world.add(hemi,sun,side)
 const roomGroup=group(world)
 const chrome=mat('#868f8f',.68,.39), ivory=mat('#d8d7cd'), green=mat('#194e48'), wood=mat('#866444',.13,.85)
 // Inlaid linoleum and brushed steel trim
 const desk=group(roomGroup)
 const lin=mat('#24594e',.08,.49)
 const grain=new Uint8Array(512*512*4)
 for(let i=0;i<grain.length;i+=4){
  let v=168+Math.floor(Math.random()*76)
  grain[i]=grain[i+1]=grain[i+2]=v;grain[i+3]=255
 }
 let map=new T.DataTexture(grain,512,512)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(4,2);map.needsUpdate=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
 lin.bumpMap=map;lin.bumpScale=.17
 box(desk,0,-27,0,2212,46,1212,chrome,6)
 tabletop(world,k,box(desk,0,-5,0,2200,10,1200,lin,4))
 box(desk,0,-83,0,2060,76,1110,'#594738',4)
 for(let x of [-974,974])for(let z of [-514,514])box(desk,x,-413,z,63,728,63,chrome,3)
 // Perimeter bench, skirting and high windows
 box(roomGroup,0,-797,0,12600,40,11000,'#bdbeb9')
 box(roomGroup,0,990,-2870,12600,3800,100,'#e4e4dc')
 // Painted plaster, chalk ledge occlusion, conduit and pinned notices.
 texture(roomGroup,0,1000,-2816,6400,3600,(c,w,h)=>{
  const g=c.createLinearGradient(0,h*.23,w,h*.6)
  for(const [p,col] of [[0,'#f5f3e7'],[.26,'#cacbc3'],[.68,'#989d98'],[1,'#747e7b']])g.addColorStop(p,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.scale(w/6400,h/3600)
  c.fillStyle='#41636168';c.fillRect(0,2560,6400,1040)
  c.shadowColor='#17231e96';c.shadowBlur=34;c.shadowOffsetX=17;c.shadowOffsetY=19
  c.fillStyle='#53605a';c.fillRect(1705,1040,3210,1300);c.fillRect(1695,2310,3230,25)
  c.shadowBlur=6;c.shadowOffsetX=3;c.shadowOffsetY=5
  c.fillStyle='#9ba5a2';c.fillRect(0,2554,6400,14)
  c.fillStyle='#848a84';c.fillRect(0,2680,6400,35)
  for(const x of [1030,2280,3670,5280]){
   c.fillStyle='#aeafa6';c.fillRect(x,2650,212,86)
   c.shadowBlur=0;c.shadowOffsetY=c.shadowOffsetX=0
   for(const j of [0,1]){
    c.fillStyle='#6d736e';c.fillRect(x+18+j*90,2658,78,70)
    c.fillStyle='#bbc0b6';c.fillRect(x+19+j*90,2659,75,67)
    c.fillStyle='#48504a';c.fillRect(x+54+j*90,2671,6,16)
    for(const n of [-1,1])c.fillRect(x+54+j*90+n*13,2695,6,16)
   }
   c.shadowBlur=6;c.shadowOffsetX=3;c.shadowOffsetY=5
  }
  for(const x of [862,5100,5500]){
   c.fillStyle='#dadbd0';c.fillRect(x,1550,350,550)
   c.shadowColor='transparent';c.fillStyle='#33566b';c.fillRect(x,1550,350,64)
   for(let j=0;j<18;j++)c.fillRect(x+18,1658+j*23,310-(j%6===5?116:0),5)
   c.shadowColor='#17231ec9'
  }
  c.shadowColor='transparent'
  const shade=c.createLinearGradient(0,2540,0,2900)
  shade.addColorStop(0,'#15241f00');shade.addColorStop(1,'#15241fa4')
  c.fillStyle=shade;c.fillRect(0,2540,6400,420)
 },2560)
 box(roomGroup,0,2800,0,12600,80,11000,ivory)
 for(const x of [-3140,3140]){
  const wall=group(roomGroup,x,0,0);wall.rotation.y=x<0?Math.PI/2:-Math.PI/2
  box(wall,0,-292,0,9500,1000,120,'#cbd5d2')
  box(wall,0,1500,-45,9500,2700,60,x<0?new T.MeshBasicMaterial({color:'#eaf6ff'}):ivory)
  if(x<0){
   texture(wall,0,1500,-10,9500,2700,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#c3ddeb');sky.addColorStop(.57,'#fffef9');sky.addColorStop(1,'#dfeadc')
    c.fillStyle=sky;c.fillRect(0,0,w,h)

    for(let i=0;i<9;i++){
     const x=i*241,y=190+Math.sin(i*7)*50
     c.fillStyle='#e9e9dd';c.fillRect(x,y,210,450)
     c.fillStyle='#c6d5d8'
     for(let j=0;j<4;j++)for(let a=0;a<6;a++)c.fillRect(x+12+a*33,y+22+j*57,22,36)
    }
    for(let i=0;i<920;i++){
     c.fillStyle=['#b9ccac85','#98b8a677','#cfdfb6aa'][i%3]
     const x=Math.random()*w
     c.beginPath();c.arc(x,h-155+Math.sin(x*.019)*58+Math.random()*210,10+Math.random()*38,0,Math.PI*2);c.fill()
    }
    c.filter='blur(6px)';c.drawImage(c.canvas,0,0)
   },2048)

   for(let j=-3;j<=3;j++){
    box(wall,j*1100,1480,34,55,2500,125,ivory,3)
    box(wall,j*1100,2180,32,1100,22,58,ivory)
    box(wall,j*1100,2450,64,1100,460,78,'#95a89d')
   }
   box(wall,0,196,85,8300,46,320,ivory)
  }
 }
 // Back cupboards, equipment and chalkboard
 for(let i=-3;i<=3;i++){
  let q=group(roomGroup,i*802,0,-2420)
  box(q,0,-438,0,798,670,650,'#58635f',4)
  box(q,0,-90,0,802,30,685,green)
  box(q,0,-112,329,801,14,15,'#36413e')
  for(let j of [-1,1]){
   box(q,j*197,-447,327,391,598,18,'#88938e',3)
   box(q,j*45,-250,349,12,125,25,chrome,4)
  }
  if(i===-2||i===1){
   for(let j=0;j<7;j++){
    const a=group(q,j*49-243,-74,-168)
    a.rotation.z=j===6?-.15:0
    box(a,0,142,0,48,284,216,j<4?'#364f5a':'#7c8574')
    box(a,0,192,109,36,108,3,'#c6c4b3')
    cyl(a,0,46,110,10,4,'#252a27','z',12)
   }
  }
  if(!i||i===-3){
   for(let j=0;j<4;j++){
    const book=group(q,0,-57+j*36,-45);book.rotation.y=.06*j-.15
    box(book,0,0,0,310,36,218,'#c4bfae')
    box(book,0,0,109,310,36,3,j===2?'#765346':'#344756')
   }
  }
  if([-1,2,3,1].includes(i)){
   const scope=i<0||i===2,body=group(q,i===1?220:-64,-75,-90)
   body.rotation.y=i*.083
   const W=scope?394:300,H=scope?218:150
   box(body,0,6,0,W*.87,12,282,'#28312e')
   box(body,0,H/2+12,0,W,H,318,'#888d84',7)
   box(body,0,H/2+12,160,W-6,H-6,5,'#aeafa6',2)
   box(body,scope?-85:0,scope?118:117,164,scope?174:241,scope?154:49,6,'#1f2f31',2)
   if(scope)box(body,-85,118,168,152,131,3,'#30454a')
   for(let j=0;j<4;j++)for(let n=0;n<(scope?4:1);n++){
    const x=scope?34+j*43:-103+j*66,y=52+n*43
    cyl(body,x,y,168,16,6,'#444943','z',12)
    cyl(body,x,y,181,j%2?12:15,23,n%2?'#a5a59b':'#555952','z',16)
   }
   for(let j=0;j<14;j++)box(body,W*.5+.1,H*.65,-104+j*11,1,H*.33,5,'#50514c')
  }
 }
 // One continuous contact layer across the back counter.
 const occlusion=texture(roomGroup,0,-74.3,-2420,5614,685,(c,w,h)=>{
  const fade=c.createLinearGradient(0,0,0,h)
  fade.addColorStop(0,'#0f1a1bc2');fade.addColorStop(.64,'#101d1d35');fade.addColorStop(1,'#12212414')
  c.fillStyle=fade;c.fillRect(0,0,w,h)
  c.translate(w/2,h/2);c.scale(w/5614,w/5614)
  function imprint(x,z,s,d,angle){
   c.save();c.translate(x,z);c.rotate(angle)
   c.shadowColor='#081114ed';c.shadowBlur=14;c.shadowOffsetX=5;c.shadowOffsetY=2
   c.fillStyle='#0b1517cc';c.fillRect(-s/2,-d/2,s,d)
   c.restore()
  }
  for(let i=-3;i<=3;i++){
   if(i===-2||i===1)imprint(i*802-91,-168,338,215,0)
   if(!i||i===-3)imprint(i*802,-45,308,214,-.15)
   if([-1,2,3,1].includes(i))imprint(i*802+(i===1?220:-64),-90,i<0||i===2?384:296,310,i*-.083)
  }
 },2048)
 occlusion.rotation.x=-Math.PI/2
 box(roomGroup,110,1110,-2760,3210,1300,78,chrome,12)
 box(roomGroup,110,1110,-2711,3160,1250,20,'#12302b')
 box(roomGroup,110,485,-2682,3230,26,104,ivory)
 texture(roomGroup,110,1110,-2699,3120,1200,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h)
  g.addColorStop(0,'#bdcec84f');g.addColorStop(.6,'#0b191d25');g.addColorStop(1,'#0e1416a1')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#e2ead605'
  for(let i=0;i<220;i++){
   c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,56+Math.random()*112,6+Math.random()*16,Math.random()-.5,0,Math.PI*2);c.fill()
  }
  c.fillStyle='rgba(239,237,210,.8)';c.font='40px KaiTi,serif';c.fillText('大学物理实验     /     原始记录',90,90)
  c.fillText('x̄ = ( x₁ + x₂ + … + xₙ ) / n',96,208)
  c.font='30px KaiTi,serif';c.fillText('读数      单位      有效数字',850,158)
  c.strokeStyle='#a1b1a3';c.lineWidth=2
  for(let j=0;j<5;j++)c.strokeRect(824,103+j*80,585,80)
  for(let j=1;j<=2;j++)c.fillRect(824+j*195,103,1.4,400)
  c.fillRect(84,114,500,2)
 },1560)
 box(roomGroup,-836,521,-2650,156,46,65,'#534335',4)
 box(roomGroup,-836,506,-2650,157,16,66,'#252b29')
 for(let x of [614,701,796])cyl(roomGroup,x,505,-2646,7,65,x===614?'#ebc090':'#dbded5','x',12)
 box(desk,0,-32,604,2194,13,7,'#283737',3)
 box(desk,0,-15,605,2194,3,4,'#cad1cc',1)
 
 // Rear utility strip on the table
 const rail=group(desk,0,0,-571)
 box(rail,0,39,0,2160,78,57,'#b2b5ab',3)
 box(rail,0,74,28,2156,3,4,chrome)
 const socket=mat('#ebe9dc')
 for(let x of [-897,-802,771,866]){
  box(rail,x,40,30,66,60,6,socket,3)
  for(let j of [-1,1])box(rail,x+j*12,33,33.3,3.8,14,.8,'#202930').rotation.z=-j*.46
  box(rail,x,51,33.3,3.6,12,.8,'#202930')
 }
 for(let x of [-693,659]){
  box(rail,x,40,31,36,49,8,'#434949',2)
  box(rail,x,40,36,22,30,8,'#a13824',2)
 }
 k.label(rail,0,39,28.7,'大学物理实验室     /     PHYSICS LABORATORY',12,'#55655e')
 // Side stools and matching unused desks
 for(let x of [-2390,2390]){
  const q=group(roomGroup,x,0,0)
  box(q,0,-20,0,1930,45,1150,green,9);box(q,0,-56,0,1900,40,1123,wood)
  for(let j of [-1,1])for(let l of [-1,1])box(q,j*820,-410,l*460,60,760,60,chrome)
 }
 for(let x of [-960,1100]){
  const q=group(roomGroup,x,-300,-1290);cyl(q,0,0,0,168,42,wood)
  cyl(q,0,-217,0,29,430,chrome);cyl(q,0,-444,0,178,32,'#434946')
 }
 for(let x of [-1420,920]){
  box(roomGroup,x,2670,0,540,55,2740,ivory)
  box(roomGroup,x,2638,0,492,13,2700,new T.MeshBasicMaterial({color:0xffffff}))
 }
 // Stationary offstage details do not need shadow maps.
 // Batch only static untextured scenery, leaving interactive kit meshes intact.
 roomGroup.updateMatrixWorld(true)
 const batches=new Map()
 roomGroup.traverse(m=>{
  m.castShadow=false
  if(!m.isMesh||m.material.map||!m.material.isMeshStandardMaterial)return
  m.receiveShadow=false
  if(!batches.has(m.material))batches.set(m.material,[])
  batches.get(m.material).push(m)
 })
 for(const [material,meshes] of batches){
  if(meshes.length<2)continue
  const shapes=meshes.map(m=>{
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   return g.applyMatrix4(m.matrixWorld)
  })
  const merged=mergeGeometries(shapes)
  shapes.forEach(g=>g.dispose())
  if(!merged)continue
  meshes.forEach(m=>m.removeFromParent())
  roomGroup.add(new T.Mesh(merged,material))
 }

 return {target,sun,desk,roomGroup}
}
