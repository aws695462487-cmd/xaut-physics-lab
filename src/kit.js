import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {clamp} from './physics.js'
const tau=2*Math.PI, E='#e5e3d7',D='#21272a', font='"Microsoft YaHei","PingFang SC",sans-serif'
function graphic(w,h,draw) {
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 if(draw)draw(c,w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
function place(obj,p,x,y,z){obj.position.set(x,y,z);p.add(obj);return obj}
const v3=([x,y,z])=>new T.Vector3(x,y,z)
export function createKit(root,plugin){
 let lastState
 const digital=[],materials=new Map(),geometries=new Map(),images=new Map(),movements=[],screens=[],ports={},hits=[],devices=[]
 const geom=(key,fn)=>{
  if(!geometries.has(key))geometries.set(key,fn())
  return geometries.get(key)
 }
 function mat(color,metalness=.12,roughness=.52){
  if(color?.isMaterial)return color
  const k=[color,metalness,roughness].join(':')
  if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,metalness,roughness}))
  return materials.get(k)
 }
 function mesh(p,x,y,z,g,m,sh=true){
  const a=new T.Mesh(g,m?.isMaterial?m:mat(m))
  a.castShadow=sh;a.receiveShadow=sh
  return place(a,p,x,y,z)
 }
 const group=(p,x=0,y=0,z=0)=>place(new T.Group(),p,x,y,z)
 function box(p,x,y,z,w,h,d,c,r=0){
  let g=geom(['box',w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
  return mesh(p,x,y,z,g,c,Math.max(w,h,d)>8)
 }
 function cyl(p,x,y,z,r,len,c,axis='y',seg=40){
  let g=geom(['cyl',r,len,seg].join(),()=>new T.CylinderGeometry(r,r,len,seg))
  const a=mesh(p,x,y,z,g,c,r>=4||len>25)
  if(axis==='x')a.rotation.z=-Math.PI/2
  if(axis==='z')a.rotation.x=Math.PI/2
  return a
 }
 const ball=(p,x,y,z,r,c)=>mesh(p,x,y,z,geom('ball'+r,()=>new T.SphereGeometry(r,24,16)),c,r>3)
 function tube(p,pts,r,c){
  const path=new T.CatmullRomCurve3(pts.map(v3))
  return mesh(p,0,0,0,new T.TubeGeometry(path,Math.max(24,pts.length*6),r,10,false),c,r>=1.5)
 }
 function line(p,pts,r,c){
  const a=group(p)
  for(let i=1;i<pts.length;i++){
   const b=v3(pts[i-1]),e=v3(pts[i]),h=b.distanceTo(e)
   if(h<.0001)continue
   const q=cyl(a,0,0,0,r,h,c,'z',12)
   q.position.lerpVectors(b,e,.5)
   q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),e.clone().sub(b).normalize())
  }
  return a
 }
 function plane(p,x,y,z,w,h,map,basic=true){
  const m=basic?new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}):new T.MeshStandardMaterial({map,transparent:true,roughness:.66})
  const a=mesh(p,x,y,z,geom('plane'+w+'/'+h,()=>new T.PlaneGeometry(w,h)),m,false)
  a.renderOrder=2
  return a
 }
 function texture(p,x,y,z,w,h,fn,pixels=768){
  const W=clamp(Math.ceil(pixels),16,4096),H=clamp(Math.round(W*h/w),8,4096)
  return plane(p,x,y,z,w,h,graphic(W,H,fn))
 }
 function screen(p,x,y,z,w,h,fn,pixels=768,separate=false){
  const q=texture(p,x,y,z,w,h,null,pixels),map=q.material.map,canvas=map.image
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4
  // A physical moving needle sits over a static dial. The magnifier instead
  // needs a parallax-free frontal rendering including that same indication.
  let dial=null
  if(separate){
   const plate=graphic(canvas.width,canvas.height)
   plate.minFilter=T.LinearMipmapLinearFilter
   q.material.map=plate
   dial={ctx:plate.image.getContext('2d'),map:plate}
  }
  const entry={mesh:q,canvas,ctx:canvas.getContext('2d'),map,fn,dial}
  q.userData.interaction={kind:'screen',index:screens.length}
  screens.push(entry);hits.push(q)
  return q
 }
 function label(p,x,y,z,text,h=6,color='#202a30',mw=Infinity){
  const key=String(text)+'|'+color
  if(!images.has(key)){
   const f='600 68px '+font
   const m=document.createElement('canvas').getContext('2d');m.font=f
   const w=clamp(Math.ceil(m.measureText(String(text)).width+8),12,4096)
   const map=graphic(w,90,(ctx,W,H)=>{
    ctx.fillStyle=color;ctx.font=f;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(String(text),W*.5,H*.51,W)
   })
   images.set(key,map)
  }
  const map=images.get(key), ratio=map.image.width/map.image.height,ht=Math.min(h*1.28,mw/ratio)
  return plane(p,x,y,z,ht*ratio,ht,map)
 }
 const steel=mat('#a4aaab',.8,.27),trim=mat('#414848',.42,.55),rubber=mat('#191c1d',.1,.8)
 function screw(p,x,y,z,r=2.2){
  const a=group(p,x,y,z)
  cyl(a,0,0,.35,r,.7,steel,'z',16)
  box(a,0,0,.72,r*1.42,r*.19,.08,trim)
  box(a,0,0,.72,r*.19,r*1.42,.08,trim)
  a.rotation.z=(x+2*y)*.3
  return a
 }
 function bind(a,key){
  a.userData.interaction={kind:'control',key}
  hits.push(a)
  return a
 }
 function body(p,x,y,z,w,h,d,title,col='#b7b8ad',front='#e1e0d1'){
  const a=group(p,x,y,z), q=group(a,0,0,d/2)
  box(a,0,0,-2,w,h,d-4,col,Math.min(6,h*.05))
  box(q,0,0,-3.1,w-1.5,h-1.5,3.3,trim,1.1)
  box(q,0,0,-1.1,w-3,h-3,2.2,front,1.0)
  for(let i of [-1,1]){
   for(let j of [-1,1]){
    screw(q,i*(w/2-8),j*(h/2-8),0)
    cyl(a,i*(w*.395),-h/2-4,j*d*.36,Math.min(12,w/12),8,rubber)
   }
   const edge=group(a,i*(w/2+.1),h*.12,-d*.15);edge.rotation.y=i*Math.PI/2
   texture(edge,0,0,0,d*.42,h*.4,(c,W,H)=>{
    c.fillStyle='rgba(20,25,25,.73)'
    for(let t=0;t<20;t++)for(let row=0;row<2;row++){
     c.beginPath();c.roundRect(t*W/20,H*(.5*row+.01),W/42,H*.42,W/84);c.fill()
    }
   },400)
  }
  if(title)label(q,0,h/2-12,.3,title,Math.min(h*.082,9),'#222729',w-44)
  devices.push({a,q,w,h,d,title})
  return q
 }
 function knob(p,x,y,z,r,key,text='',color='#363739'){
  const a=group(p,x,y,z), btn=group(a,0,0,.19*r)
  cyl(a,0,0,r*.055,r*1.07,r*.11,trim,'z')
  cyl(btn,0,0,r*.60,r,r*1.25,color,'z',48)
  const skirt=geom('knurl'+r,()=>{
   const geo=new T.CylinderGeometry(r,r,r*1.14,96,1,true),attr=geo.getAttribute('position')
   for(let i=0;i<attr.count;i++){
    const scale=i%97%2?1.038:1
    attr.setX(i,attr.getX(i)*scale);attr.setZ(i,attr.getZ(i)*scale)
   }
   geo.computeVertexNormals();return geo
  })
  mesh(btn,0,0,r*.61,skirt,color,false).rotation.x=Math.PI/2
  cyl(btn,0,0,r*1.23,r*.88,r*.09,color,'z')
  const isLight=mat(color).color?.getHSL({}).l>.35
  box(btn,0,r*.65,r*1.29,Math.max(.75,.115*r),r*.58,r*.05,isLight?D:E)
  if(text)label(a,0,1.57*r+.7,.32,text,clamp(r*.5,3.3,6),D,r*3.7)
  let ctrl=plugin.controls[key]
  if(ctrl)movements.push((s)=>{btn.rotation.z=2.42-4.84*(s[key]-(ctrl.min||0))/Math.max(1e-8,(ctrl.options?ctrl.options.length-1:ctrl.max)-(ctrl.min||0))||0})
  if(key)bind(a,key)
  return a
 }
 function button(p,x,y,z,w,h,key,text='',color='#353b40'){
  const a=group(p,x,y,z),kn=group(a)
  box(a,0,0,.8,w+2.2,h+2.2,1.6,rubber,1)
  box(kn,0,0,3,w,h,5,color,1.1)
  box(kn,0,h*.26,5.52,w*.34,.85,.2,E)
  movements.push((s)=>{kn.rotation.x=s[key]?.valueOf()?-.14:.14;kn.position.z=s[key]?-.85:0})
  if(text)label(a,0,h*.5+5.1,.28,text,4.4,D,w*2.35)
  if(key)bind(a,key)
  return a
 }
 function port(p,x,y,z,id,text='',color='#aa2620',r=5){
  const a=group(p,x,y,z)
  cyl(a,0,0,r*.12,r*1.12,r*.24,rubber,'z')
  cyl(a,0,0,r*.72,r,1.25*r,color,'z',24)
  cyl(a,0,0,r*1.38,r*.64,r*.14,steel,'z')
  cyl(a,0,0,r*1.46,r*.41,r*.04,rubber,'z')
  if(text)label(a,0,r+4.5,.35,text,clamp(r*.9,3.7,6),D,4.8*r)
  if(id==null)return a
  a.userData.interaction={kind:'port',key:id}
  ports[id]={obj:a,r,color};hits.push(a)
  return a
 }
 function display(p,x,y,z,w,h,format,col='#75f6bf',digits=6){
  const a=group(p,x,y,z)
  box(a,0,0,1,w+3,h+3,3.1,'#343b3c',1)
  box(a,0,0,2.3,w+1,h+1,1.5,'#0f1518',.55)
  let prev
  const map=graphic(Math.round(600),Math.min(560,Math.round(600*h/w)))
  const c=map.image.getContext('2d'),{width:W,height:H}=map.image
  const plate=plane(a,0,0,3.2,w,h,map)
  digital.push(map)
  plate.userData.interaction={kind:'screen',index:-2}
  plate.material.transparent=false;plate.material.depthWrite=true
  const masks={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111,'-':64,' ':0,E:121,L:56,o:92,F:113,U:62,H:118}
  function paint(s,o){
   const val=String(format(s,o)??'')
   if(val===prev)return
   prev=val
   c.fillStyle='#111a1b';c.fillRect(0,0,W,H)
   c.save()
   if(/^[0-9 .ELoFUH−-]*$/.test(val)){
    const v=val.replaceAll('−','-'),n=Math.max(digits,v.replaceAll('.','').length)
    const size=Math.min((W-22)/n,H*.60)
    c.translate((W-size*n)/2,(H-size*1.43)/2);c.scale(size,size);c.transform(1,0,-.055,1,.08,0)
    let i=n-v.replaceAll('.','').length
    function bar(x,y,v,on){
     c.save();c.translate(x,y)
     if(v)c.rotate(Math.PI/2)
     c.fillStyle=on?col:'#192526'
     c.shadowBlur=on?size*.14:0;c.shadowColor=col
     c.beginPath();c.moveTo(-.29,0);c.lineTo(-.225,-.055);c.lineTo(.225,-.055);c.lineTo(.29,0);c.lineTo(.225,.055);c.lineTo(-.225,.055);c.fill();c.restore()
    }
    for(const ch of v){
     if(ch==='.'){c.fillStyle=col;c.beginPath();c.arc(i-.086,1.34,.062,0,tau);c.fill();continue}
     const mask=masks[ch]||0
     const a=i+.43
     for(let [j,[x,y,u]] of [[a,.09,0],[a+.31,.40,1],[a+.31,1.035,1],[a,1.36,0],[a-.31,1.035,1],[a-.31,.40,1],[a,.718,0]].entries())bar(x,y,u,mask&(1<<j))
     i++
    }
   }else{
    c.font='bold '+(H*.68)+'px Consolas,'+font;c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(val,W/2,H/2,W*.96)
   }
   c.restore()
   const g=c.createLinearGradient(0,0,W*.2,H)
   g.addColorStop(0,'#d8f4f51f');g.addColorStop(.56,'#b3e1ef08');g.addColorStop(.57,'#06191805');g.addColorStop(1,'#163e3a05')
   c.fillStyle=g;c.fillRect(0,0,W,H);map.needsUpdate=true
  }
  movements.push(paint)
  return a
 }
 function meter(p,x,y,z,w,h,lo,hi,unit,read){
  const a=group(p,x,y,z)
  box(a,0,0,2.5,w+4,h+5,5,trim,2)
  box(a,0,0,5,w+1,h+1,1.5,'#f3efdf',.6)
  const angle=1.36, span=w*.445,R=span/Math.sin(angle/2),base=h*.32-R
  texture(a,0,0,6,w,h,(c,W,H)=>{
   const sc=W/w;c.scale(sc,sc);c.translate(w/2,h/2-base)
   c.strokeStyle='#262927';c.fillStyle='#262927';c.font='600 '+Math.min(h*.105,w*.053)+'px Arial'
   c.textAlign='center';c.lineWidth=w/720
   for(let i=0;i<=50;i++){
    let A=(i/50-.5)*angle
    c.save();c.rotate(A)
    c.beginPath();c.moveTo(0,-R);c.lineTo(0,-R+(i%5===0?w*.055:w*.027));c.stroke()
    if(i%10===0||i===25&&lo<0)c.fillText(+(lo+(hi-lo)*i/50).toPrecision(3),0,-R-w*.012,w*.14)
    c.restore()
   }
   c.beginPath();c.arc(0,0,R-w*.056,-Math.PI/2-angle/2,-Math.PI/2+angle/2);c.stroke()
   c.font='bold '+Math.min(h*.16,w*.085)+'px Arial';c.fillText(unit,0,R*-1+h*.425,w*.53)
  })
  const needle=group(a,0,base,6.5)
  const n=box(needle,0,R*.5,0,Math.max(.38,w*.005),R,.35,'#78261c')
  box(a,0,-.425*h,7,w+1,.16*h,3,'#2c2e2d',1)
  screw(a,0,-.425*h,8.6,Math.min(h*.06,5))
  movements.push((s,o)=>{
   const A=(.5-clamp(((+read(s,o)||0)-lo)/(hi-lo),-.02,1.02))*angle
   needle.rotation.z=A
   const b=clamp((-h*.37-base)/Math.cos(A),0,R*.92)
   n.scale.y=1-b/R;n.position.y=(R+b)/2
  })
  return a
 }
 let last=-1
 function update(s,o,t,force=false){
  lastState=s
  for(const f of movements)f(s,o,t)
  if(!force&&Math.abs(t-last)<1/24)return
  last=t
  for(const item of screens){
   const {ctx,map,canvas,fn}=item
   ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height)
   fn(ctx,canvas.width,canvas.height,s,o,t,item.dial);ctx.restore();map.needsUpdate=true
  }
 }
 return {root,mat,group,box,cyl,ball,tube,line,screw,texture,label,screen,case:body,bind,knob,button,port,display,meter,ports,hits,screens,devices,update,digital,latest:()=>lastState}
}
export function disposeTree(node,all=true) {
 const freed=new Set()
 function release(obj){if(!obj||freed.has(obj))return;freed.add(obj);obj.dispose?.()}
 node.traverse(o=>{
  release(o.geometry)
  if(all)for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m){release(m.map);release(m.bumpMap);release(m.envMap);release(m)}}
 })
}

