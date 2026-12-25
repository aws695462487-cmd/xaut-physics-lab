import {clamp,net} from './physics.js'
export const num=(label,group,max,value=0,step=1,unit='',min=0)=>({label,group,max,min,value,step,unit})
export const sw=(label,group,options=['关','开'],value=0)=>({label,group,options,value})
export const ohm=(label,value=0)=>({...num(label,'十进电阻箱',99999.9,value,.1,'Ω'),drag:1,hint:'可输入总阻值，盘面按十进位同步。'})
export const ok=rows=>rows.filter(r=>r.valid&&r.accurate)
export const uniq=(arr,key)=>[...new Map(arr.map(x=>[key(x),x])).values()]
export function pair(s,a,b,x,y){return net(s,a,x)&&net(s,b,y)||net(s,a,y)&&net(s,b,x)}
// Resistive branches [from,to,ohms,open circuit voltage]. Equipotential
// wires collapse first. Tiny bleeders prevent singular floating islands.
export function circuit(s,branches){
 const rep=new Map(),find=x=>{while(rep.has(x))x=rep.get(x);return x}
 for(const [x,y] of s.wires){const a=find(x),b=find(y);if(a!==b)rep.set(a,b)}
 const nodes=[...new Set(branches.flatMap(([a,b])=>[find(a),find(b)]))]
 const id=x=>nodes.indexOf(find(x)),n=nodes.length
 const m=nodes.map((_,i)=>{const row=new Float64Array(n+1);row[i]=1e-12;return row})
 const edges=branches.map(([a,b,r,e=0])=>[id(a),id(b),1/Math.max(.0001,r),e])
 for(const [a,b,g,e] of edges)if(a!==b){
  m[a][a]+=g;m[b][b]+=g;m[a][b]-=g;m[b][a]-=g;m[a][n]+=e*g;m[b][n]-=e*g
 }
 for(let i=0;i<n;i++){
  const row=m[i],d=row[i]||1e-14
  for(let j=i;j<=n;j++)row[j]/=d
  for(let l=0;l<n;l++)if(l!==i){const q=m[l],f=q[i];if(f)for(let j=i;j<=n;j++)q[j]-=f*row[j]}
 }
 const V=(a,b)=>(m[id(a)]?.[n]||0)-(m[id(b)]?.[n]||0)
 const I=edges.map(([a,b,g,e])=>(m[a][n]-m[b][n]-e)*g)
 return {V,I}
}
export const dark='#24252a',red='#ac2521',ivory='#e2decf'
export function plate(k,x,z,w,d,h,body=dark,face='#383936'){
 const a=k.group(k.root,x,h,z);a.rotation.x=-Math.PI/2
 k.box(a,0,0,-h/2,w,d,h,body,7);k.box(a,0,0,-1,w-3,d-3,4,face,3)
 for(let i of [-1,1])for(let j of [-1,1])k.screw(a,i*(w/2-10),j*(d/2-9),1)
 return a
}
export function decades(controls){
 for(const [key,c] of Object.entries(controls))if(c.group==='十进电阻箱'){
  for(let i=0;i<6;i++)controls[key+'Digit'+i]={...num(c.label+' ×'+10**(4-i),c.group,9,Math.floor(Math.round(c.value*10)/10**(5-i))%10),hidden:true,drag:.04}
 }
 return controls
}
export function rotate(s,key){
 const [id,index]=key.split('Digit')
 if(!(id+'Digit0' in s))return
 if(index!==undefined){
  let total=0
  for(let i=0;i<6;i++)total+=s[id+'Digit'+i]*10**(5-i)
  s[id]=total/10
 }else for(let i=0;i<6;i++)s[id+'Digit'+i]=Math.floor(Math.round(s[id]*10)/10**(5-i))%10
}
export function boxR(k,x,z,id,title){
 const a=plate(k,x,z,230,130,72),moves=[]
 k.label(a,0,51,1.3,title,7,ivory)
 for(let j=0;j<2;j++)k.port(a,(j*2-1)*91,36,1,id+j,'',j?dark:red,8)
 for(let i=0;i<6;i++){
  const g=k.group(a,((i%3)-1)*58,i<3?24:-31,1.3)
  const ring=k.group(g),key=id+'Digit'+i
  k.cyl(ring,0,0,2,20,4,'#111119','z')
  k.cyl(ring,0,0,5,15,2,'#25242a','z')
  k.cyl(ring,0,0,11,11,12,'#1d1c23','z',14)
  k.cyl(ring,0,0,17,9,1,'#3e3d42','z')
  k.box(ring,0,-6,17.6,1,5,.4,ivory)
  k.texture(ring,0,0,4.2,40,40,(c,W,H)=>{
   c.translate(W/2,H/2);c.fillStyle='#fcf3da';c.font='bold 32px Arial';c.textAlign='center'
   for(let j=0;j<10;j++){
    c.fillText(j,0,H*.483)
    c.rotate(-Math.PI/5)
   }
  },280)
  k.bind(ring,key)
  k.label(g,0,-22,.2,'▲',5,ivory)
  k.label(g,0,-27,.2,'×'+10**(4-i),4.6,ivory)
  moves.push(s=>ring.rotation.z=-Math.floor(Math.round(s[id]*10)/10**(5-i))%10*Math.PI/5)
 }
 k.bind(a,id)
 return s=>moves.forEach(f=>f(s))
}
export function slider(k,x,z,four=false){
 const a=k.group(k.root,x,0,z),metal=k.mat('#b1aea2',.76,.25)
 k.box(a,0,8,0,268,16,90,'#363131',4)
 for(const i of [-1,1]){
  k.box(a,i*114,55,0,9,91,70,ivory,4)
  k.port(a,i*114,35,35,i<0?'L':'R',i<0?'A':'B',dark,7)
  if(i<0||four)k.port(a,i*114,87,35,i<0?'W':'W2','滑端',red,7)
 }
 k.cyl(a,0,50,0,28,222,'#6e5740','x')
 for(let i=-106;i<=106;i+=3)k.cyl(a,i,50,0,28.6,1.7,metal,'x',24)
 k.cyl(a,0,88,0,4,240,metal,'x')
 const b=k.group(a,0,88,0);k.box(b,0,0,0,20,20,24,'#947344',2);k.cyl(b,0,16,0,11,17,dark);k.bind(b,'slide')
 return s=>b.position.x=(s.slide-50)*2.1
}
export function dial(k,a,x,y,w,h,unit,lo,hi,fn,model='44C2-A'){
 k.box(a,x,y,4,w+6,h+6,8,'#afa996',2)
 const pivot=.29*h-.604*w
 const head=k.group(a,x,y+pivot,9.55)
 const pointer=k.box(head,0,0,0,Math.max(w*.0048,.41),1,.31,k.mat('#8d231c',.26,.43))
 pointer.castShadow=false
 let last=''
 const q=k.screen(a,x,y,8.2,w,h,(c,W,H,s,o,t,dial)=>{
  const r=W*.604
  const [left,right]=[typeof lo==='function'?lo(s,o):lo,typeof hi==='function'?hi(s,o):hi]
  const key=left+'/'+right
  if(last!==key){
   const c=dial.ctx;c.save()
  c.fillStyle='#f0eee1';c.fillRect(0,0,W,H);c.translate(W/2,H*.21+r)
  c.fillStyle=c.strokeStyle='#1e2024';c.textAlign='center';c.font='bold '+W*.046+'px Arial'
  for(let i=0;i<=50;i++){
   c.save();c.rotate((i/50-.5)*1.56);c.lineWidth=W*(i%5?.0016:.003)
   c.beginPath();c.moveTo(0,-r);c.lineTo(0,-r+W*(i%5?.033:.06));c.stroke()
   if(!(i%(left<0?5:10)))c.fillText(+Math.abs(left+(right-left)*i/50).toPrecision(4),0,-r-W*.023,W*.115)
   c.restore()
  }
  c.beginPath();c.arc(0,0,r-W*.06,-Math.PI/2-.78,-Math.PI/2+.78);c.stroke()
  c.font='bold '+W*.085+'px Arial';c.fillText(unit,0,-r+H*.35)
  c.font=W*.032+'px Arial';c.fillText(model,-.31*W,-r+H*.49);c.fillText('⎓    1.5    ☆',.31*W,-r+H*.49)
  c.restore();dial.map.needsUpdate=true;last=key
  }
  c.drawImage(dial.map.image,0,0)
  const turn=(clamp((fn(s,o)-left)/(right-left),-.015,1.015)-.5)*1.56
  const foot=clamp((-.373*h-pivot)/Math.cos(turn),0,.53*w),tip=.616*w
  head.rotation.z=-turn
  pointer.position.y=(tip+foot)*.5;pointer.scale.y=tip-foot
  c.translate(W/2,H*.21+r);c.save();c.rotate(turn)
  c.strokeStyle='#9d1c14';c.lineWidth=W*.004;c.beginPath();c.moveTo(0,0);c.lineTo(0,-r-W*.012);c.stroke();c.restore()
 },700,true)
 pointer.userData.interaction=q.userData.interaction
 k.box(a,x,y-h*.41,9,w+1,h*.185,5,dark,1)
 k.screw(a,x,y-h*.405,12,h*.055)
}
export function toggle(k,a,x,y,key,label){
 const m=k.mat('#aaa9ac',.8,.19)
 k.label(a,x,y+16,1.2,label,5,dark,31)
 k.cyl(a,x,y,3,6,6,dark,'z');k.cyl(a,x,y,6,5,3,m,'z',6)
 const b=k.group(a,x,y,7);k.cyl(b,0,0,8,1.8,16,m,'z');k.ball(b,0,0,16,2.5,m);k.bind(b,key)
 return s=>b.rotation.x=s[key]?-.59:.59
}

