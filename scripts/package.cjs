// Always rebuild the open edition. Never archive the working directory.
const fs = require('node:fs')
const {createHash} = require('node:crypto')
const {execFileSync} = require('node:child_process')
const {zipSync, strToU8} = require('fflate')
const {version} = require('../package.json')
process.chdir(require('node:path').resolve(__dirname, '..'))
const run = (file, args) => execFileSync(file,args,{stdio:'inherit',windowsHide:true})
run(process.execPath, ['build.cjs'])
run('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File','launcher/build.ps1'])
const sha = data => createHash('sha256').update(data).digest('hex')
const files = {}
for (const name of [
  'assistant.json','docs/assistant.md','docs/usage.md','scripts/assistant.mjs',
  '知衡.exe','知衡.exe.config','使用指南.html','LICENSE','第三方许可.txt',
  '开始复习.html','static/app.js','static/style.css','static/mark.svg',
  ...['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll',
      'WebView2Loader.dll','LICENSE.txt','NOTICE.txt'].map(f=>'desktop/'+f),
  ...[1,7,9,17,23,28,32,36,38,'hero','scope'].map(f=>'media/art/'+f+'.jpg')
]) files[name] = fs.readFileSync(name)
files['media/video/README.txt'] = strToU8('开源版不含课程录像。请保留此目录。')
files['先读我.txt'] = strToU8('\uFEFF请先完整解压，在 Windows x64 上双击「知衡.exe」。\r\n桌面版需要 .NET Framework 4.8 和 Microsoft Edge WebView2 运行时。\r\n也可用新版 Edge 或 Chrome 打开「开始复习.html」。两种入口的存档独立。\r\n请打开「使用指南.html」了解操作、备份和 AI 助教接入方法。外部助教接入指令可直接在实验台的「AI 助教」中复制。\r\nhttps://github.com/aws695462487-cmd/xaut-physics-lab\r\n')
files['static/资源校验.txt'] = strToU8(Object.entries(files).map(([name,data])=>sha(data)+'  '+name).join('\n')+'\n')
const name = 'Zhiheng-XAUT-v'+version+'-windows-x64.zip'
const zip = zipSync(files,{level:7})
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/'+name,zip)
fs.writeFileSync('dist/SHA256SUMS.txt',sha(zip)+'  '+name+'\n')
console.log(name, Object.keys(files).length, 'files',zip.length,'bytes',sha(zip))
