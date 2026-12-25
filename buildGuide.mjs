import fs from 'node:fs'
import makers from './src/makers.js'
import {course,videos} from './src/course.js'
const css=fs.readFileSync('src/guide.css','utf8')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const nav=[['start','第一次使用'],['pen','笔试与订正'],['lab','上手实验台'],['measure','记录与处理'],['exam','考试与复盘'],['directory','九个实验索引'],['save','存档与排障']]
const two=n=>String(n).padStart(2,'0')
const section=i=>'<section id="'+nav[i][0]+'"><h2><span>'+two(i+1)+'</span>'+nav[i][1]+'</h2>'
const to=(href,name,cls='')=>'<a href="开始复习.html#'+href+'" class="'+cls+'">'+name+'</a>'
const tips={
 1:'先不挂追加砝码。取下物镜盖，透过准星找到反射镜，再分别调清叉丝和尺像。轻移眼位，检查视差。',
 7:'五个不同位置分别找峰，再固定均频。转过目标时退回一段，按原方向逼近。记录前区分同斜率与异斜率。',
 9:'自组桥先检查两个中点。指针回零后微调比较臂，确认它会偏转。用箱式桥时，先认清倍率、外接表的插孔与量程。',
 17:'先把无信号光点移到屏幕中心。整流和李萨如的扫描方式不同，换到 X–Y 前检查 CH1、CH2 及两路微调。',
 23:'用双面镜交替检查反射十字，偏差各调一半。测谱线要记两只游标，跨 0° 时先做短弧换算。',
 28:'观察试扫的峰顶。区分主机溢出和示波器出屏，手动加速时在极值附近加密取点。用同类相邻极值的间距求激发电位。',
 32:'先挡光调零。换滤片后保持光阑与距离，跨过零电流并在交点附近加密。把遏止电压大小对光频率作图。',
 36:'记录前等待热稳定。做磁控法时，用本课采用的平台电流四分之一作为临界判据，在急降区多取点。',
 38:'区别裸表和已经扩流的表头。先校准满偏，再回到各个刻度取改正值。欧姆挡短接调零后，换已知负载前拆掉短路线。'
}
const directory=course.map(a=>{
 const {id,name}=a,m=makers[id],model=m()
 return `<article id="exp${id}">
 <div class="exHead"><img src="media/art/${id}.jpg" alt="${name}的三维实验台"><div>
 <h3><span>${two(id)}</span>${name}</h3><p>${tips[id]}</p>
 ${to('quiz/'+id,'配套笔试','tag')} ${to('library/'+id,'录像与资料','tag')} ${to('progress/'+id,'任务进度','tag')}</div></div>
 <div class="exBody">${model.variants.map((variant,v)=>{
  const p=m(v);return `<h4>${esc(variant)}</h4>${p.tasks.map((task,t)=>{
   const key=[id,v,t].join('/')
   return '<div class="job"><span>'+esc(task)+'</span>'+to('demo/'+key,'看示范')+to('lab/'+key+'/0','进入练习')+'</div>'
  }).join('')}<details><summary>设备依据与模拟范围</summary><p>${esc(p.limitations)}</p></details>`
 }).join('')}</div></article>`
}).join('')
const dest=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>知衡使用指南 · 大学物理实验</title>
<link rel="icon" href="static/mark.svg"><style>${css}</style>
</head>
<body id="top"><div class="layout"><aside>
 <a class="brand" href="开始复习.html"><img alt="" src="static/mark.svg" width="42"><span>知衡<small>大学物理实验　/　使用指南</small></span></a>
 <nav aria-label="使用指南目录">${nav.map(([id,n],i)=>'<a href="#'+id+'"><i>'+two(i+1)+'</i>'+n+'</a>').join('')}</nav>
 <div class="foot">${to('home','打开复习系统　↗','btn prime')}<a class="btn" href="考前速查.pdf">考前速查 PDF</a></div>
</aside><main>
<header><img src="media/art/hero.jpg" alt=""><div class="shade"></div><div class="inner"><div class="eyebrow">大学物理实验 Ⅰ　/　离线学习指南</div>
<h1>从认仪器到独立测量</h1>
<p>先在实拍里找到一个旋钮，再到三维实验台上拧动它。观察现象，记录读数，最后核对自己的结论。</p>
${to('identify','从实拍认机开始　→','btn')}</div></header>
${section(0)}
<div class="grid">
 <div class="step"><h3>先熟悉台面</h3><p>在实拍上点选接线柱、旋钮和读数窗。答错后查看标注，放大照片辨认旁边的档位。</p>${to('identify/atlas/417','查看示波器实拍图谱')}</div>
 <div class="step"><h3>跟着示范做一遍</h3><p>按步骤看仪器变化，随时切回原视频。在容易卡住的一步接手操作，允许出错和重试。</p>${to('demo/17/0/0','看半波整流和 1∶2 图形示范')}</div>
 <div class="step"><h3>换一台独立测量</h3><p>在实验列表点「实操」，选设备和任务，切到独立操作。可用随机台号，也可指定四位数，下次复现同一组条件。</p>${to('labs','选择实验台')}</div>
 <div class="step"><h3>做一次限时训练</h3><p>做完回忆短卷，点「继续联考」或从卷末进入配套实操。「单练实操」独立计分。交卷后先复查出错的操作，再重做同一台仪器，比较两次结果。</p>${to('exams','选择模拟考试')}</div>
</div>
<p class="note">完整解压后双击「知衡.exe」，或用桌面上的「知衡 · 大学物理实验」。按 F1 查看指南，F11 切换全屏，Alt + 左右方向键返回或前进。请完整保留应用目录。</p>
</section>
${section(1)}
<p>选择单项实验或混合练习。100 条来自试卷照片、考试回忆及绪论练习。综合笔试只用试卷照片，解析供参考。</p>
<dl>
<dt>答题快捷键</dt><dd><kbd>A</kbd> 至 <kbd>D</kbd> 或 <kbd>1</kbd> 至 <kbd>4</kbd> 选答案，<kbd>←</kbd> <kbd>→</kbd> 切题，<kbd>S</kbd> 收藏，<kbd>Enter</kbd> 提交或前进。编辑文本时以输入框为准。</dd>
<dt>数值题</dt><dd>按题面或输入框旁的单位填写数值。科学计数法可写作 6.63e-34。若题目要求保留小数位或有效数字，末尾的零也要写出。</dd>
<dt>课堂快练</dt><dd>九个实验各有三个片段。先用「速看 9」重温一轮，再按实验或错题回看。片段可单段循环、调速，左右键快退或快进 3 秒。答完点「自己做」可练对应实操。</dd>
<dt>简答与作图</dt><dd>先独立作答，交卷后逐条对照要点自行勾选。作图可使用坐标轴、直线、箭头等工具。在订正本里重写或重画，初答与订正分别保存。</dd>
<dt>错题与复盘</dt><dd>查看笔记、收藏、待复习内容与错题。把计算错误分成读数、单位、公式和修约几类。发现自己反复读错刻度时，切到对应读数专项。</dd>
</dl>
<div class="line">${to('quiz','笔试训练','btn prime')}${to('reading','读数专项','btn')}${to('corrections','主观题订正','btn')}${to('sprint','考前冲刺','btn')}${to('clips','课堂快练','btn')}</div>
</section>
${section(2)}
<p>使用鼠标操作更方便。左上角可切换仪器特写，右上角可收起侧栏全屏观察。台面与侧栏操控的是同一组仪器。</p>
<dl>
<dt>看清面板</dt><dd>拖动空白处旋转，滚轮缩放，右键拖动平移。双击机壳拉近。点屏幕或下方观察窗可放大波形、数字和指针。</dd>
<dt>调节旋钮</dt><dd>点旋钮打开精调，直接拖动调节，按住 <kbd>Shift</kbd> 减速。点开关切挡。长按侧栏加减键可连续调整。无法调节时检查机械锁或当前量程。</dd>
<dt>接线与查线</dt><dd>依次点两个端子，或从一个拖到另一个。悬停在线上或点接线列表中的线名，沿高亮找到两端。线挡住读数时可拖开线身，点接线列表里的回转箭头恢复走线。轻点线身拔下，拖插头改接，松在空白处放回原位。按 <kbd>Shift</kbd> 拖动可在同一端子另接一根线。</dd>
<dt>撤销与取消</dt><dd><kbd>Ctrl</kbd> + <kbd>Z</kbd> 撤销最近的调节或接线，<kbd>Esc</kbd> 取消正在选择的端子或关闭浮窗。「重置」会清空当前未交卷记录，考试时间继续。</dd>
<dt>视频跟练</dt><dd>在实验台顶部点「视频跟练」，或在教学录像中点「边看边练」。宽屏可在「分栏」和「浮窗」之间切换。拖动小窗顶栏移动，拖右下角缩放，可按章节跳转。全套 19 段均支持「课堂原片」与「三维复现」同进度切换，保留倍速和暂停状态。跟练默认打开复现版。上方为实验台，黄色标记指向当前操作，底部字幕按教师录音转写。声速测量可对照波形和标尺，分光计可对照目镜或两只游标。仪器示数由模型计算，升温等过程有加速演示。字幕可能有识别误差，核对原话、示数和设备差异请切回原片。</dd>
<dt>边看边做</dt><dd>练习时可打开「边看边做」，在侧栏放大设备实拍或观看对应录像。独立操作不列出步骤。模拟考试时关闭示范与资料。</dd>
<dt>换设备与换台</dt><dd>顶部选择不同型号、布置、任务和模式，草稿分别保存。独立操作点「换台」可改变本次条件，确认后从头开始。台号 1000～9999 在同一设备和任务下可复现，标准台与示范一致。模考开始后台号锁定。</dd>
</dl>
<p class="note">先观察仪器反应，再决定排查顺序。屏幕没有波形时，先检查亮度和位移，再看信号、耦合、触发与量程。模拟中过载不会造成永久损伤，真实仪器请按授课教师的规程操作。</p>
<div class="line">${to('faults','练习排查 19 个故障','btn prime')}${to('library','查找原始资料','btn')}</div></section>
${section(3)}
<dl>
<dt>观察</dt><dd>左下角的眼睛图标可隐藏辅助读数。电桥和万用表的指针会回摆，过早记录会保留瞬时示值，等稳定后再读数。「存档与设置」可以切换表针惯性。示波器放大窗内点尺子，用拖动或方向键细调游标。考试时需自行读格。杨氏模量可在目镜内上下拖动眼位，检查叉丝与尺像有无相对移动。</dd>
<dt>取样</dt><dd>按 <kbd>R</kbd> 或点「记录读数」。引导允许代抄，独立时可自行选择，考试需要手填。手动填写时可回看取样画面，在各列输入数值，用 <kbd>Enter</kbd> 逐项前进，最后一格回车写入。</dd>
<dt>计算</dt><dd>先核对列名、量纲和取点顺序。到「处理」打开工作纸与科学计算器，可选择纳入的数据行、变换坐标、逐差或线性拟合。按指定单位把最终数值填入结论框，计算步骤写在笔记里。</dd>
<dt>导出</dt><dd>提交后可下载原始 CSV 和独立 HTML 实验报告。打开报告后可用浏览器打印成 PDF。复盘里点行号可以从当时的操作状态继续练习。</dd>
</dl>
</section>
${section(4)}
<div class="grid">
 <div class="step"><h3>笔试　/　100 分</h3><p>综合卷 20 题，每题 5 分，默认 40 分钟。另有 11 份回忆短卷，每份 5 题、12 分钟。简答与作图在交卷后对照要点自评。</p></div>
 <div class="step"><h3>实操　/　100 分</h3><p>默认 25 分钟。操作检查 60、记录质量 20、数值结论 20。操作未全部达标或数据不足以计算时，后两项各最多得 10 分。</p></div>
</div>
<p style="margin-top:16px">进实验室前可以用 <a href="实拍认机自测卡.pdf">实拍认机自测卡</a> 对照 24 张照片辨认部件。需要手写时，先打印 <a href="纸笔短卷.pdf">11 份空白卷</a>。在「模拟考试」点「纸笔模拟卷」，选择相同编号后开始计时。按本模式的选项顺序录入，简答与作图可勾选纸面作答。交卷后对照 <a href="短卷解析.pdf">参考解析与图例</a> 核分。</p>
<p>综合笔试和实操考试时长可在「存档与设置」里更改。联考分别呈现两场成绩。离开考场、关闭页面或打开对话框都不会重置倒计时。分值、取点容差和时长均为训练设置，校内考核以老师通知为准。</p>
<p>交卷后查看未达标项目、记录质量和计算结果。点「操作回放」检查最近 300 条操作，可从关键一步恢复练习。示范接手和回放恢复的记录不计入最高分。要验证能否独立完成，可在复盘里点「同题重考」。</p>
<div class="line">${to('exams','模拟考试','btn prime')}${to('review','错题与复盘','btn')}${to('handbook','四页考前速查','btn')}</div>
</section>
${section(5)}
<p>范围来自 ${videos.length} 段教学录像。17 种设备或布置共 56 组任务，部分对应同型号的不同摆放或观察方式。每组可直达标准示范与引导练习，若有同任务的引导草稿将继续上次进度。</p>
<div class="jump">${course.map(a=>'<a href="#exp'+a.id+'">'+two(a.id)+'　'+a.name+'</a>').join('')}</div>
${directory}</section>
${section(6)}
<dl>
<dt>桌面版存档</dt><dd>进度保存在当前 Windows 账户。按 Ctrl + S 可导出 JSON 备份。换电脑前先导出，再在新电脑的「存档与设置」点「恢复存档」。读取自动备份前也会要求确认。</dd><dt>旧版迁移</dt><dd>若原来用浏览器练习，请用原浏览器从原来的位置打开旧版入口，在「存档与设置」中导出存档。再在桌面应用中恢复该 JSON。确认恢复后会替换当前进度。</dd>
<dt>保存范围</dt><dd>保留最近 80 次实操和 36 份模拟卷，任务最高练习分和最高模考分长期保留。请为重要报告单独下载副本。避免同时在多个标签页练习。隐私窗口可能不会保留存档。</dd>
<dt>三维画面不可用</dt><dd>请检查 Windows 显示驱动与图形加速支持，重新打开应用。若三维渲染不可用，仍可用侧栏操作和观察窗练读数。笔试、实拍与录像不依赖三维渲染。</dd>
<dt>媒体打不开</dt><dd>确认已经解压整个文件夹，保持文件名和目录结构。录像采用本地 MP4，照片和 PDF 均可离线打开。若 PDF 没有直接跳至指定页，可按资料中标出的页码翻阅。</dd>
<dt>资料与边界</dt><dd>实拍来自其中 8 个实验，杨氏模量的设备主要参考录像。LB-FH 以照片为主，部分控制按另一套同类设备推定。所有换台变化、未给出的标定参数和简化模型均用于复习。各实验的「操作说明」与本页设备索引都写有具体说明。</dd>
</dl>
<div class="line">${to('home','回到复习系统','btn prime')}<a href="第三方许可.txt">第三方许可</a></div>
</section>
<footer><span>知衡　·　大学物理实验 Ⅰ　 / 　本机离线版</span><a href="#top">返回顶部 ↑</a></footer>
</main></div></body></html>`
fs.writeFileSync('使用指南.html',dest,'utf8')
console.log('已生成使用指南',dest.length,'字符')
