import optical from '../media/optics.json' with {type:'json'}
import electric from '../media/electric.json' with {type:'json'}
import modern from '../media/modern.json' with {type:'json'}
import docs from '../media/pdf.json' with {type:'json'}
import videoMap from '../media/videos.json' with {type:'json'}
export const videos=[...optical,...electric,...modern].map(v=>({...v,src:globalThis.location?.hostname==='study.zhiheng.example'?videoMap[v.file].replace('media/video/','https://films.zhiheng.example/'):videoMap[v.file],id:+videoMap[v.file].slice(-6,-4)})).sort((a,b)=>a.id-b.id)
// Keep the original pilot at file 20. Every chapter and both editions share one progress key.
for(const v of videos){
 const code=v.id===5?20:v.id+(v.id<5?20:19)
 v.reconstruction=v.src.replace(/\d+\.mp4$/,code+'.mp4')
}
export const isReconstruction=src=>videos.some(v=>src.endsWith('/'+v.reconstruction.split('/').pop()))
export {docs}
export const course=[
 [1,'杨氏模量','力学','调望远镜，读光杠杆放大的微小伸长。',[1,5,6,7,8],[], '应力 / 应变','E = 8FLD / (πd²bΔn)','F 是载荷增量，L 为丝长，d 为丝径，b 是光杠杆臂长，D 为镜尺距，Δn 为相应尺读数差。小角度下 ΔL ≈ bΔn/(2D)。','只调目镜能让叉丝清晰。尺像应靠物镜调焦，并检验有无视差。'],
 [7,'声速测量','声学','寻找谐振峰，比较驻波、相位和时差法。',[9,10,11,12,13,14],[409,410],'波长与传播时间','v = fλ = ΔL / Δt','相邻驻波极大间隔 λ/2。李萨如直线同斜率再现经 2π，位移为 λ。六点逐差取 (x₄−x₁ + x₅−x₂ + x₆−x₃) / 9 得单个间隔。','用半波长还是整波长，取决于记录的图形。先写下判据，再算声速。'],
 [9,'惠斯顿电桥','电学','自组平衡桥，定标后测热敏电阻。',[15,16,17,18,19,20,21],[423,424,425,426,427],'零示法与非平衡法','Rₓ = (R₁ / R₂) Rₛ','以左支路上 R₁ 下 R₂、右支路上 Rₓ 下 Rₛ 为例。平衡时中点等电位。相对灵敏度 S = |Δn| Rₛ / |ΔRₛ|。','换箱式桥或表头量程后，旧定标曲线不能直接沿用。'],
 [17,'电子示波器','电学','稳定显示整流波形，调出李萨如图。',[28,29,30,31,32,33,34],[416,417,418],'电压、时基与频比','U有效 = Uₚₚ / (2√2)','仅适用于正弦交流分量。峰峰值为格数乘每格电压和探头倍率。T = 周期格数 × 时间/格，f = 1/T。','X–Y 下 CH1 负责水平方向，CH2 负责竖直方向。内微调应在 CAL 位置。'],
 [23,'光栅测波长','光学','自准直，调狭缝，用双游标测衍射角。',[35,36,37],[428,429,430,431],'垂直入射','d sin φ = kλ','φ = (ΔA + ΔB)/4。ΔA、ΔB 分别为同一游标正负同级读数的短弧角差。d 为线密度的倒数。','主尺半度是 30′，两游标平均消减偏心。跨零角差要先补周。'],
 [28,'夫兰克–赫兹','近代物理','配置氩管，手动寻峰并观察自动扫描。',[41,42,43,44,45],[411,412,413,414],'第一激发电位','U₀ ≈ (Uₙ₊ₘ − Uₙ) / m','比较同类极值。激发能 ΔE = eU₀。接触电势会使整条曲线偏移，不能把第一峰横坐标直接当成激发电位。','区分示波器显示过高和主机电流溢出。平顶伴随溢出灯需先调工作参数。'],
 [32,'普朗克常量','近代物理','转换滤片，测遏止电压并作线性拟合。',[46,47,48,49,50,51,52],[415,419,420],'光电效应','eUₛ = hν − W','取遏止电压的正值大小 Uₛ。ν = c/λ，Uₛ 对 ν 的斜率为 h/e。若横轴以 10¹⁴ Hz 为单位，斜率须再除 10¹⁴。','仪器显示的反向电压常为负数。截止频率由材料逸出功决定。'],
 [36,'电子和场','近代物理','测钨丝逸出功与磁控管的临界电流。',[53,54,55,56,57,58,59,60,61],[421,422],'热发射与磁控法','e/m = 8Uₐ / (B꜀² rₐ²)','细阴极近似下 rₐ 为阳极半径，B꜀ = K I꜀。逸出功用不同灯丝温度下的零场发射电流，作 lg(I₀/T²) 对 1/T 的直线。','按本课判据，取阳极电流降至平台值四分之一处的励磁电流。'],
 [38,'万用电表设计','电学','改装量程，校准表头并标定欧姆表。',[22,23,24,25,26,27],[408],'分流与分压','R并 = Rg / (n − 1)','量程扩大 n 倍。电压表串联电阻 R串 = U / Ig − Rg。改正值 = 标准表示值 − 改装表示值。','改装前先看保留了哪个表头模块。裸表和已扩程表的等效内阻不同。']
].map(([id,name,field,sub,pages,photos,concept,formula,explain,trap])=>({id,name,field,sub,pages,photos,concept,formula,explain,trap,videos:videos.filter(v=>v.lab===id)}))
export const labs=Object.fromEntries(course.map(a=>[a.id,a]))
export const ids=course.map(a=>a.id)
export const photoLabels={
 408:'双表头与标准源表',409:'声速仪与示波器 · 接收波形',410:'接收换能器与扫描基线',411:'XD-FHZ 智能夫兰克–赫兹实验仪',412:'双踪示波器正面',413:'LB-FH 旋钮式夫兰克–赫兹实验仪',414:'示波器与主机组合',415:'DH-GD-1 光电效应仪',416:'ZL-2 整流波形仪',417:'GOS-620 双踪示波器',418:'MFG-8216A 函数发生器',419:'光电管、汞灯与导轨',420:'滤色片转轮',421:'螺线管及金属电子综合实验仪',422:'灯丝、励磁、阳极调节区',423:'温控装置与箱式电桥',424:'恒温筒及传感器',425:'QJ23 面板与倍率旋钮',426:'外接微安表',427:'直流稳压电源',428:'钠灯、分光计与望远镜',429:'分划板与绿色十字像',430:'自准直观察位置',431:'目镜内的亮缝'
}
export const sourceLink=(k,page=1)=>'media/pdf/'+k+'.pdf#page='+Number(page)+'&zoom=page-width'

