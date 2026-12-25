import {jitter} from './bench.js'

import {deg,dial,pick,good} from './optTools.js'
import {instrument} from './opticFinish.js'
import {mean} from './physics.js'
const A='光源与目镜',B='望远镜',C='载物台',D='平行光管',mod=x=>(x+21600)%21600,arc=(x,y)=>Math.min(mod(x-y),mod(y-x))
const mark=x=>Math.floor(x/60)+'°'+x%60+'′'
const fmt=x=>[Math.floor(x/60),x%60]
const reduceAngle=x=>mod(x+10800)-10800
const setup=s=>!!(s.front&&s.back&&s.zeroed)
function optical(s,n,prism){
 let angle=s.angle*60+s.fine,rot=s.table*deg,relative=rot-angle*deg/60,flip=Math.cos(relative)>0?1:-1,
 target=prism?3:2,mirror=s.item===1,beam=!!(s.light&&s.hot>=4&&s.width&&s.feed),
 focus=Math.abs(s.focus-56),eye=Math.abs(s.eye-43),
 slope=(s.a-s.b)*Math.cos(mirror?relative:rot)/2+(s.c-(s.a+s.b)/2)*Math.sin(mirror?relative:rot),
 horizon=2*(s.pitch+slope),
 // The illuminator rotates with the telescope. A plane mirror returns the
 // cross at twice its angle to that axis, with the second face 180° away.
 u=reduceAngle(2*(s.table*60-angle)),
 cross=mirror&&s.green&&Math.abs(u)<60&&Math.abs(horizon)<70,
 calibrated=cross&&Math.abs(u)<=4&&Math.abs(horizon)<=4&&focus<=8&&eye<=8,
 // Choose the grating normal facing the incident beam. Only the real
 // orders of sin(beta) = sin(incidence) + k lambda / d can propagate.
 incidence=Math.atan2(Math.sin(2*rot),Math.cos(2*rot))/2,
 step=n*.0005893,si=Math.sin(incidence),lo=Math.ceil((-1-si)/step),hi=Math.floor((1-si)/step),
 candidates=s.item===3?[-1,1]:s.item===2?Array.from({length:hi-lo+1},(_,i)=>i+lo):[0],
 rays=candidates.map(order=>{
 let phi=s.item===3?order*(60.12+.18*jitter(s,230))+2*s.table:!order?0:(Math.asin(si+order*step)-incidence)/deg
 return {order,dx:phi*60-angle}
 }).filter(r=>Number.isFinite(r.dx)).sort((a,b)=>Math.abs(a.dx)-Math.abs(b.dx))
 let {order,dx}=rays[0]||{order:0,dx:1e5},dy=s.pipe-s.pitch+(s.item?slope:0),
 spot=!mirror&&beam&&Math.abs(dx)<64&&Math.abs(dy)<62&&(s.item!==3||Math.abs(s.offset-8)<7),
 sharp=eye<=8&&focus<=8&&Math.abs(s.tube-60)<=8&&s.width>=.08&&s.width<=.22&&!s.roll,
 centered=spot&&sharp&&Math.abs(dx)<=2.5&&Math.abs(dy)<=6,
 zero=centered&&!s.item,origin=21531+Math.round(120*jitter(s,231)),
 ea=Math.round((2.4+1.2*jitter(s,232))*Math.cos(angle*deg/60+1.3*jitter(s,233))),
 va=mod(origin+angle+ea),vb=mod(origin+angle+10800-ea),
 proper=s.item===target&&Math.abs(s.table)<.11&&!!s.lock,
 issues=[]
 if(!s.light||s.hot<4)issues.push('钠灯开启后等 4 秒预热。')
 if(eye>8)issues.push('先调目镜看清分划板。')
 if(focus>8)issues.push('物镜对焦，让反射亮十字边缘清晰。')
 if(mirror&&!s.green)issues.push('打开自准直绿光。下方亮窗固定不动，找上方反射十字。')
 if(mirror&&s.green&&!cross)issues.push(Math.abs(u)>=60?'镜面没有正对望远镜。把镜臂回零，转台至 0° 或 180° 附近。':'十字偏出上下视场。调整俯仰，先让镜筒和台面接近水平。')
 if(cross&&!calibrated)issues.push('亮十字对上方小十字。俯仰消一半，近侧螺钉 '+(flip>0?'A':'B')+' 再消一半。')
 if(!mirror){
  if(!s.feed)issues.push('钠灯偏离狭缝。先让灯正对平行光管。')
  if(s.roll)issues.push('缝像横放，转动狭缝使其竖直。')
  if(!s.width)issues.push('狭缝完全闭合，无光通过。')
  else if(s.width<.08||s.width>.22)issues.push(s.width<.08?'缝太窄，像太暗。适当放宽到约 0.15 mm。':'缝太宽，难以辨认中心。收窄到约 0.15 mm。')
  if(Math.abs(s.tube-60)>8)issues.push('保持望远镜物镜焦距，调平行光管使缝像边缘清楚。')
  if(s.item===3&&Math.abs(s.offset-8)>=7)issues.push('反射光错过镜筒，三棱镜向观察者偏放约 8 mm。')
  else if(beam&&!spot)issues.push(Math.abs(dy)>=62?'缝像已偏出上下视场，检查平行光管俯仰。':'缓慢转镜臂搜寻亮缝，接近时改用微动。')
 }
 if(spot&&!centered)issues.push('将细缝像中点对准中央大十字，水平偏差在 2.5′ 内、竖直在 6′ 内即可。')
 if(s.item>1&&!proper)issues.push('选指定元件，按正向标线摆放，转台归零后锁紧。')
 if(s.item===2&&centered&&!order)issues.push('这是零级。继续转动望远镜。')
 if(s.item>1&&!setup(s))issues.push('可以继续找像并试读。正式测量前需复核双面反射和空台直射零位。')
 return {angle,flip,horizon,u,cross,calibrated,eye,focus,spot,sharp,dx,dy,order,centered,zero,va,vb,issues,
 readings:[['钠灯',!s.light?'熄灭':s.hot>=4?'稳定':'预热中'],['视场',cross?'反射十字':spot?s.item===2?((order>0?'+':'')+order+' 级狭缝像'):'狭缝像':'未见目标'],['游标分度','1′']],
 values:[order,...fmt(va),...fmt(vb)],valid:!!(proper&&centered&&order)}
}
function take(rows,orders){
 let r=good(rows)
 return orders.map(k=>r.filter(q=>q.v[0]===k).at(-1)).filter(Boolean)
}
function consistency(r){
 if(r.some(q=>!setup(q.s)))return '试读时还未完成双面自准直或空台对缝。复核后重测对应的像。'
 if(r.some(q=>q.s.table!==r[0].s.table))return '测量中转台角度改变。固定台面，只转望远镜，在同一台位重读各像。'
 return ''
}
export default function make(variant=0,task=0){
 const quick=task===3,prism=task===2,n=task===1?300:100,orders=(prism||quick)?[-1,1]:[-1,1,-2,2]
 return {trackingView:variant?null:2,variants:['学生目镜','教学 CCD'],tasks:['光栅 · 100 线/mm','光栅 · 300 线/mm','三棱镜反射测角','考题快练 · 一级衍射角'],
 goal:'完成双面镜自准直与零级对缝。'+(quick?'正入射 100 线/mm 光栅，记录 A、B 两游标在 ±1 级的四个读数，计算一级衍射角 φ。':prism?'两抛光面朝光源，分别测左右反射像的两游标，求顶角。':'装 '+n+' 线/mm 光栅，记录 ±1、±2 级两游标读数，求钠黄光平均波长。'),
 theory:'反射十字对上方小十字，两面反复各半调节。零级直射缝像对中央十字。主尺每格 30′，取游标零线前完整半度数，加重合刻线序号（1′/格）。双游标相差约 180° 以抵消偏心。分别算两侧短弧差 ΔA、ΔB，θ=(ΔA+ΔB)/4。'+(prism?'反射线夹角等于顶角的两倍，故 θ 即顶角。':'正入射时 d=10⁶/'+n+' nm，λₖ=d sinθ/|k|。各级结果求平均。'),
 limitations:'目镜和 CCD 是同一分光计的两种观察方式。100 线参照片中角度推定，300 线来自报告。按单黄线、理想平行光及模拟偏心计算。高阶亮度为示意，未模拟闪耀与缺级。钠灯预热压缩为 4 秒，棱镜顶角与装夹位置为练习设定。角度读窗展开为直线。',
 ports:{},controls:{
 light:pick(A,'钠灯'),green:pick(A,'自准直绿光'),eye:dial(A,'目镜调焦',0,100,1,20),
 pitch:dial(B,'俯仰',-45,45,1,13,'′'),focus:dial(B,'物镜调焦',0,100,1,22),angle:dial(B,'镜臂粗转',-85,85,.25,0,'°',.0625),fine:dial(B,'微动',-60,60,1,0,'′'),
 item:pick(C,'台上元件',['空台','双面镜','光栅','三棱镜'],1),lock:pick(C,'制动',['松开','锁紧']),table:dial(C,'转台',-180,180,.1,0,'°',.4),
 a:dial(C,'螺钉 A',-40,40,1,8,'′'),b:dial(C,'螺钉 B',-40,40,1,-8,'′'),c:dial(C,'螺钉 C',-40,40,1,0,'′'),
 offset:dial(C,'棱镜前移',-20,20,1,0,'mm'),feed:pick(D,'灯位',['偏开','正对狭缝']),
 pipe:dial(D,'俯仰',-60,60,1,-14,'′'),roll:pick(D,'缝向',['竖直','水平'],1),width:dial(D,'狭缝宽',0,.8,.01,.48,'mm'),tube:dial(D,'调焦',0,100,1,22)},
 onBench(s){
  s.pitch=13+Math.round(6*jitter(s,234))
  s.a=8+Math.round(5*jitter(s,235))
  s.b=-8+Math.round(5*jitter(s,236))
  s.pipe=-14+Math.round(8*jitter(s,237))
  s.focus=22+Math.round(9*jitter(s,238))
  s.eye=20+Math.round(9*jitter(s,239))
 },
 initial:{hot:0,front:false,back:false,zeroed:false},
 feedback:(key,s)=>key==='table'&&s.lock?'载物台已制动。找谱线请转镜臂，调整台面前先松制动。':'',
 tick(s,dt){if(s.light&&s.hot<4){s.hot+=dt;if(s.hot>=4&&optical(s,n,prism).zero)s.zeroed=true;return true}},
 change(s,key,old){
 if(!s.light)s.hot=0
 if(key==='table'&&s.lock)s.table=old
 if(['pitch','a','b','eye','focus'].includes(key)){
 if(Math.abs(2*s.pitch+s.a-s.b)>4||Math.abs(s.eye-43)>8||Math.abs(s.focus-56)>8)s.front=false
 if(Math.abs(2*s.pitch-s.a+s.b)>4||Math.abs(s.eye-43)>8||Math.abs(s.focus-56)>8)s.back=false
 }
 let o=optical(s,n,prism)
 if(o.calibrated)s[o.flip>0?'front':'back']=true
 if(o.zero)s.zeroed=true
 else if(['pitch','pipe','width','roll','tube','feed','focus','eye'].includes(key)&&!optical({...s,item:0,angle:0,fine:0},n,prism).zero)s.zeroed=false
 },
 evaluate:s=>optical(s,n,prism),
 columns:[prism?'面 ±1':'级次 k','A °','A ′','B °','B ′'],tolerance:[0,0,0,0,0],
 check(s,o,rows){
 let r=take(rows,orders),why=consistency(r)
 return [['自准直','开启两光源，双面镜，粗转和微动回零。目镜调分划，物镜调十字。',o.eye<=8&&o.focus<=8&&s.light===1&&!!(o.cross||s.front||s.back),'eye'],
 ['正面反射','转台 0°。反射十字偏高时减俯仰，余量调 A。',s.front,'a'],
 ['翻面复核','松制动，转台转 180°。用俯仰与 B 各消一半，反复到两面贴合。',s.back,'b'],
 ['直射狭缝','取镜空台，灯正对缝。竖直细缝，调平行光管焦距和俯仰，使黄线中心对准中央大十字。',s.zeroed,'item'],
 ['锁台寻像','台归零，锁紧。'+(prism?'棱镜前移约 8 mm，找 ±60° 附近反射。':'正入射，微动先回零。左右一、二、三级约在 ±'+(n===100?'3.38°、±6.77°、±10.18°':'10.18°、±20.71°、±32.03°')+'。'+(quick?'本题只记一级。':'只需记录一、二级。')),s.item===(prism?3:2)&&!!s.lock&&Math.abs(s.table)<.11,'angle'],
 ['双游标读角',why||'每个像同时读 A 和 B。已记录 '+r.length+'/'+orders.length+'，负转角记负号。',!why&&r.length===orders.length,'fine']]
 },
 analyze(rows){
 let r=take(rows,orders),why=consistency(r),text='各像对准中央后记录双游标，分与度分列。',result=null
 if(r.length===orders.length){
 let values=[];text=''
 for(let i=0;i<r.length;i+=2){
 let a=r[i].v,b=r[i+1].v
 let [x,y]=[1,3].map(k=>arc(a[k]*60+a[k+1],b[k]*60+b[k+1])),theta=(x+y)/240
 let value=(prism||quick)?theta:1e6/n*Math.sin(theta*deg)/b[0];values.push(value)
 text+='ΔA='+mark(x)+'，ΔB='+mark(y)+'，θ='+theta.toFixed(4)+'°。'+(prism||quick?'':'λ'+b[0]+'='+value.toFixed(2)+' nm。')
 }
 result=mean(values);if(quick)text+='φ='+result.toFixed(4)+'°。';else if(!prism)text+='平均 '+result.toFixed(2)+' nm。'
 }
 if(why){text=why+(text&&result!==null?' 以下只作试算。'+text:'');result=null}
 return {text,result,label:quick?'一级衍射角 φ / °':prism?'顶角 / °':'平均波长 / nm',tol:(prism||quick)?.02:1}
 },
 views:[['全景',[554,532,916],[-32,176,0]],['载物台',[173,362,230],[0,201,0]],['目镜',variant?[-347,210,409]:[0,217,404],variant?[-347,210,0]:[0,217,320]],['游标 A',[111,179,0],[119,111,0]],['游标 B',[-111,179,0],[-119,111,0]],['光源',[365,352,-227],[0,207,-285]]],
 build(k){return instrument(k,variant,this.views,n)}
 }
}

