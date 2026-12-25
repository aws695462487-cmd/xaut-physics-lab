import {icon,btn,act,pad,esc,go,clock} from './core.js'
import {rawBank} from './bank.js'
const chapters=[1,7,23,9,17,38,28,32,36,0].map(id=>[id,id?'试卷节选':'绪论',rawBank.filter(q=>q.lab===id).slice(0,3).map(q=>[q.topic,q.q,(q.display||q.a)+(q.unit||''),q.source.split('.')])])
import {where,pdfLink} from './sprint.js'
import {mediaAction} from './library.js'
import {diagram} from './diagrams.js'
import {titles} from './bank.js'

const names=['力、声与光的测量','电路连接与仪器读数','近代物理的测量判据','数据处理与交卷检查']
const cues=['粗调、找像、精调，再读数。先说出相邻两次现象之间的物理变化。','先认端口和量程，再描述怎样检验接线。读数时分清格数、倍率和单位。','先说清哪一个量固定、哪一个量扫描，再解释怎样从图上取值。','把原始读数、代入过程和最后结果分开写。保留中间精度，末步统一修约。']
function topic([id,title,items]){
 return '<section class="bookTopic"><header><b>'+(id?pad(id):'∑')+'</b><h3>'+titles[id]+'</h3><small>'+title+'</small>'+(id?'<img src="media/art/'+id+'.jpg" alt="">':'')+'</header>'+
 items.map(([tag,q,a,ref])=>{
  const [label,action]=where(ref)
  const note=typeof ref[0]==='number'?'片 '+pad(ref[0])+' · '+clock(ref[1]):label
  return '<div class="bookQA"><button data-act="'+action+'" title="查看对应资料"><b>'+tag+'</b><small>'+note+'</small></button><div><strong>'+esc(q)+'</strong><p>'+esc(a)+'</p></div></div>'
 }).join('')+'</section>'
}
const examples=[['原卷 P14','35.27−21.2','14.07 修约到十分位为 14.1。'],['原卷 P5','平均值 0.025 kg，标准误差 0.04 g','统一单位，末位对齐，写作 (25.00 ± 0.04) g。']]
const check=['电路图标清表头极性、量程与公共端。','逐差前说明间隔是整波长还是半波长。','表头写量、单位与倍率，数据小数位一致。','图线标出判据，写清斜率与待测量的关系。','结果检查单位、数量级、正负号与有效位。','按课堂要求恢复旋钮，断电后再拆线。']
function extra(){
 return '<section class="bookExamples"><h3>计算自检 <small>两组练习数据</small></h3>'+examples.map(([name,q,a])=>'<div class="bookQA"><b>'+name+'</b><div><strong>'+q+'</strong><p>'+a+'</p></div></div>').join('')+'</section>'+
 '<section class="bookPlots"><figure>'+diagram('photo',true)+'<figcaption>光电效应　/　h = e × 0.41 V / (10¹⁴ Hz)。</figcaption></figure><figure>'+diagram('mag',true)+'<figcaption>磁控特性　/　平台电流的四分之一处读 Ic。</figcaption></figure></section>'+
 '<section class="bookCheck"><h3>交卷前的最后一分钟</h3><div>'+check.map(c=>'<p><i></i>'+c+'</p>').join('')+'</div></section>'
}
function page(i){
 return '<article class="handPage"><div class="bookBanner"><div><img src="static/mark.svg" alt="">知衡　/　大学物理实验 Ⅰ</div><span>考前速查　　'+pad(i+1)+'　/　04</span></div><div class="bookIntro"><h2>'+names[i]+'</h2><p>'+cues[i]+'</p></div><div class="bookSections">'+chapters.slice(i*3,i*3+3).map(topic).join('')+(i===3?extra():'')+'</div><footer><span>按课堂录像及配套资料整理　·　原卷页码对应资料 05</span><b>自主练习用　/　以课堂要求为准</b></footer></article>'
}
export function handbook(el){
 el.innerHTML='<div class="heading"><div><div class="over">考前冲刺　/　A4 · 4 页</div><h1>考前速查手册</h1><p>点击每问左侧的主题，返回对应的资料原页。</p></div><div class="row wrap">'+btn('返回抽背','sprint','plain','ArrowLeft')+pdfLink+btn('打印','print','primary','Printer')+'</div></div><div class="handbook">'+names.map((_,i)=>page(i)).join('')+'</div>'
 return act(el,a=>{if(a==='sprint')go(a);else if(a==='print')window.print();else mediaAction(a)})
}

