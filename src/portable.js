import {esc,fmt,clock,pad,download} from './core.js'
import {chart} from './plot.js'
import {sheetAppendix} from './worksheet.js'
const css=`
:root{color:#142d2b;background:#edf2ef;font:15px/1.72 "Segoe UI","Microsoft YaHei UI","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
*{box-sizing:border-box}body{margin:0}button{font:inherit;font-weight:600;cursor:pointer;border:0;border-radius:9px;padding:7px 22px;color:#fff;background:#126d5f}
nav,main{margin:0 auto;max-width:920px}nav,header,.head,footer{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}
nav{padding:16px 10px;color:#506663}main{padding:44px 54px 34px;background:#fff;border-radius:16px;margin-bottom:24px}
h1,h2,h3,p{margin:0}h1{font-size:27px;margin:7px 0 1px;letter-spacing:.5px}h2{font-size:18px;margin-bottom:8px;display:flex;gap:11px;align-items:baseline}h2 span{font:600 13px Consolas,monospace;letter-spacing:.8px;color:#126d5f}
h3{font-size:15px}header{border-bottom:2px solid #126d5f;padding-bottom:17px;margin-bottom:22px}
.brand{font-weight:700;letter-spacing:2px;color:#126d5f;display:flex;gap:9px;align-items:center}
small,.sub,footer{font-size:13px;color:#526662}
.summary{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #c2d5cf;border-radius:10px;margin:16px 0 20px;background:#f0f7f4}
.summary>div{padding:12px 15px}.summary strong,.answer strong{display:block;font-size:20px;line-height:1.4}
.summary>div+div{border-left:1px solid #d3e1dc}
.win{color:#086650}.flag{color:#97481a}.answer{display:flex;gap:16px 36px;flex-wrap:wrap;padding:10px 0 13px;align-items:center}
section{margin:20px 0}p,td,strong,th,small{overflow-wrap:anywhere}p{white-space:pre-line;margin-bottom:6px}
.row{display:grid;grid-template-columns:46px 1fr;gap:10px;border-top:1px solid #dbe6e1;padding:6px 0}.row b{font-size:14px}
.row p{margin:0;color:#435c57}
figure{margin:8px auto;text-align:center}figure svg{display:block;width:100%;max-width:670px;margin:auto}svg.chart{max-width:492px}
figcaption{font-size:13px;color:#526662}ul{margin:6px 0 12px;padding-left:22px}
.table{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px;text-align:right;line-height:1.48}
th,td{border-bottom:1px solid #d5e1dd;padding:6px 7px}th{background:#e9f3ef;color:#184840;font-weight:600}tr:nth-child(even){background:#fafbfa}
td:last-child,th:last-child{text-align:left;padding-left:14px}td:last-child{min-width:70px}
td small{display:block;line-height:1.38;font-size:.88em}tr.flag td{background:#fff7eb}tr.note td{padding:5px 11px;text-align:left}
.note td{font-size:12px}.inset{border-left:3px solid #dc9b52;padding:3px 13px;margin:12px 0}
footer{border-top:1px solid #adc6be;margin-top:20px;padding-top:14px}
@media(max-width:700px){main{padding:22px 16px}.summary{grid-template-columns:1fr 1fr}nav{font-size:13px}h1{font-size:22px}h2{font-size:17px}.table table{min-width:520px}}
@page{size:A4;margin:14mm 14mm 15mm}
@media print{
 :root{font-size:10.4pt;background:white;line-height:1.54}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 nav{display:none}main{margin:0;max-width:none;padding:0}header{padding-bottom:10px;margin-bottom:12px}
 h1{font-size:18pt}h2{font-size:12.4pt}h3{font-size:11pt}h1,h2,h3,.head,header,thead{break-after:avoid}
 .row,.answer,figure,tr,tbody.chunk,.summary,.inset,footer{break-inside:avoid}
 p{orphans:2;widows:2}.row{padding:4px 0}.row b{font-size:10pt}.summary>div{padding:8px 11px}
 .summary strong,.answer strong{font-size:13pt}.summary{margin:11px 0 12px}
 figure svg{max-width:142mm}svg.chart{max-width:104mm}section{margin:12px 0}
 .table{overflow:visible}table{font-size:9pt;min-width:0}td,th{padding:4px 5px}thead{display:table-header-group}
 footer,.sub,small,figcaption{font-size:9pt}.note td{font-size:8.5pt}
}`
const heading=(i,s)=>'<h2><span>'+pad(i)+'</span>'+s+'</h2>'
const brief=(k,x)=>'<div><small>'+esc(k)+'</small><strong>'+esc(x)+'</strong></div>'
const paragraph=text=>'<p>'+esc(text)+'</p>'
const date=at=>new Date(at).toLocaleString('zh-CN',{hour12:false})
const preview=(p,rows)=>{
 if(!rows.length)return '<p class="sub">本次没有提交测量数据。</p>'
 return '<div class="table"><table><thead><tr><th>序号</th><th>用时</th>'+p.columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'<th>核对</th></tr></thead>'+
 rows.map((r,i)=>{
  const ok=r.valid&&r.accurate
  const status=ok?'通过':!r.valid?'条件未满足':'读数待核'
  const why=!r.valid?r.issues?.[0]||'请检查当时的仪器设置。':''
  return '<tbody class="chunk"><tr class="'+(ok?'':'flag')+'"><td>'+(i+1)+'</td><td>'+clock(r.t||0)+'</td>'+r.v.map((v,j)=>{
   const mismatched=r.ref&&!r.accurate&&v!==r.ref[j]
   return '<td>'+esc(v??'—')+(mismatched?'<small>示数 '+esc(r.ref[j]??'无')+'</small>':'')+'</td>'
  }).join('')+'<td>'+(r.example?'示范 · ':'')+status+'</td></tr>'+
  (why?'<tr class="note flag"><td colspan="'+(3+p.columns.length)+'">'+esc(why)+'</td></tr>':'')+'</tbody>'
 }).join('')+'</table></div>'
}
function appendix(p,rows,ws){
 const page=sheetAppendix(p,rows,ws)
 if(!page)return ''
 const {graph,n,eq,mean,se,diff,group,rowKeys}=page
 return '<section>'+heading(5,'我的工作纸')+
 '<p class="sub">由自选列与区间得到，可能含试读或异常行。'+(group?'相同 X 的 Y 已取均值。':'')+'选入点数 '+n+'，对应原始行 '+esc(rowKeys)+'。</p>'+
 (graph?'<figure>'+graph+'</figure>':'')+
 '<p>'+esc(eq)+'</p><p>Y 均值 '+esc(mean)+'　均值标准误 '+esc(se)+'</p>'+(diff?paragraph(diff):'')+'</section>'
}
export function labFile(lab,p,r,weakStep){
 const res=p.analyze(r.rows),modes=['引导练习','独立操作','模拟考试','强化训练']
 const passed=r.rows.filter(a=>a.valid&&a.accurate).length
 const endIssues=[...new Set(r.issues||[])]
 const scoreNotes=[r.assisted?'含示范或恢复现场，未计入最佳成绩':'',r.expired?'考试用时已到':''].filter(Boolean)
 const out=Number.isFinite(res.result)
 const title=lab.name+' · 模拟实验记录'
 const body='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><style>'+css+'</style></head><body>'+
 '<nav>此文件可独立保存，打印时建议选择 A4 纸。<button onclick="window.print()">打印或存为 PDF</button></nav>'+
 '<main><header><div class="brand"><svg width="27" height="27" viewBox="0 0 44 44" fill="none"><rect width="44" height="44" rx="13" fill="#126d5f"/><path d="M6 25C12 25 11 15 15 15S18 32 22 32 24 12 29 12 32 22 38 22" stroke="#d3ffe6" stroke-width="2.5" stroke-linecap="round"/><circle cx="29" cy="12" r="3.1" fill="#f6c476"/></svg>知衡　/　大学物理实验</div><small>模拟实验记录　·　'+date(r.at)+'</small></header>'+
 '<div class="sub">实验 '+pad(r.id)+'　/　'+modes[r.mode]+'　/　操作 '+clock(r.elapsed)+'</div>'+
 '<h1>'+esc(lab.name)+'</h1><p>'+esc(r.variant)+(r.s?.bench?'　·　'+esc(r.s.bench)+' 号台':'')+'　/　'+esc(r.title)+'</p>'+
 '<div class="summary">'+brief('训练得分',r.score+' / 100')+brief('操作检查',r.marks[0]+' / 60')+brief('记录质量',r.marks[1]+' / 20')+brief('数值结论',r.marks[2]+' / 20')+'</div>'+
 (scoreNotes.length?'<p class="flag">'+esc(scoreNotes.join('。'))+'。</p>':'')+
 '<section>'+heading(1,'实验任务')+paragraph(p.goal)+'<p class="sub">'+esc(p.theory)+'</p></section>'+
 '<section>'+heading(2,'操作复核')+r.checks.map(([name,text,ok])=>'<div class="row"><b class="'+(ok?'win':'flag')+'">'+(ok?'通过':'待练')+'</b><div><b>'+esc(name)+'</b>'+(!ok?paragraph(text):'')+'</div></div>').join('')+
 (endIssues.length?'<h3>提交时的仪器状态</h3><ul>'+endIssues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
 (weakStep?'<div class="inset"><b>下次重练　'+esc(weakStep.title)+'</b>'+paragraph(weakStep.text)+'</div>':'')+'</section>'+
 '<section>'+heading(3,'数据处理与结论')+'<div class="answer">'+brief('结果量与单位',res.label)+brief('我的填写',r.answer||'未填写')+brief('按有效数据复算',out?fmt(res.result,7):'暂不可算')+'</div>'+
 paragraph(res.text)+(res.plot?.points?.length?'<figure>'+chart(res.plot)+'<figcaption>由本次记录生成　·　'+esc(res.plot.y)+' 与 '+esc(res.plot.x)+' 的关系</figcaption></figure>':'')+
 (r.note?'<h3>实验笔记</h3>'+paragraph(r.note):'')+'</section>'+
 '<section><div class="head">'+heading(4,'原始测量记录')+'<small>合格 '+passed+' / '+r.rows.length+' 行</small></div>'+preview(p,r.rows)+'</section>'+
 appendix(p,r.rows,r.worksheet)+
 '<section><h3>仿真与计分说明</h3><p class="sub">'+esc(p.limitations)+'</p><p class="sub">数据来自本地模拟。操作按通过项目计分，记录按合格行比例计分，结论按本次数据核对。操作未全部通过或数据不足以计算时，记录和结论各最多 10 分。</p></section>'+
 '<footer><span>知衡　/　仅供复习</span><span>模拟数据与练习分值不代表正式实验结果或考核成绩</span></footer></main></body></html>'
 const tag=new Date(r.at).toISOString().replace(/[-:]/g,'').slice(0,15)
 download('知衡-实验'+pad(r.id)+'-'+lab.name+'-'+tag+'.html',body,'text/html;charset=utf-8')
}
