import {jitter} from './bench.js'

import {CircleGeometry} from 'three'
import {mean} from './physics.js'
import {trimOpticalBench} from './youngFinish.js'
import {deg,ink,alu,dial,pick,good,lens,finish,shaft,rack} from './optTools.js'
const A='望远镜支架',B='反射镜',C='观察与加载',D=1000,b=70,L=900,d=.638,K=8*D*L*9.8/(Math.PI*d*d*b*1000)
const aligned=s=>[s.h,s.pitch,s.x,s.yaw,s.tilt].join('/')
export default function make(variant=0,task=0){
 return {
 variants:['准星式望远镜 · 光杠杆'],tasks:['装调与读尺','加减载测 E'],
 goal:task?'钢丝 L=900 mm、d=0.638 mm，镜尺距 D=1000 mm，臂长 b=70 mm。由预载起每次加 1 kg 至 7 kg，再逐级卸回，重力加速度 9.80 m/s²。最高点读一次，求 E。':'在预载状态完成瞄准，在反射镜内找到距尺下端 15～80 mm 的清晰尺像，估读至 0.1 mm。',
 theory:'准星瞄准小镜，镜面转 α 使反射方向变 2α。先调目镜看叉丝，再调物镜从镜面过渡到尺的虚像。读中央水平线，刻数向上增加。伸长 ΔL=bΔs/(2D)，E=8DLΔF/(πd²bΔs)。同载荷取往返均值，按 0～3 kg 各跨四级逐差。最高点为往返共用。',
 limitations:'支架和镜筒参考两片。拉伸架、尺寸、钢丝及轻微回程差为模拟设定，参照报告的八级往返表。按近轴正像模型，准星为等效光轴视图。眼位偏移与离焦造成的视差为定性近似。预载已挂好，未另做钢丝测径。',
 controls:{
 cap:pick(A,'物镜盖',['取下','盖上'],1),lock:pick(A,'支架',['松开','锁紧'],1),
 h:dial(A,'镜轴高度',250,450,1,300,'mm'),x:dial(A,'底座左右',-80,80,.1,25,'mm',.28),pitch:dial(A,'俯仰',-2,2,.01,.48,'°'),
 yaw:dial(B,'水平偏转',-6,1,.01,-1.8,'°'),tilt:dial(B,'仰角',-4,5,.01,-2.5,'°'),
 eye:dial(C,'目镜 · 叉丝',0,100,1,12),focus:dial(C,'物镜调焦',.7,2.4,.01,.8,'m'),
 eyeShift:{...dial(C,'眼位上下',-3,3,.1,0,'mm'),hint:'小幅上下移动眼睛。若叉丝和刻度发生相对移动，继续调物镜。'}, 
 mass:{...dial(C,'追加砝码',0,7,1,0,'kg',.04),hint:'点桌上的砝码逐个加挂，点架上的砝码逐个卸下。保留预载。'}},
 onBench(s){
  s.h=300+Math.round(17*jitter(s,12))
  s.x=+(25+10*jitter(s,13)).toFixed(1)
  s.pitch=+(.48+.3*jitter(s,14)).toFixed(2)
  s.tilt=+(-2.5+1.2*jitter(s,15)).toFixed(2)
  s.eye=12+Math.round(10*jitter(s,16))
 },
 initial:{down:false},ports:{},
 clickControl(s,h){if(h.key!=='mass'||h.obj?.userData.loadIndex==null)return;return s.mass+(h.obj.userData.loadIndex>s.mass?1:-1)},
 feedback:(key,s)=>key==='h'&&s.lock?'支架已经锁紧，松开锁紧螺钉才能改变高度。':'',
 change(s,key,old){if(key==='h'&&s.lock)s.h=old;if(key==='mass')s.down=s.mass<old},
 evaluate(s){
 let y=s.h-350+D*Math.tan(s.pitch*deg),x=s.x,
 ds=K*s.mass/(202+8*jitter(s,10))+(s.down?.06:-.06)*Math.sin(Math.PI*s.mass/7),
 drift=(2-s.focus)/s.focus,parallax=Math.abs(drift)*6,
 u=x+100+D*Math.tan(2*s.yaw*deg),v=50+8*jitter(s,11)+y+D*Math.tan((2*s.tilt+s.pitch)*deg)+ds+(s.eyeShift||0)*drift,
 issues=[],aim=Math.abs(x)<10&&Math.abs(y)<10,see=Math.abs(u)<13&&v>=0&&v<=250,
 sharp=Math.abs(s.focus-2)<=.065&&Math.abs(s.eye-52)<=6,
 clear=sharp&&parallax<=.1,ok=!s.cap&&aim&&see&&clear&&s.lock
 if(s.cap)issues.push('先取下物镜盖。')
 if(!aim)issues.push('沿准星看镜框。'+(Math.abs(y)>=10?(y>0?'镜筒偏高，降低支架或俯仰。':'镜筒偏低，抬高支架或俯仰。'):'')+(Math.abs(x)>=10?(x>0?'底座向左移。':'底座向右移。'):''))
 if(!s.lock)issues.push('调好高度后重新锁紧支架。')
 if(aim&&!see)issues.push('已对镜。'+(Math.abs(u)>=13?(u>0?'水平偏转往负向调。':'水平偏转往正向调。'):'')+(v<0?'反射偏低，增大仰角。':v>250?'反射偏高，减小仰角。':''))
 if(Math.abs(s.eye-52)>6)issues.push('叉丝模糊。单独调目镜，先让黑线边缘变清楚。')
 if(Math.abs(s.focus-2)>.065)issues.push('物镜先找 1 m 镜框，再对焦到镜后虚像。')
 if(sharp&&!clear)issues.push('尺像看似清晰，上下移动眼睛时相对叉丝仍会移动超过 0.1 mm。微调物镜消除视差。')
 if(!task&&s.mass)issues.push('本项只读预载。把追加砝码卸回零。')
 let margin=v>=15&&v<=80
 if(ok&&!s.mass&&!margin)issues.push('调小镜仰角至尺的低段，预留加载空间。')
 return {x,y,u,v,ds,aim,see,clear,parallax,issues,readings:[['镜内',s.cap?'黑场':!aim?'偏离镜心':!see?'未对尺':!sharp?'失焦':!clear?'仍有视差':'刻线可辨'],[s.mass?(s.down?'卸载':'加载'):'预载',(s.mass*9.8).toFixed(1)+' N']],values:[s.mass,ok?+v.toFixed(1):null],valid:!!(ok&&(s.mass?task:margin))}
 },
 columns:['追加 / kg','读数 / mm'], tolerance:[0,.16],
 check(s,o,rows){
 let r=good(rows)
 return [['瞄准镜面','取盖，松支架调至约 350 mm，锁紧。看准星窗，调俯仰与底座使镜框居中。',!s.cap&&o.aim&&!!s.lock,'lock'],
 ['反射找尺','沿镜筒方向看准星窗，尺在镜筒左约 100 mm。水平偏转约 −3°，小镜仰角调到尺下段。',o.aim&&o.see&&!s.cap,'yaw'],
 ['分开调焦','从目镜窗观察。先调清十字丝，再调实镜框，最后向远处调清尺像。轻移眼位，检查刻线是否相对叉丝移动。',o.aim&&o.clear&&o.see&&!s.cap,'eye'],
 ['读预载尺像','锁紧，追加为零。让水平叉丝落在 15～80 mm，按毫米刻度估读。',r.some(a=>a.v[0]===0),'tilt'],
 ...(task?[['往返逐差',seriesIssue(r),!!series(rows),'mass']]:[])]
 },
 analyze(rows){
 let r=good(rows),a=series(rows),result=null,text='先在尺下段记录预载读数。'
 if(!task&&r.length){result=r.at(-1).v[1];text='水平叉丝读数 '+result.toFixed(1)+' mm。'}
 if(task&&r.length)text=seriesIssue(r)
 if(task&&a){let m=a.slice(0,8).map((v,i)=>(v+a[14-i])/2),delta=mean(m.slice(4).map((v,i)=>v-m[i]))
 result=K*4/delta;text='往返均值（mm）'+m.map(x=>x.toFixed(2)).join('、')+'。四级 ΔF=39.2 N，平均 Δs='+delta.toFixed(3)+' mm，ΔL='+(delta*b/2/D).toFixed(4)+' mm，E='+result.toFixed(2)+' GPa。'}
 return {text,result,label:task?'E / GPa':'预载读数 / mm',tol:task?2:.16,plot:task?{x:'追加 / kg',y:'尺 / mm',points:r.map(a=>a.v),line:true}:undefined}
 },build,views:[['全景',[310,1020,2110],[0,553,0]],['支架',[841,510,350],[502,333,10]],['准星',[620,378,0],[600,378,0]],['目镜',[679,350,0],[620,350,0]],['小镜',[-235,447,151],[-510,325,0]],['砝码',[-231,150,275],[-570,131,0]]]
 }
}
const correctBranch=(q,j)=>j===0||j===14||q.s.down==null||!!q.s.down===(j>7)
function seriesIssue(r){
 const start=r.findLastIndex((q,i)=>q.v[0]===0&&r[i-1]?.v[0]!==1)
 if(start>=0)for(let j=1;j<15&&start+j<r.length;j++){
  const q=r[start+j]
  if(aligned(q.s)!==aligned(r[start].s))return '加载中光路改变，零点不再一致。恢复原光路补测，或从预载重新开始。'
  if(q.v[0]!==7-Math.abs(7-j))return '载荷次序不连续。检查有无漏记或重复记录，最高点只读一次。'
  if(!correctBranch(q,j))return q.v[0]+' kg 的实际加卸方向与记录顺序不符。先退回上一级，再沿原方向到达该点。'
 }
 return '保持同一光路，按 0→7→0 逐级加卸，7 kg 只读一次。'
}
function series(rows){
 let r=good(rows)
 for(let i=0;i+15<=r.length;i++){
 let a=r.slice(i,i+15)
 if(a.every((q,j)=>q.v[0]===7-Math.abs(7-j)&&correctBranch(q,j)&&aligned(q.s)===aligned(a[0].s)))return a.map(q=>q.v[1])
 }
}
let rulerFace
function virtualRuler(){
 if(rulerFace)return rulerFace
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=3024
 const c=canvas.getContext('2d')
 c.scale(12,12);c.translate(16,251)
 c.fillStyle='#edead9';c.fillRect(-16,-250,32,250)
 c.fillStyle='#1d2023';c.font='5px Arial';c.textAlign='right'
 for(let i=0;i<=250;i++){
  c.fillRect(-15,-i,i%10?i%5?12:17:21,.15)
  if(!(i%10))c.fillText(i,15,1.6-i)
 }
 return rulerFace=canvas
}
function view(c,w,h,s,o,near){
 const blur=x=>near||x<.035?'none':'blur('+x+'px)'
 lens(c,w,h,!near&&s.cap?'#060607':'#c0bdb0')
 if(!near&&s.cap)return finish(c)
 const f=near?2.4:13
 c.save();c.scale(f,f);c.translate(-o.x,o.y)
 c.filter=blur(Math.min(23,25*Math.abs(s.focus-1)))
 c.fillStyle='#616565';c.fillRect(-25,24,50,220);c.fillStyle='#333b3d';c.fillRect(-22,-24,44,48)
 c.beginPath();c.rect(-19,-21,38,42);c.clip()
 c.filter=blur(Math.min(26,45*Math.max(0,Math.abs(2-s.focus)-.04)))
 c.fillStyle=o.v<0?'#609589':'#b1b8bc';c.fillRect(-24,-25,48,50)
 c.translate(o.x-o.u/2,o.v/2-o.y);c.scale(.5,.5)
 c.drawImage(virtualRuler(),-16,-251,32,252)
 c.restore()
 c.filter=blur(Math.max(0,Math.abs(s.eye-52)-4)*.45)
 c.fillStyle='#171718';c.fillRect(-300,-1,600,2);c.fillRect(-1,-300,2,600)
 if(near){c.beginPath();c.moveTo(-13,80);c.lineTo(0,0);c.lineTo(13,80);c.fill()}
 finish(c)
}


function build(k){
 let root=k.group(k.root);root.rotation.y=Math.PI/2
 let p=k.group(root,0,0,500),m=k.group(root,0,0,-500),green='#83b6a4',steel=k.mat('#dadedd',.75,.21)
 k.bind(k.cyl(p,-42,12,0,111,24,green),'x')
 for(let [x,r,H] of [[-40,13,546],[-100,6,342]]){k.cyl(p,x,H/2+24,0,r,H,steel);k.cyl(p,x,44,0,r+6,40,green)}
 k.box(p,-100,425,0,32,250,5,'#ede8d7')
 let ruler=k.texture(p,-100,425,-2.8,32,250,(c,w,h)=>{
 c.fillStyle='#ede8d7';c.fillRect(0,0,w,h);c.fillStyle=ink;c.font='36px Arial'
 for(let i=0;i<=250;i++){c.fillRect(0,h-i*h/250,i%10?90:146,2);if(!(i%10))c.fillText(i,153,h-i*h/250+12)}
 },256);ruler.rotation.y=Math.PI
 let arm=k.group(p),scope=k.group(arm)
 k.bind(k.box(arm,-33,-10,0,53,66,43,alu,5),'h')
 const lock=rack(k,arm,-40,0,35,14,24,'lock');lock.rotation.x=Math.PI/2
 k.box(arm,0,-32,0,26,11,95,alu,3)
 rack(k,arm,0,-45,39,9,17,'pitch')
 shaft(k,scope,0,165,21);shaft(k,scope,-84,22,23,ink)
 let cap=shaft(k,scope,-99.7,7.5,24,ink);k.bind(cap,'cap')
 k.cyl(cap,0,-3.8,0,21.8,.33,'#454c50','y',64)
 k.cyl(cap,0,-4.04,0,20.8,.31,'#20282a','y',64)
 for(let i=0;i<56;i++){
  const a=i*Math.PI/28
  k.cyl(cap,24*Math.cos(a),0,24*Math.sin(a),.46,5.6,'#2f3334','y',6)
 }
 shaft(k,scope,91,30,16);k.bind(shaft(k,scope,114,21,13,ink),'eye')
 let wheel=rack(k,scope,28,0,0,13,20,'focus');wheel.rotation.z=Math.PI/2
 for(let z of [-68,70])k.box(scope,0,24,z,5,8,6,alu)
 // Round optical stops keep the four corners of the canvas inside the eyecup.
 for(const [y,z,size,near] of [[28,74,9,true],[0,125,21,false]]){
  const q=k.screen(scope,0,y,z,size,size,(...a)=>view(...a.slice(0,5),near))
  q.geometry=new CircleGeometry(size/2,96)
  Object.assign(q.geometry.parameters,{width:size,height:size})
 }
 k.box(m,0,12,-37,260,24,214,green,9)
 for(let x of [-101,101]){k.cyl(m,x,595,-70,12,1150,steel);for(let h of [40,297,1152])k.cyl(m,x,h,-70,18,32,green)}
 for(let h of [297,1152])k.box(m,0,h,-70,238,23,38,green,6)
 k.cyl(m,0,702,-70,.65,900,steel)
 for(let y of [1154,255])k.cyl(m,0,y,-70,10,38,ink)
 k.box(m,0,298,-23,85,19,93,alu,3)
 let plate=k.group(m,0,350,0)
 k.bind(k.box(plate,0,0,0,44,48,6,ink,2),'yaw')
 k.bind(k.box(plate,0,0,3.4,38,42,1,k.mat('#aac1cb',.55,.13)),'tilt')
 k.box(m,0,318,-35,35,8,78,ink,2)
 for(let x of [-14,14])k.cyl(m,x,312,0,2,12,steel)
 k.cyl(m,0,281,-70,4,60,steel)
 let weights=[]
 for(let i=0;i<8;i++){let a=k.group(m,0,54+22*i,-70);k.cyl(a,0,0,0,44,21,steel);k.label(a,0,0,44,'1 kg',8);k.bind(a,'mass');weights.push(a)}
 k.cyl(m,0,153,-70,4,211,ink)
 const finishStand=trimOpticalBench(k,p,m,scope,arm,plate,green,weights)
 let views=this.views
 return (s,o)=>{
 finishStand(s);p.position.x=s.x;arm.position.y=s.h;scope.rotation.x=s.pitch*deg
 wheel.rotation.x=s.focus*5;lock.position.z=39-4*s.lock;cap.userData.flatOnDesk=!s.cap;if(s.cap){if(cap.parent!==scope)scope.add(cap);cap.position.set(0,0,-99.7);cap.rotation.x=Math.PI/2}
 else{if(cap.parent!==root)root.add(cap);cap.position.set(110,3.8,332);cap.rotation.x=Math.PI}
 plate.rotation.set(-s.tilt*deg-o.ds/(2*D),s.yaw*deg,0)
 weights.forEach((w,i)=>{w.position.x=i>s.mass?-174:0;w.position.y=54+22*i-(i>s.mass?22*(1+s.mass)+43:o.ds*b/(2*D))})
 for(let [i,z,y,len] of [[2,574,28,24],[3,625,0,49]]){
 let Y=s.h+y-(z-500)*s.pitch*deg
 views[i][1]=[z+len,Y-len*s.pitch*deg,-s.x];views[i][2]=[z,Y,-s.x]
 }
 }
}



