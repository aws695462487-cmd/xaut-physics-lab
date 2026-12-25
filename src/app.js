import {$,$$,btn,icon,ib,esc,tag,pad,pct,options,clock,fmt,num,save,db,modal,act,ask,toast,download,go,meter,date,shuffled,backup,restore,restoreText,desktop} from './core.js'
import {course,labs,ids,photoLabels,docs,videos} from './course.js'
import {formula,library,references,mediaAction,play} from './library.js'
import {openPractice,settleExpiredPaper,quiz,startExam,paperScore,resumeStudy,unfinishedStudy} from './quiz.js'
import {pairedSummary,banner,roundHistory} from './round.js'
import {verifySave} from './verifySave.js'
import {repairHub} from './repair.js'
import {cases} from './faults.js'
import {demo} from './demo.js'
import {progress,allTasks as jobs} from './taskList.js'
import {corrections} from './corrections.js'
import {clips} from './clips.js'
import {sprint} from './sprint.js'
import {handbook} from './handbook.js'
import {identify} from './identify.js'
import {reading} from './reading.js'
import {lab,modes} from './lab.js'
import {replay} from './replay.js'
import {showLabReport} from './labReview.js'
import {types,rawBank,index,byLab,stats,starred,dueList,wrongList,weakList,bundles,titles} from './bank.js'
import makers from './makers.js'
import {benchName,chooseBench,enterLab,nextBench} from './benchPicker.js'

const main=$('#main'),rail=$('#rail')
const pages=__COURSE_PACK__?[['home','复习总览','House'],['quiz','笔试训练','BookOpen'],['labs','三维实验室','FlaskConical'],['reading','读数专项','Crosshair'],['sprint','考前冲刺','NotebookTabs'],['exams','模拟考试','ClipboardCheck'],['review','错题与复盘','BookMarked'],['library','录像与资料','Library']]:[
 ['home','三维实验室','FlaskConical'],['progress','任务清单','ListChecks'],['reading','读数专项','Crosshair'],
 ['faults','故障排查','Plug'],['review','实操复盘','History'],['library','公式手册','BookOpen']
]
const groupOf=page=>!__COURSE_PACK__?({lab:"home",demo:"home",labs:"home",repair:"faults",replay:"review",report:"review"}[page]||page):({clips:'library',identify:'labs',progress:'labs',corrections:'review',replay:'review',handbook:'sprint',report:'review',round:'exams',lab:'labs',demo:'labs',faults:'labs',repair:'labs'}[page]||page)
const totalVersions=course.reduce((n,a)=>n+makers[a.id]().variants.length,0)
const earned=id=>Math.max(-1,...db.attempts.filter(r=>r.id===id&&!r.assisted).map(r=>r.score),...Object.entries(db.labBest||{}).filter(([k])=>k.startsWith(id+'/')).map(([,v])=>v))
const logo='<svg class="brandIcon" viewBox="0 0 44 44" fill="none" aria-hidden="true"><rect width="44" height="44" rx="13" fill="#126d5f"/><path d="M6 25C12 25 11 15 15 15S18 32 22 32 24 12 29 12 32 22 38 22" stroke="#d3ffe6" stroke-width="2.5" stroke-linecap="round"/><circle cx="29" cy="12" r="3.1" fill="#f6c476"/><circle cx="15" cy="15" r="2.3" fill="#f7fffa"/></svg>'
function navigation(page){
 rail.innerHTML='<a href="#home" class="brand">'+logo+'<div><strong>知衡</strong><small>大学物理实验</small></div></a><nav>'+pages.map(([route,name,i])=>'<a href="#'+route+'" class="'+(groupOf(page)===route?'active':'')+'">'+icon(i,20)+'<span>'+name+'</span>'+(route==='review'&&wrongList().length?'<em>'+wrongList().length+'</em>':'')+'</a>').join('')+'</nav><div class="railEnd">'+
 (!__COURSE_PACK__?'<p class="local">西安理工大学<br>大学物理实验（一）<br>非官方 · 开源版</p>' : '<div class="shortProgress"><div class="row between"><b>笔试掌握</b><small>'+pct(stats(rawBank).ok,rawBank.length)+'%</small></div>'+meter(stats(rawBank).ok,rawBank.length)+'<small>'+stats(rawBank).ok+' / '+rawBank.length+' 题</small></div>')+
 btn('存档与设置','settings','plain','Settings2')+'<small class="local">'+icon('HardDrive',15)+(desktop?'桌面版':'本机离线版')+' <a class="guideLink" href="使用指南.html">使用指南</a></small></div>'
}
function settings(){
 const storage=desktop?'<p>进度自动保存到当前 Windows 账户。关闭时另存一份本机备份。保留最近 80 次实操和 36 份模拟卷，以及每项任务的最高分。换电脑前请导出存档。</p><details class="migration"><summary>从旧版迁移进度</summary><p>在原先使用的浏览器和原目录打开「开始复习.html」，进入「存档与设置」导出 JSON。回到知衡，点「恢复存档」并选择该文件。确认后会替换当前进度。</p></details>':'<p>进度保存在当前浏览器。保留最近 80 次实操和 36 份模拟卷，长期保留每个任务的最高练习分与模考分。换浏览器、移动文件夹或清除浏览数据前，请导出备份。导入会替换本机进度。</p>'
 const keys=desktop?'<hr><h3>桌面快捷键</h3><small>F1 使用指南　·　F11 全屏　·　Alt + ← / → 前后切换<br>Ctrl + S 导出存档　·　Ctrl + P 打印　·　Ctrl + 加减号缩放　·　Ctrl + 0 还原</small>':''
 const d=modal('存档与设置','<div class="stack"><div class="row between"><span>按键提示音</span><input type="checkbox" aria-label="按键提示音" id="sound" '+(db.config.audio?'checked':'')+'></div><div class="row between"><span>模拟表针惯性与回摆</span><input id="inertia" type="checkbox" aria-label="模拟表针惯性与回摆" '+(db.config.inertia!==false?'checked':'')+'></div><div class="row between"><span>综合笔试时长</span><select id="paperTime">'+[20,30,40,60,90].map(n=>'<option value="'+n+'" '+(n===(db.config.paperTime||40)?'selected':'')+'>'+n+' 分钟</option>').join('')+'</select></div><div class="row between"><span>实操考试时长</span><select id="labTime">'+[10,15,20,25,30,45,60].map(n=>'<option value="'+n+'" '+(n===(db.config.labTime||25)?'selected':'')+'>'+n+' 分钟</option>').join('')+'</select></div><div class="row between"><span>实操考试默认隐藏辅助读数</span><input id="hideExamReadings" type="checkbox" aria-label="实操考试默认隐藏辅助读数" '+(db.config.hideExamReadings?'checked':'')+'></div><div class="row between"><span>独立操作与实操考试随机换台</span><input id="mixBench" type="checkbox" aria-label="独立操作与实操考试随机换台" '+(db.config.mixBench?'checked':'')+'></div><small>换台会改变初始调节和部分测量参数。已开始的任务保留原台号。新开模拟考采用以上设置，考试中可点眼睛图标切换读数。回忆短卷固定 12 分钟。</small><hr><h3>本地学习存档</h3>'+storage+'<div class="row wrap">'+btn('导出存档','backup','primary','Download')+btn('恢复存档','restore','','Upload')+(desktop?btn('读取自动备份','recover','soft','HardDrive'):'')+'</div>'+keys+'<hr><h3>关于这套复习系统</h3><p>范围来自 19 段课堂录像。笔试使用试卷照片、考试回忆和绪论练习，解析为学习参考，缺失条件未补编，分值和时长为训练设置。三维模型参考实拍和录像，面板简化、模拟标定量与时间压缩见各实验操作说明。</p><small>视频、照片、原卷仅供本机学习使用。界面采用 Three.js 与 Lucide，存档使用 fflate 压缩，许可见同目录第三方说明。</small><div class="row wrap"><a href="使用指南.html" class="btn soft">'+icon('BookOpen')+'使用指南</a><a class="btn" href="考前速查.pdf" target="_blank" rel="noopener">'+icon('FileText')+'考前速查 PDF</a></div></div>','settings')
 $('#inertia',d).onchange=e=>{db.config.inertia=e.target.checked;save()}
 $('#mixBench',d).onchange=e=>{db.config.mixBench=e.target.checked;save()}
 $('#sound',d).onchange=e=>{db.config.audio=e.target.checked;save()}
 $('#hideExamReadings',d).onchange=e=>{db.config.hideExamReadings=e.target.checked;save()}
 for(const k of ['labTime','paperTime'])$('#'+k,d).onchange=e=>{db.config[k]=+e.target.value;save()}
 act(d,a=>{if(a==='backup')backup();if(a==='restore')restore(verifySave);if(a==='recover'&&desktop)chrome.webview.postMessage('recover')})
}
function card(a,full=false){
 const n=stats(byLab(a.id)),r=earned(a.id),m=makers[a.id]()
 const q=jobs.filter(x=>x.id===a.id)
 return '<article class="card"><button class="art" data-act="configure:'+a.id+'" aria-label="选择'+a.name+'任务"><img src="media/art/'+a.id+'.jpg" alt="'+a.name+'三维仪器"><span>'+pad(a.id)+'</span><i>'+icon('ArrowUpRight',16)+'</i></button><div class="cardBody"><div class="row between"><h3>'+a.name+'</h3><small>'+a.field+'</small></div>'+
 (full?'<p>'+a.sub+'</p><div class="metas">'+tag(m.variants.length+' 种布置','neutral')+tag(q.length+' 组任务','neutral')+(r>=0?tag('最高 '+r+' 分'):'')+'</div>':'<div class="cardstat"><span>笔试 '+n.ok+'/'+n.all+'</span><span>'+(r>=0?'实操 '+r+' 分':'实操未完成')+'</span></div>'+meter(n.ok,n.all))+
 '<div class="cardactions">'+btn('实操','configure:'+a.id,'soft','SlidersHorizontal')+(__COURSE_PACK__?btn('刷题','route:quiz/'+a.id,'plain','BookOpen'):btn('示范','route:demo/'+a.id+'/0/0','plain','Play'))+ib('复习资料','ref:'+a.id,'BookOpen')+'</div></div></article>'
}
function config(id,selected=0){
 const make=makers[id],a=labs[id],last=Object.keys(db.drafts).filter(k=>k.startsWith(id+'/')&&k.split('/').length===4).sort((x,y)=>db.drafts[y].date-db.drafts[x].date)[0]
 let v=last?+last.split('/')[1]:0,t=last?+last.split('/')[2]:0,m=selected
 let bench=nextBench(1)
 const d=modal('实验 '+pad(id)+'　'+a.name,'','taskDialog')
 function render(){
  const p=make(v,t),base=id+'/'+v+'/'+t,draft=db.drafts[base+'/'+m]
  const benchRow=(m===1||m===2)?'<div class="benchLine row between wrap"><div><b>'+benchName(draft?draft.s.bench:bench)+'</b><small>'+(draft?'继续当前草稿':bench?'按台号改变仪器与测量条件':'与示范采用相同条件')+'</small></div>'+(!draft?btn('选择实验台','bench','soft','Shuffle'):'')+'</div>':''
  $('.modalbody',d).innerHTML='<div class="stack"><div><label>设备与布置</label><div class="modes">'+p.variants.map((n,j)=>btn(esc(n),'v:'+j,j===v?'on':'')).join('')+'</div></div><div><label>测量任务</label><div class="modes">'+p.tasks.map((n,j)=>btn(esc(n),'t:'+j,j===t?'on':'')).join('')+'</div></div><div class="softbox"><b>本次目标</b><p>'+esc(p.goal)+'</p></div><div><label>练习模式</label><div class="modes">'+modes.map((n,j)=>btn(n,'m:'+j,j===m?'on':'')).join('')+'</div></div><small>'+['逐项看步骤和仪器反馈。支持手填或代抄。','自行完成接线与测量，结束后对照评分。','限时 '+(db.config.labTime||25)+' 分钟，手填数据并独立计算。切走后计时继续。','逐项展开操作要求，实时排查设置。'][m]+'</small>'+benchRow+'<div class="row between wrap">'+btn('看分步示范','watch','plain','Play')+btn(db.drafts[base+'/'+m]?'继续上次操作':'进入实验台','open','primary','ArrowRight')+'</div></div>'
 }
 act(d,action=>{
  const [c,j]=action.split(':')
  if(c==='watch'){d.close();go('demo/'+[id,v,t].join('/'));return}
  if(c==='open'){d.close();enterLab([id,v,t,m].join('/'),make(v,t),m===1||m===2?bench:0);return}
  if(c==='bench'){chooseBench(id,bench,n=>{bench=n;render()});return}
  if(c==='ref')return references(id)
  if(c==='v'){const current=make(v).tasks[t];v=+j;t=Math.max(0,make(v).tasks.indexOf(current))}
  if(c==='t')t=+j
  if(c==='m')m=+j
  if(['v','t','m'].includes(c))render()
 })
 render()
}
function printPapers(){
 const d=modal('纸笔模拟卷','<div class="stack"><p>每份 5 题、12 分钟，另配一组实验操作。先打印空白卷，答完再打开解析册。</p><div class="sheetLinks"><a class="btn soft" href="纸笔短卷.pdf" target="_blank" rel="noopener">'+icon('Printer')+'空白试卷 · 11 页</a><a class="btn" href="短卷解析.pdf" target="_blank" rel="noopener">'+icon('BookOpen')+'参考解析 · 11 页</a></div><hr><label for="printSelect">同步纸卷与屏幕答题</label><select id="printSelect">'+bundles.map((x,i)=>'<option value="'+i+'">'+pad(i+1)+'　'+esc(x.title)+'</option>').join('')+'</select><small>按纸卷编号开始。选项顺序与纸卷一致。选择、判断和计算在屏幕上录入，简答、作图可勾选「本题已在纸上作答」。交卷自评后，可继续配套实操。</small><div class="row end">'+btn('取消','close','plain')+btn('开始计时','startPrint','primary','Timer')+'</div></div>','printQuestions')
 act(d,a=>{if(a==='startPrint'){const i=+$('#printSelect',d).value;d.close();startExam(i,false,true)}})
}
function doCommon(action){
 const [k,v]=action.split(':')
 if(k==='route')go(v)
 if(k==='configure')config(+v)
 if(k==='startExam')startExam(+v)
 if(k==='printPapers')printPapers()
 if(k==='paired')startExam(-1,true)
 if(k==='resumeStudy')resumeStudy()
 if(k==='special')openPractice(v)
 if(k==='settings')settings()
 if(k==='randomLab'){
  const item=shuffled(jobs.filter(x=>!db.drafts[x.route+'/2']))[0]||shuffled(jobs)[0]
  go('lab/'+item.route+'/2')
 }
 mediaAction(action)
}
function home(el){
 const total=stats(rawBank),wr=wrongList(),lastKey=db.last&&db.drafts[db.last]?db.last:Object.keys(db.drafts).sort((a,b)=>(db.drafts[b].date||0)-(db.drafts[a].date||0))[0]||'17/0/5/0'
 const [id,v,t,mode]=lastKey.split('/').map(Number),p=makers[id](v,t),last=db.drafts[lastKey]
 const today=new Date().setHours(0,0,0,0),todayCount=Object.values(db.stat).filter(r=>r.at>=today).length
 const labsDone=new Set([...db.attempts.filter(r=>!r.assisted).map(r=>r.id),...Object.keys(db.labBest||{}).map(k=>+k.split('/')[0])]).size
 const resume=unfinishedStudy(),nextQuiz=resume?'resumeStudy':!total.count?'route:quiz/17':'special:weak'
 const daily=[
  ['完成 15 道笔试题',todayCount>=15?'已完成':todayCount+' / 15',nextQuiz,todayCount>=15],
  ['完成一次实操',db.attempts.some(r=>r.at>=today&&!r.assisted)?'已完成':'练习','route:labs',db.attempts.some(r=>r.at>=today&&!r.assisted)],
  [wr.length?'再练错题':'巩固易错点',wr.length?wr.length+' 道':'去练习',wr.length?'special:wrong':'special:weak',false]
 ]
 el.innerHTML='<div class="heading homehead"><div><div class="over">大学物理实验 <span>Ⅰ</span></div><h1>复习总览</h1></div><div class="row">'+btn(resume?'继续刷题':total.count?'再练 15 题':'开始刷题',nextQuiz,'','BookOpen')+btn('模拟考试','route:exams','primary','Timer')+'</div></div>'+
 '<div class="intro"><section class="hero"><img src="media/art/'+(id===17?'hero':id)+'.jpg" alt=""><div class="heroText"><div class="kick"><i></i>'+(last?'继续实验':'推荐实操')+'　/　'+pad(id)+'</div><h2>'+aTitle(id)+'</h2><p>'+esc(p.tasks[t])+'</p><div class="row wrap">'+btn(last?'回到实验台':'开始实验','route:lab/'+lastKey,'goldBtn','Play')+btn('看示范','route:demo/'+[id,v,t].join('/'),'heroLink','BookOpen')+'</div></div></section>'+
 '<section class="panel today"><div class="row between"><h2>今日练习</h2>'+icon('Calendar',19)+'</div><div class="daily">'+daily.map(([text,action,where,done])=>'<button data-act="'+where+'" class="'+(done?'done':'')+'">'+icon(done?'CircleCheck':'CircleDot',17)+'<b>'+text+'</b><small>'+action+'</small>'+icon('ChevronRight',15)+'</button>').join('')+'</div><div class="pairStats"><div><strong>'+total.ok+'<small> / '+total.all+'</small></strong><small>笔试已掌握</small></div><div><strong>'+labsDone+'<small> / 9</small></strong><small>实操已提交</small></div></div></section></div>'+
 '<div class="row between sectionhead"><h2>实验项目 <small>09</small></h2><div class="row">'+btn('读数专项','route:reading','plain','Crosshair')+btn('全部实验','route:labs','plain','ArrowRight')+'</div></div>'+
 '<section class="cards homeCards">'+[17,7,23,9,28,32,36,38,1].map(id=>card(labs[id])).join('')+'</section>'+
 '<section class="panel sourcesCard"><div><h2>复习范围怎么选？</h2><p>九个实验按 19 段教学录像整理。综合笔试只从试卷照片选题。分实验练习另含考试回忆和绪论资料，均可回查原页。解析供自评。</p></div>'+btn('录像与原卷','route:library','','Library')+'</section>'
 return act(el,doCommon)
}
function aTitle(id){return labs[id].name}
function labsView(el){
 el.innerHTML='<div class="heading"><div><div class="over">知衡　/　西安理工大学 · 大学物理实验（一）</div><h1>三维实验室</h1><p>9 个实验 · '+totalVersions+' 种设备布置 · '+jobs.length+' 组实操任务</p></div><div class="row wrap">'+(__COURSE_PACK__?btn('实拍认机','route:identify','','Camera'):'')+btn('任务清单','route:progress','','ListChecks')+btn('故障排查','route:faults','','Plug')+btn('随机抽考','randomLab','primary','Shuffle')+'</div></div>'+
 '<div class="toolbar wrap">'+['全部','力学','声学','电学','光学','近代物理'].map((t,i)=>btn(t,'filter:'+t,i?'plain':'soft')).join('')+'</div><div class="cards" id="labCards"></div>'
 function filter(f){$('#labCards').innerHTML=course.filter(a=>f==='全部'||a.field===f).map(a=>card(a,true)).join('')}
 filter('全部')
 return act(el,(a,b)=>{if(a.startsWith('filter:')){filter(a.slice(7));$$('.toolbar button',el).forEach(t=>t.className='btn '+(t===b?'soft':'plain'))}else doCommon(a)})
}
function resumeBundle(i){
 const recent=db.papers.find(s=>s.bundle===i&&s.pair&&!s.pair.result)
 return recent?'<a class="resumeBundle" href="#round/'+recent.start+'">'+icon('GraduationCap',16)+' 继续联考　'+esc(date(recent.start))+'　'+icon('ArrowRight',14)+'</a>':''
}
function examCenter(el){
 const unfinished=Object.keys(db.drafts).filter(k=>k.split('/')[3]==='2')
 el.innerHTML='<div class="heading"><div><div class="over">限时训练</div><h1>模拟考试</h1><p>时长与分值为练习设置。选择短卷可按回忆考点搭配实操。</p></div><div class="row wrap">'+btn('纸笔模拟卷','printPapers','soft','Printer')+btn('考试设置','settings','','SlidersHorizontal')+'</div></div>'+
 banner()+
 (db.paper?'<section class="panel resume"><div><h3>'+esc(db.paper.title)+' · 未交卷</h3><p>计时从开卷开始，返回后将按实际时间结算。</p></div>'+btn('进入试卷','route:quiz/mock','primary','Play')+'</section>':'')+
 unfinished.map(k=>{let [l,v,t]=k.split('/').map(Number);return '<section class="panel resume"><h3>'+(db.drafts[k].ticket?'联考 · ':'')+labs[l].name+' · '+esc(makers[l](v,t).tasks[t])+'</h3>'+btn('返回考场','route:lab/'+k,'soft','Timer')+'</section>'}).join('')+
 '<div class="twocol"><section class="panel examTile"><div class="badgeIcon">'+icon('NotebookPen',25)+'</div><h2>综合笔试</h2><p>从实验一试卷照片中按题干去重组卷。20 题，每题 5 分，简答和作图题按解析自评。</p><div class="row between"><strong>'+(db.config.paperTime||40)+' 分钟</strong>'+btn('开始组卷','startExam:-1','primary','Play')+'</div></section><section class="panel examTile dark"><div class="badgeIcon">'+icon('SlidersHorizontal',25)+'</div><h2>实操抽考</h2><p>随机抽取一项测量。关闭步骤提示，独立完成仪器操作、记录和数值结论。</p><div class="row between"><strong>'+(db.config.labTime||25)+' 分钟</strong>'+btn('随机抽题','randomLab','goldBtn','Shuffle')+'</div></section></div>'+
 roundHistory()+'<div class="row between sectionhead"><h2>回忆考点组合卷</h2>'+btn('查看题库原页','report:17:-1','plain','FileText')+'</div><p class="bundleHint">笔试交卷后点「继续联考」完成同一场的实操。「单练实操」单独计分。</p><div class="panel bundles">'+bundles.map((b,i)=>'<div><div class="indexbox">'+pad(i+1)+'</div><div class="grow"><h3>'+b.title+'</h3><small>5 题 · 12 分钟　'+[...new Set(b.list.map(q=>titles[index[q].lab]))].join(' / ')+'</small>'+resumeBundle(i)+'</div><div class="row">'+btn('笔试','startExam:'+i,'soft','BookOpen')+btn('单练实操','route:lab/'+b.route,'','FlaskConical')+'</div></div>').join('')+'</div><p class="footnote">同组的笔试与实操分别计分。短卷仅重排题库回忆条目，并非完整历年原卷，题量和时间均为自拟。</p>'
 return act(el,doCommon)
}
function review(el){
 const n=stats(rawBank),errors=wrongList()
 const moments=[...db.attempts.map(x=>({...x,type:'实操'})),...db.papers.map(x=>({...x,at:x.start,type:'笔试'}))].sort((a,b)=>b.at-a.at)
 el.innerHTML='<div class="heading"><div><div class="over">学习记录</div><h1>错题与复盘</h1><p>错题答对后移出，按 1、2、4、7、14、30 天间隔回看。</p></div><div class="row wrap">'+btn('订正本 '+Object.keys({...db.corrections,...db.correctionDrafts}).length,'route:corrections','','FilePenLine')+btn('故障排查','route:faults','','Plug')+btn('针对薄弱点练习','special:weak','primary','Target')+'</div></div><div class="reviewnums">'+[['错题本',errors.length,'wrong'],['到期复习',dueList().length,'due'],['收藏题',starred().length,'stars'],['题目笔记',Object.values(db.notes).filter(Boolean).length,'note']].map(([k,c,a])=>'<button data-act="special:'+a+'"><span>'+k+icon('ArrowUpRight',16)+'</span><strong>'+c+'</strong></button>').join('')+'</div>'+
 '<section class="twocol"><article class="panel"><div class="row between wrap"><h2>实验掌握度</h2>'+btn('任务清单','route:progress','plain','ListChecks')+'</div><small>笔试正确题数 · 实操最高练习分</small><div class="mastery">'+[...ids,0].map(i=>{const st=stats(byLab(i));return '<button data-act="route:quiz/'+i+'"><b>'+titles[i]+'</b>'+meter(st.ok,st.all)+'<small>'+st.ok+'/'+st.all+'</small><em>'+(earned(i)>=0?earned(i):'—')+'</em></button>'}).join('')+'</div></article><article class="panel"><h2>最近提交</h2><div class="records">'+(moments.length?moments.map(r=>{
  const is=r.type==='笔试',pending=is?r.list.filter(id=>r.marks[id]==='wait').length:0
  return '<button data-act="route:'+(is?'quiz/past-'+r.start:'report/'+r.at)+'">'+tag(r.assisted?'强化':r.type,is?'neutral':'')+'<span class="grow"><b>'+esc(is?r.title:labs[r.id].name+' · '+r.title)+'</b><small>'+date(r.at)+(pending?' · '+pending+' 题待自评':'')+'</small></span><strong>'+(is?paperScore(r):r.score)+'</strong>'+icon('ChevronRight',16)+'</button>'
 }).join(''):'<div class="empty">提交实操或模拟卷后，将在这里保留记录和回看入口。</div>')+'</div></article></section>'+
 (Object.values(db.clips?.answers||{}).some(a=>a.pick)?'<section class="panel resume"><h3>课堂快练　·　'+Object.values(db.clips.answers).filter(a=>a.pick).length+' 段待重练</h3><a class="btn soft" href="#clips/wrong">'+icon('Play')+'重看并作答</a></section>':'')+
 (Object.values(db.identify?.stats||{}).some(r=>!r.ok)?'<section class="panel resume"><h3>实拍认机　·　'+Object.values(db.identify.stats).filter(r=>!r.ok).length+' 处待重练</h3>'+btn('前往实拍认机','route:identify','soft','Camera')+'</section>':'')+
 '<h2 class="sectionhead">待重练的题</h2><div class="panel qList">'+(errors.length?errors.map((q,i)=>'<button data-act="wrongItem:'+i+'">'+tag(types[q.type],'amber')+'<span>'+esc(q.q)+'<small>'+titles[q.lab]+' / '+q.topic+'　'+esc(db.stat[q.id].why||'')+'　累计错 '+db.stat[q.id].wrong+' 次</small></span>'+icon('ChevronRight')+'</button>').join(''):'<p class="sub">目前没有待重练的错题。收藏和笔记可以单独练习。</p>')+'</div>'
 return act(el,a=>{
  if(a.startsWith('wrongItem:')){
   openPractice('wrong',errors[+a.split(':')[1]]?.id)
  }else doCommon(a)
 })
}
let dispose
function openEdition(page,el){
 if(page==='library'){
  el.innerHTML='<div class="heading"><h1>公式手册</h1></div><div class="stack">'+course.map(a=>'<section class="panel"><h2>'+pad(a.id)+'　'+a.name+'</h2>'+formula(a)+btn('选择任务','configure:'+a.id,'soft','SlidersHorizontal')+'</section>').join('')+'</div>'
  return act(el,doCommon)
 }
 if(page==='review'){
  el.innerHTML='<div class="heading"><h1>实操复盘</h1>'+btn('任务清单','route:progress','soft','ListChecks')+'</div><article class="panel"><div class="records">'+
    (db.attempts.length?db.attempts.map(r=>'<button data-act="route:report/'+r.at+'"><span class="grow"><b>'+esc(labs[r.id].name+' · '+r.title)+'</b><small>'+date(r.at)+'</small></span><strong>'+r.score+' 分</strong>'+icon('ChevronRight')+'</button>').join(''):'<p>在实验台点击「结束与复盘」，即可在这里重看操作并针对失分项练习。</p>')+'</div></article>'
  return act(el,doCommon)
 }
 return labsView(el)
}
function render(){
 dispose?.();dispose=null
 $$('dialog[open]').forEach(d=>d.close())
 const settled=settleExpiredPaper()
 if(settled&&location.hash==='#quiz/mock')history.replaceState(null,'','#quiz/past-'+settled.start)
 const [page,...params]=(location.hash.slice(1)||'home').split('/')
 document.body.classList.toggle('inlab',page==='lab'||page==='demo'||page==='repair'||page==='replay')
 document.body.classList.remove('openNav')
 document.title=(pages.find(a=>a[0]===groupOf(page))?.[1]||'复习总览')+' · 知衡'
 navigation(page);main.innerHTML=''
 window.scrollTo(0,0)
 if(!__COURSE_PACK__&&!['faults','repair','replay','demo','lab','report','reading','progress','labs'].includes(page)){
  dispose=openEdition(page,main)
  return
 }
 switch(page){
  case 'faults':dispose=repairHub(main);break
  case 'repair':{
   const c=cases[+params[0]]
   if(c)dispose=lab(main,[c.id,c.v,c.t,4],c)
   else go('faults')
   break
  }
  case 'replay':dispose=replay(main,params);break
  case 'demo':dispose=demo(main,params);break
  case 'lab':dispose=lab(main,params);break
  case 'report':dispose=showLabReport(main,params[0]);break
  case 'quiz':dispose=quiz(main,params[0]);break
  case 'clips':dispose=clips(main,params[0]);break
  case 'sprint':dispose=sprint(main,params[0]);break
  case 'handbook':dispose=handbook(main);break
  case 'identify':dispose=identify(main,params);break
  case 'reading':dispose=reading(main,params[0]);break
  case 'library':dispose=library(main,params[0]);break
  case 'progress':dispose=progress(main,params[0]);break
  case 'labs':dispose=labsView(main);break
  case 'exams':dispose=examCenter(main);break
  case 'round':dispose=pairedSummary(main,params[0],openPractice);break
  case 'corrections':dispose=corrections(main,openPractice);break
  case 'review':dispose=review(main);break
  default:dispose=home(main)
 }
}
act(rail,doCommon)
document.addEventListener('progresschange',()=>{
 const a=$('nav a[href="#review"]',rail)
 const w=wrongList().length
 if(a&&Number($('em',a)?.textContent||0)!==w){
  $('em',a)?.remove()
  if(w)a.insertAdjacentHTML('beforeend','<em>'+w+'</em>')
 }
 const progress=$('.shortProgress',rail),n=stats(rawBank)
 if(progress){
  $('small',progress).textContent=pct(n.ok,n.all)+'%'
  $('.track i',progress).style.width=n.ok/n.all*100+'%'
  $(':scope > small',progress).textContent=n.ok+' / '+n.all+' 题'
 }
})
$('#mobile').innerHTML=ib('菜单','menu','Menu')+'<a href="#home">知衡 · 大学物理实验</a>'+ib('存档与设置','settings','Settings2')
act($('#mobile'),a=>{if(a==='menu')document.body.classList.toggle('openNav');else doCommon(a)})
$('#navShade').onclick=()=>document.body.classList.remove('openNav')
rail.addEventListener('click',e=>{if(e.target.closest('a'))document.body.classList.remove('openNav')})
if(desktop){
 const native=window.chrome.webview
 native.addEventListener('message',e=>{
  if(e.data==='unavailable')toast('尚未找到自动备份。完成练习并正常关闭应用后会自动创建。')
  if(typeof e.data==='string'&&e.data.startsWith('recover:'))restoreText(e.data.slice(8),verifySave)
 })
 document.addEventListener('keydown',e=>{
  if(e.isComposing||e.defaultPrevented)return
  let action
  if(e.ctrlKey&&!e.altKey)action={s:'save',p:'print','=':'zoom+','+':'zoom+','-':'zoom-','0':'zoom0'}[e.key.toLowerCase()]
  else if(e.altKey)action={ArrowLeft:'back',ArrowRight:'forward'}[e.key]
  else action={F1:'guide',F11:'full'}[e.key]
  if(!action)return
  e.preventDefault();e.stopImmediatePropagation()
  if(action==='save')backup()
  else if(action==='full'){if(!e.repeat)(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
  else native.postMessage(action)
 },true)
}
window.addEventListener('hashchange',render)
render()

