import * as T from 'three'
const decals=new Map()
function grain(metal){
 const key=metal?'metal':'paint'
 if(decals.has(key))return decals.get(key)
 const canvas=document.createElement('canvas'),N=512
 canvas.width=N;canvas.height=N
 const c=canvas.getContext('2d'),pic=c.createImageData(N,N)
 let seed=metal?97246513:335107
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<N;j++){
  const band=metal?random()*11:0
  for(let i=0;i<N;i++){
   const a=(i+j*N)*4
   const edge=Math.min(i,j,N-i,N-j)
   const fuzz=Math.pow(random(),4)*(metal?9:15)+band+random()*3
   const dust=Math.max(0,(7-edge)/7)*random()*32
   const val=255-fuzz-dust
   pic.data[a]=val;pic.data[a+1]=val;pic.data[a+2]=val-(metal?0:dust*.45);pic.data[a+3]=255
  }
 }
 c.putImageData(pic,0,0)
 for(let i=0;i<280;i++){
  const x=random()*N,y=random()*N,length=random()**4*71+1
  c.strokeStyle='rgba(67,54,39,'+(random()*.19)+')';c.lineWidth=.15+random()*.87
  c.beginPath();c.moveTo(x,y);c.lineTo(x+length*(random()-.6),y+length*(random()-.5));c.stroke()
 }
 if(!metal)for(let i=0;i<67;i++){
  const x=random()*N,y=random()*N,r=random()**2*28+.7
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'rgba(119,96,56,'+(random()*.074)+')');g.addColorStop(1,'rgba(145,112,68,0)')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 decals.set(key,canvas)
 return canvas
}
export function finishInstruments(k){
 const textures=new Map(),materials=new Map()
 function getMat(m,metal){
  if(materials.has(m))return materials.get(m)
  let texture=textures.get(metal)
  if(!texture){
   texture=new T.CanvasTexture(grain(metal))
   texture.anisotropy=4
   textures.set(metal,texture)
  }
  const surface=m.clone()
  surface.map=texture;surface.bumpMap=texture;surface.bumpScale=metal?.008:.010
  materials.set(m,surface)
  return surface
 }
 const b=new T.Vector3()
 k.root.traverse(q=>{
  if(!q.isMesh||!q.material?.isMeshStandardMaterial||q.material.map||q.material.transparent)return
  const g=q.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  g.boundingBox.getSize(b)
  const metal=q.material.metalness>.46
  if(Math.max(b.x,b.y,b.z)<(metal?60:80)||!g.attributes.uv||g.type==='TubeGeometry')return
  q.material=getMat(q.material,metal)
 })
 // Low-opacity glazing stays on the instrument. The floating close-up always uses the unobscured face.
 for(const screen of k.screens){
  const m=screen.mesh,g=m.geometry
  const {width:w,height:h}=g.parameters
  if(w<65||h<46||w/h>1.65||w>220)continue
  const glass=k.texture(m,0,0,.13,w,h,(c,W,H)=>{
   const glow=c.createLinearGradient(0,0,W*.85,H*.52)
   for(let [p,v] of [[0,.10],[.26,.018],[.305,.085],[.46,.042],[.48,.014],[.83,.002],[1,.052]])glow.addColorStop(p,'rgba(237,252,255,'+v+')')
   c.fillStyle=glow;c.fillRect(0,0,W,H)
   for(let side of [0,1]){
    const edge=c.createLinearGradient(W*side,0,W*(side?.955:.045),0)
    edge.addColorStop(0,'rgba(21,27,19,.35)');edge.addColorStop(1,'rgba(21,27,19,0)')
    c.fillStyle=edge;c.fillRect(side?W*.95:0,0,W*.05,H)
   }
   const upper=c.createLinearGradient(0,0,0,H*.082)
   upper.addColorStop(0,'rgba(16,19,15,.48)');upper.addColorStop(1,'rgba(16,19,15,0)')
   c.fillStyle=upper;c.fillRect(0,0,W,H*.085)
  },400)
  glass.renderOrder=4
 }
 for(const {a,q,w,h,d} of k.devices){
  const patina=k.texture(q,0,0,.055,w-4,h-4,(c,W,H)=>{
   const scale=W/w
   for(const child of q.children){
    const hit=child.userData.interaction
    if(!hit||hit.kind==='screen'||child.position.z>3)continue
    const X=W/2+child.position.x*scale,Y=H/2-child.position.y*scale
    const r=scale*(hit.kind==='port'?12:19)
    const g=c.createRadialGradient(X,Y,0,X,Y,r)
    g.addColorStop(0,'rgba(29,24,13,.26)');g.addColorStop(.54,'rgba(58,42,18,.108)');g.addColorStop(1,'rgba(84,62,22,0)')
    c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)
   }
   c.lineWidth=1.6;c.strokeStyle='rgba(93,78,62,.45)';c.strokeRect(1,1,W-2,H-2)
  },640)
  patina.renderOrder=1
  if(w<300)continue
  const tag=k.texture(a,0,h/2+.075,d*.315,79,17,(c,W,H)=>{
   c.fillStyle='#e5e1cb';c.fillRect(0,0,W,H)
   c.strokeStyle='#6c746b';c.lineWidth=1.8;c.strokeRect(4,4,W-8,H-8)
   c.fillStyle='#3f5047';c.textAlign='center';c.font='bold 21px "Microsoft YaHei"'
   c.fillText('西安理工大学物理实验室',W/2,31)
   c.beginPath();c.moveTo(6,39);c.lineTo(W-6,39);c.stroke()
   c.font='14px "Microsoft YaHei"';c.fillText('教学仪器    ·    使用后请归位',W/2,59)
  },328)
  tag.rotation.x=-Math.PI/2;tag.rotation.z=-.014
 }
}

