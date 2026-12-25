import {ink,alu,deg} from './optTools.js'
export function trimOpticalBench(k,p,m,scope,arm,plate,green,weights){
 const steel=k.mat('#c2c7c7',.77,.22),chromium=k.mat('#d2dcde',.85,.19),gilt=k.mat('#aa864f',.7,.3)
 const edge='#404649',nib='#111916'
 // Split collar on the travelling carriage and the sliding rule.
 for(const y of [-32,13]){
  k.cyl(arm,-40,y,0,21,7,steel)
  k.cyl(arm,-40,y+3.5,0,14,1,ink)
 }
 k.box(arm,-36,-14,22,34,2.1,.7,edge)
 k.cyl(arm,0,-41,39,6.8,24,steel)
 k.cyl(arm,0,-36,-33,6,15,gilt)
 k.cyl(arm,-40,0,27,7,16,steel,'z')
 k.box(p,-100,310,2,48,25,17,alu,2)
 k.screw(p,-117,310,11,3.9);k.screw(p,-83,310,11,3.9)
 k.cyl(p,-100,303,19,8,18,ink,'z')
 k.cyl(p,-40,566,0,14.5,6,gilt);k.cyl(p,-40,570,0,12,3,steel)
 k.cyl(p,-42,24,0,109,2,'#6ca492')
 k.cyl(p,-42,25,0,101,2,green)
 for(let i=0;i<3;i++){
  const x=-42+84*Math.sin(i*Math.PI*2/3),z=84*Math.cos(i*Math.PI*2/3)
  k.cyl(p,x,26,z,8,3,steel);k.cyl(p,x,27,z,4,4,edge,'y',6)
 }
 const disk=k.group(p,-22,26.1,64);disk.rotation.x=-Math.PI/2
 k.texture(disk,0,0,0,60,16,(c,w,h)=>{
  c.fillStyle='#294f4b';c.fillRect(0,0,w,h);c.strokeStyle='#bad0ad';c.lineWidth=3;c.strokeRect(5,5,w-10,h-10)
  c.font='bold 28px "Microsoft YaHei"';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f1f0db'
  c.fillText('光 杠 杆    望 远 镜',w/2,h/2,w-24)
 },360)
 // The front blade and the rear V are on the same optical axis.
 k.box(scope,0,26,-68,2.1,7,5,nib)
 for(const i of [-1,1]){
  const notch=k.box(scope,i*3.7,27,70,2.5,7,5,nib)
  notch.rotation.z=-i*.32
 }
 k.cyl(scope,0,0,-95.25,18.5,.8,k.mat('#254049',.52,.13),'z')
 for(let [z,r,h,mat] of [[-94,19.2,1.4,ink],[-90,23.4,3.1,steel],[-72,22,3,chromium],[-67,21.4,1.7,edge],[58,21.4,2.3,steel],[76,21.65,10,steel],[83,17,1.5,nib],[96,16.7,6,chromium],[102,16.4,2,edge],[105,14,2,gilt],[119,13.5,1.7,edge],[124,13.1,.9,edge]])k.cyl(scope,0,0,z,r,h,mat,'z')
 const collar=k.group(scope);k.bind(collar,'focus')
 k.cyl(collar,30,0,0,10,25,steel,'x',36)
 k.cyl(collar,39.9,0,0,11,3,alu,'x',32)
 k.cyl(collar,41.5,0,0,7,2,edge,'x',32)
 k.cyl(collar,42.6,0,0,4,1,steel,'x',6)
 // Gauge mount, clamp nuts, and the three feet that define the optical lever.
 for(let x of [-101,101]){
  k.cyl(m,x,62,-70,14,2,steel)
  for(const h of [296,1151]){
   k.cyl(m,x,h,-43,3.7,20,steel,'z')
   k.cyl(m,x,h,-32,8,11,nib,'z',12)
   k.cyl(m,x,h,-26,4,2,edge,'z')
  }
  k.cyl(m,x,1171,-70,12.6,6,chromium)
  for(const z of [39,-123]){
   k.cyl(m,x,25,z,9,3,steel)
   k.cyl(m,x,29,z,6,5,nib,'y',6)
  }
 }
 k.cyl(m,0,1144,-70,17,6,steel)
 k.cyl(m,0,1134,-70,10,14,gilt)
 k.cyl(m,0,1127,-70,8,9,ink,'y',8)
 k.cyl(m,0,281,-70,12,15,steel)
 k.cyl(m,0,267,-70,9,15,gilt)
 k.cyl(m,0,307,-70,7,19,chromium)
 for(const x of [-17,17]){
  k.cyl(m,x,321,0,5,2,gilt)
  k.box(m,x,332,0,4,24,9,edge,1)
  k.cyl(plate,x,0,-2,4.9,14,steel,'x')
 }
 const pitch=k.group(plate,27,0,0)
 k.cyl(pitch,4,0,0,6.8,8,ink,'x',24);k.cyl(pitch,8,0,0,4.8,1,steel,'x')
 k.bind(pitch,'tilt')
 const yaw=k.group(m,-18,325,-22)
 k.cyl(yaw,0,0,0,6,8,ink);k.bind(yaw,'yaw')
 k.cyl(m,0,41,-70,46,4,ink);k.cyl(m,0,38,-70,25,2,steel)
 k.cyl(m,0,34,-70,9,7,gilt,'y',6)
 for(let i=0;i<weights.length;i++){
  const g=weights[i]
  g.userData.loadIndex=i
  k.cyl(g,0,-9,0,44.25,1.5,edge)
  k.cyl(g,0,9,0,44.3,1.4,chromium)
  k.cyl(g,0,10.65,0,36,.5,k.mat('#aeb0ae',.71,.37))
  k.cyl(g,0,10.95,0,7,.4,nib)
  k.box(g,20,11,0,40,.2,5,edge)
  k.box(g,43.85,0,0,.38,20,5,edge)
 }
 return s=>{pitch.rotation.x=deg*s.tilt*35;yaw.rotation.y=deg*s.yaw*35}
}

