const fs=require('node:fs'),path=require('node:path'),{buildSync}=require('esbuild')
process.chdir(__dirname)
const file=(p)=>fs.readFileSync(p,'utf8')
fs.mkdirSync('static',{recursive:true})
const full=process.argv.includes('--course')
fs.mkdirSync('media/video',{recursive:true})
if(full){
 for(const file of ['src/courseOne.txt','src/examRecall.txt',...Array.from({length:38},(_,i)=>'media/video/'+String(i+1).padStart(2,'0')+'.mp4')]){
  if(!fs.existsSync(file))throw Error('缺少本地课程包文件 '+file)
 }
}
const common={define:{__COURSE_PACK__:String(full),__ORIGINAL_SUBTITLES__:full&&fs.existsSync('src/originalCaptions.json')?file('src/originalCaptions.json'):'{}'},bundle:true,minify:true,charset:'utf8',target:'chrome110',legalComments:'inline'}
buildSync({...common,entryPoints:['src/app.js'],alias:{'exam-curve':full&&fs.existsSync('src/examCurve.js')?'./src/examCurve.js':'./src/emptyCurve.js','course-data':full?'./src/courseBank.js':'./src/emptyBank.js'},loader:{'.txt':'text'},format:'iife',outfile:'static/app.js'})
buildSync({...common,stdin:{contents:['base','lab','demo','repair','worksheet','reading','compare','round','responsive','sprint','handbook','replay','corrections','taskList','identify','clips','examDesk'].map(n=>file('src/'+n+'.css')).join('\n'),loader:'css',resolveDir:process.cwd()},outfile:'static/style.css'})
const mark=file('src/app.js').match(/const logo='(.+)'/)[1].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
fs.writeFileSync('static/mark.svg',mark)
fs.writeFileSync('第三方许可.txt',['three','lucide','fflate'].map(k=>k+' '+JSON.parse(file('node_modules/'+k+'/package.json')).version+'\n\n'+file('node_modules/'+k+'/LICENSE')).join('\n\n'))
const entry='开始复习.html'
fs.writeFileSync(entry,`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#126d5f">
<title>知衡 · 大学物理实验复习系统</title>
<link rel="icon" href="static/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="static/style.css">
</head>
<body>
<div id="mobile"></div><div id="navShade"></div>
<aside id="rail" aria-label="功能导航"></aside>
<main id="main"><section class="panel"><h2>正在准备复习资料…</h2><p>若页面未加载，请先解压完整文件夹，在新版 Edge 或 Chrome 中打开「开始复习.html」。请保留同目录的 static 和 media 文件夹。</p></section></main>
<div id="toast" role="status" hidden></div>
<script src="static/app.js"></script>
</body>
</html>`)
if(!full)fs.copyFileSync('docs/guide.html','使用指南.html')
else require('node:child_process').execFileSync(process.execPath,['buildGuide.mjs'],{windowsHide:true,stdio:'inherit'})
console.log('已打包',path.resolve(entry),'JS',fs.statSync('static/app.js').size,'CSS',fs.statSync('static/style.css').size)


