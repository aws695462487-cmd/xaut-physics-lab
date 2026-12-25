import * as T from 'three'
const ink='#212730',metal='#c1baaa',chalk='#e5e5da'
export function rim(k,p,w,h,col,depth=5,b=5){
 for(const side of [-1,1]){
  k.box(p,0,side*(h-b)/2,depth/2-1,w,b,depth,col,1)
  k.box(p,side*(w-b)/2,0,depth/2-1,b,h-b*2,depth,col,1)
 }
}
// Printed surround with the legend interrupting the lower edge, as on the LB panels.
export function meterLine(k,p,x,y,z,w,h,name){
 k.texture(p,x,y,z,w,h,(c,W,H)=>{
  c.scale(W/w,H/h)
  c.font='bold 5px "Microsoft YaHei",sans-serif'
  c.strokeStyle='#bec7cb';c.fillStyle='#f1f2eb';c.lineWidth=1.25;c.textAlign='center'
  c.beginPath();c.roundRect(1,1,w-2,h-5,2.4);c.stroke()
  const m=c.measureText(name).width
  c.clearRect((w-m)/2-2,h-6,m+4,4)
  c.fillText(name,w/2,h-2)
 },440)
}
// Model the moulded flutes in one mesh, with the index attached to the rotating cap.
export function pot(k,p,x,y,z,r,key,col='#bebcb3',length=1.7,cap=col){
 const a=k.bind(k.group(p,x,y,z),key),b=k.group(a,0,0,r*.41),chrome=k.mat(metal,.8,.22)
 k.cyl(a,0,0,r*.08,r*1.11,r*.16,chrome,'z')
 k.cyl(a,0,0,r*.26,r*.97,r*.26,chrome,'z',6)
 const profile=[[.84,0],[1,.1],[1,length-.14],[.93,length-.07],[.91,length],[.8,length+.035],[0,length+.035]]
 const geo=new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u*r,v*r)),72)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const j=i%profile.length,a=(i-j)/profile.length%4
  if(j===1||j===2){
   const f=a<2?.938:1
   pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f)
  }
 }
 geo.computeVertexNormals()
 const body=new T.Mesh(geo,k.mat(col,.22,.37))
 body.rotation.x=Math.PI/2;body.castShadow=body.receiveShadow=true;b.add(body)
 k.cyl(b,0,0,(length+.053)*r,.81*r,.042*r,k.mat(cap,.29,.39),'z')
 k.box(b,0,.62*r,(length+.08)*r,.12*r,.54*r,.055*r,k.mat(col).color.r>.28?ink:chalk)
 return (value,lo=0,hi=1,span=2.42)=>{b.rotation.z=span*(1-2*(value-lo)/(hi-lo))}
}
export function ticks(k,p,x,y,z,r,n,span=2.42,color=ink,labels=null){
 const size=2*(r+(labels?10:3))
 k.texture(p,x,y,z,size,size,(c,W,H)=>{
  c.translate(W/2,H/2);c.scale(W/size,H/size);c.strokeStyle=c.fillStyle=color
  c.font='600 4px Arial';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<=n;i++){
   const a=span*(2*i/n-1),m=Math.sin(a),h=-Math.cos(a)
   c.lineWidth=labels||i%5===0?.77:.42
   const end=r+(labels||i%5===0?2.8:1.6)
   c.beginPath();c.moveTo(m*r,h*r);c.lineTo(m*end,h*end);c.stroke()
   if(labels)c.fillText(labels[i],m*(r+5.8),h*(r+5.8))
  }
 },420)
}
export function rocker(k,p,x,y,z,key,red=true,wide=false){
 const w=wide?24:15,h=wide?17:21
 const a=k.bind(k.group(p,x,y,z),key),cap=k.group(a,0,0,3.5)
 k.box(a,0,0,1.3,w+4,h+4,3.6,'#161719',1)
 k.box(cap,0,0,0,w-1,h-1,5,k.mat(red?'#ad211c':'#222124',.14,.35),1.1)
 for(const sign of [-1,1])k.label(cap,0,sign*h*.22,2.56,red?sign>0?'ON':'OFF':sign>0?'Ⅰ':'○',4,chalk)
 return s=>{cap.rotation.x=s[key]?-.28:.28}
}
export function latch(k,p,x,y,z,key,left,right,col='#cb2515'){
 const a=k.bind(k.group(p,x,y,z),key)
 k.cyl(a,0,0,.8,6.85,1.6,'#242424','z')
 const cap=k.group(a)
 k.cyl(cap,0,0,4,6.1,8,col,'z')
 k.ball(cap,0,0,8,6.1,col).scale.z=.38
 for(const sign of [-1,1]){
  const X=x+sign*17
  k.box(p,X,y+1,z+.14,8,1.6,.22,ink)
  k.box(p,X,y+(sign>0?2:3),z+.14,4,sign>0?2:4,.25,ink)
  k.label(p,X,y-5,z+.24,sign>0?right:left,4.5)
 }
 return s=>{cap.position.z=s[key]?-5.7:0}
}
export function keycap(k,p,x,y,key,text,col='#125589',tilt=0){
 const a=k.bind(k.group(p,x,y,0),key),cap=k.group(a)
 a.rotation.z=tilt
 k.box(a,0,0,.55,14,13,1.2,'#31383f',.6)
 k.box(cap,0,0,1.52,13.2,12,2.7,col,.8)
 k.box(cap,0,0,2.81,12.1,10.9,.25,'#abc1c7')
 k.box(cap,0,0,2.99,11.5,10.3,.18,col)
 if(text){
  const name=k.label(cap,0,0,3.16,text,text.length>1?4.55:6,'#f0eee1',11)
  name.rotation.z=-tilt
 }
 let prev
 return s=>{if(prev!==s[key]){cap.position.z=prev===undefined?0:-1.1;prev=s[key]}else cap.position.z=0}
}
