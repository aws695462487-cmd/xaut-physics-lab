import {$,$$,esc,num,btn,modal,act,save,options,download} from './core.js'
const finite=Number.isFinite
const fmt=(x,n=7)=>finite(x)?String(+x.toPrecision(n)):'—'
const avg=a=>a.length?a.reduce((s,x)=>s+x/a.length,0):NaN
function stats(a){
 const m=avg(a),n=a.length,s=n>1?Math.sqrt(a.reduce((v,x)=>v+(x-m)**2,0)/(n-1)):NaN
 return {m,s,se:s/Math.sqrt(n)}
}
function fit(a){
 const n=a.length,x=avg(a.map(d=>d.x)),y=avg(a.map(d=>d.y))
 const xx=a.reduce((s,d)=>s+(d.x-x)**2,0),yy=a.reduce((s,d)=>s+(d.y-y)**2,0)
 const xy=a.reduce((s,d)=>s+(d.x-x)*(d.y-y),0)
 if(n<2||!xx||a.every(d=>d.x===a[0].x))return null
 const flat=a.every(d=>d.y===a[0].y)
 const k=flat?0:xy/xx,b=y-x*k,r2=flat?NaN:Math.min(1,xy/xx*(xy/yy))
 return finite(k)&&finite(b)?{k,b,r2}:null
}
const transforms=[
 ['原值',x=>x],['√x',Math.sqrt],['x²',x=>x*x],['1/x',x=>1/x],['ln x',Math.log],['lg x',Math.log10],['|x|',Math.abs],['sin x (°)',x=>Math.sin(x*Math.PI/180)],['1/x²',x=>1/(x*x)]
]
function label(name,index){
 return index?transforms[index][0].replace('x','('+name+')'):name
}
// Recursive descent. Exponentiation binds more tightly than unary signs.
function calculate(source,deg,ans){
 const s=source.normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/π/g,'pi').replace(/√/g,'sqrt').toLowerCase()
 let pos=0
 const error=msg=>{throw Error(msg+'（第 '+(pos+1)+' 位）')}
 if(s.length>240)error('表达式过长')
 const take=re=>{
  while(/\s/.test(s[pos]||''))pos++
  const token=s.slice(pos).match(re)?.[0]
  if(token)pos+=token.length
  return token
 }
 const r=deg?Math.PI/180:1
 const funcs={sin:x=>Math.sin(x*r),cos:x=>Math.cos(x*r),tan:x=>Math.abs(Math.cos(x*r))<1e-14?NaN:Math.tan(x*r),asin:x=>Math.asin(x)/r,acos:x=>Math.acos(x)/r,atan:x=>Math.atan(x)/r,ln:Math.log,lg:Math.log10,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs}
 function primary(){
  const n=take(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/)
  if(n)return +n
  const name=take(/^[a-z]+/)
  if(name==='pi')return Math.PI
  if(name==='e')return Math.E
  if(name==='ans')return ans
  if(name&&!Object.hasOwn(funcs,name))error('未知函数')
  if(!take(/^\(/))error('请填写数值或括号')
  const a=sum()
  if(!take(/^\)/))error('缺少右括号')
  return name?funcs[name](a):a
 }
 function unary(){
  const sign=take(/^[+-]/)
  if(sign)return (sign==='-'?-1:1)*unary()
  const a=primary()
  if(!finite(a))error('数值超界或超出定义域')
  const b=take(/^\^/)?a**unary():a
  if(!finite(b))error('幂运算无效')
  return b
 }
 function product(){
  let a=unary(),op
  while(op=take(/^[*/]/)){
   const b=unary()
   if(op==='/'&&!b)error('不能除以零')
   a=op==='*'?a*b:a/b
   if(!finite(a))error('结果超界')
  }
  return a
 }
 function sum(){
  let a=product(),op
  while(op=take(/^[+-]/)){
   const b=product()
   a+=op==='+'?b:-b
   if(!finite(a))error('结果超界')
  }
  return a
 }
 const out=sum()
 if(pos!==s.length)error('请检查运算符')
 return out
}
const check=(key,title,v)=>`<label><input type="checkbox" data-ws="${key}" ${v?'checked':''}> ${title}</label>`
function calculator(state,persist){
 const d=modal('科学计算器',`<div class="ws-bar"><select aria-label="角度模式"><option>DEG 角度</option><option>RAD 弧度</option></select><small>Ans = ${fmt(state.ans,12)}</small></div>
 <form><input aria-label="表达式" maxlength="240" placeholder="例  2.5e-3 * sin(30)" autocomplete="off" value="${esc(state.expr)}"><output aria-live="polite"></output></form>
 <div class="ws-keys">${['sin(','cos(','tan(','(',')','asin(','acos(','atan(','π','^','ln(','lg(','sqrt(','abs(','exp(','7','8','9','÷','⌫','4','5','6','×','AC','1','2','3','−','Ans','0','.','E','+','='].map(k=>btn(k,'key',k==='='?'primary':'')).join('')}</div>
 <small>用 × 连接相乘项。E 表示科学计数法，如 3E−4。Ans 取上次结果。切换角度模式后重新计算。</small>`,'ws-calc')
 const input=$('input',d),out=$('output',d),mode=$('select',d)
 mode.selectedIndex=state.rad?1:0
 mode.onchange=()=>{state.rad=!!mode.selectedIndex;out.textContent='';persist()}
 input.oninput=()=>{state.expr=input.value;out.textContent='';persist()}
 $('form',d).onsubmit=e=>{
  e.preventDefault()
  try{
   state.ans=calculate(input.value,!state.rad,state.ans)
   out.textContent='= '+fmt(state.ans,13)
   $('small',d).textContent='Ans = '+fmt(state.ans,12)
   persist()
  }catch(err){out.textContent=err.message}
 }
 act(d,(a,t)=>{
  if(a!=='key')return
  const k=t.textContent
  if(k==='=')return $('form',d).requestSubmit()
  let i=input.selectionStart,j=input.selectionEnd
  if(k==='AC')input.value=''
  else if(k==='⌫')input.setRangeText('',i===j?Math.max(0,i-1):i,j,'end')
  else if(input.value.length+k.length<=240)input.setRangeText(k,i,j,'end')
  input.oninput()
  input.focus()
 })
 input.focus()
}
function graph(points,selected,eq,X,Y,range,focus,narrow){
 const width=narrow?446:770,left=narrow?84:100,area=narrow?333:610,ticks=narrow?3:5
 const bounds=axis=>{
  const v=points.map(p=>p[axis]),a=Math.min(...v),b=Math.max(...v),pad=(b-a)*.065||Math.max(1,Math.abs(a)*.1)
  return [a-pad,b+pad]
 }
 const [l,r]=bounds('x'),[b,t]=bounds('y')
 if(![r-l,t-b].every(v=>finite(v)&&v>0))return {html:'<p>没有可绘制的点或范围超界。</p>'}
 const x=v=>left+area*((v-l)/(r-l)),y=v=>282-243*((v-b)/(t-b))
 const text=(i,j,s,anchor='middle',size=14)=>`<text x="${i}" y="${j}" font-size="${size}" text-anchor="${anchor}" fill="#254741">${esc(s)}</text>`
 const line=(i,j,I,J,color='#dfe8e4',width=1)=>`<path d="M${i} ${j}L${I} ${J}" stroke="${color}" stroke-width="${width}"/>`
 let html=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="实验数据散点图" viewBox="0 0 ${width} 380" font-family="Segoe UI, Microsoft YaHei UI, sans-serif"><rect width="${width}" height="380" fill="white"/>`
 html+=text(left,23,'Y   '+Y,'start',16)+text(width/2,337,'X   '+X,'middle',16)
 if(range){
  const a=Math.max(left,x(range[0])),z=Math.min(left+area,x(range[1]))
  if(z>a)html+=`<rect x="${a}" y="39" width="${z-a}" height="243" fill="#e5f6ee"/>`
 }
 for(let i=0;i<=ticks;i++){
  const u=left+area*i/ticks,v=282-243*i/ticks
  html+=line(u,39,u,282)+text(u,305,fmt(l+(r-l)*i/ticks,narrow?4:5))+line(left,v,left+area,v)+text(left-8,v+5,fmt(b+(t-b)*i/ticks,narrow?4:5),'end')
 }
 html+=line(left,39,left,282,'#61817a')+line(left,282,left+area,282,'#61817a')
 if(eq){
  const values=selected.map(p=>p.x),a=Math.min(...values),z=Math.max(...values)
  html+=`<defs><clipPath id="ws-bounds"><rect x="${left}" y="39" width="${area}" height="243"/></clipPath></defs><g clip-path="url(#ws-bounds)">`+line(x(a),y(a*eq.k+eq.b),x(z),y(z*eq.k+eq.b),'#cd6b26',2.5)+'</g>'
 }
 html+=text(width/2,368,eq&&!narrow?'Y = '+fmt(eq.k)+' X '+(eq.b<0?'− ':'+ ')+fmt(Math.abs(eq.b))+'     R² = '+fmt(eq.r2)+'     n = '+selected.length:'选入 '+selected.length+' 点')
 for(const p of points){
  p.cx=x(p.x);p.cy=y(p.y)
  html+=`<circle cx="${p.cx}" cy="${p.cy}" r="${focus===p.key?8:5}" fill="${selected.includes(p)?'#096557':'#a6b4b1'}" stroke="${focus===p.key?'#ffb24b':'white'}" stroke-width="2"><title>行 ${p.key} · ${fmt(p.x)}, ${fmt(p.y)}</title></circle>`
 }
 return {html:html+'<rect class="ws-brush" y="39" height="243" width="0" fill="#0a8b73" opacity=".18"/></svg>',width,inv:u=>l+(u-left)/area*(r-l)}
}

function prepareSheet(p,rows,draft,exam){
 const cols=[...p.columns],sources=cols.map((name,i)=>({name,get:r=>num(r.v[i])}))
 sources.push({name:'记录序号',get:(_,i)=>i+1})
 cols.forEach((name,i)=>{
  if(name.endsWith('°')&&cols[i+1]?.endsWith('′'))sources.push({name:name+'（度分合并）',get:r=>{
   const a=num(r.v[i]),b=num(r.v[i+1])
   return a===null||b===null||b<0||b>=60?null:a+b/60
  }})
 })
 const initial={x:0,y:Math.min(1,cols.length-1),tx:0,ty:0,group:false,step:Math.max(1,Math.floor(rows.length/2)),range:null,selected:rows.map(()=>!exam),ans:0,expr:'',rad:false}
 const s={...initial,...(draft.worksheet?.exam===exam?draft.worksheet:{}),exam}
 for(const k of ['x','y','tx','ty'])if(!Number.isInteger(s[k])||!(k.length===1?sources:transforms)[s[k]])s[k]=initial[k]
 s.selected=rows.map((_,i)=>s.selected?.[i]===undefined?!exam:s.selected[i]===true)
 if(!Array.isArray(s.range)||s.range.length!==2||!s.range.every(finite))s.range=null
 if(!Number.isInteger(s.step)||s.step<1)s.step=initial.step
 if(!finite(s.ans))s.ans=0
 return {cols,sources,s}
}
function analyzeSheet(rows,s,sources,focus='',narrow=false){
  const X=label(sources[s.x].name,s.tx),Y=label(sources[s.y].name,s.ty)
  const pts=[],groups=new Map(),statuses=[]
  rows.forEach((r,i)=>{
   if(!s.selected[i])return statuses.push('未选')
   const raw=[sources[s.x].get(r,i),sources[s.y].get(r,i)]
   if(!raw.every(finite))return statuses.push('缺值或格式')
   const x=transforms[s.tx][1](raw[0]),y=transforms[s.ty][1](raw[1])
   if(!finite(x)||!finite(y))return statuses.push('无定义')
   let pt=s.group&&groups.get(x)
   if(!pt){pt={x,ys:[],indices:[]};pts.push(pt);groups.set(x,pt)}
   pt.ys.push(y);pt.indices.push(i)
   statuses.push(pt)
  })
  for(const pt of pts){pt.y=avg(pt.ys);pt.key=pt.indices.map(i=>i+1).join('+')}
  const a=pts.filter(v=>!s.range||v.x>=s.range[0]&&v.x<=s.range[1])
  const eq=fit(a),plot=graph(pts,a,eq,X,Y,s.range,focus,narrow)
  return {X,Y,pts,a,eq,plot,statuses}
}
export function sheetAppendix(p,rows,ws){
 if(!ws||!rows.length)return null
 const {s,sources}=prepareSheet(p,rows,{worksheet:ws},ws.exam===true)
 const {X,Y,a,eq,plot}=analyzeSheet(rows,s,sources)
 if(!a.length)return null
 const diffs=a.slice(s.step).map((v,i)=>v.y-a[i].y)
 return {X,Y,graph:plot.inv?plot.html:'',n:a.length,range:s.range,group:s.group,
  eq:eq?'Y = '+fmt(eq.k,9)+' X '+(eq.b<0?'− ':'+ ')+fmt(Math.abs(eq.b),9)+'　R² = '+fmt(eq.r2):'未作线性拟合',
  mean:fmt(avg(a.map(v=>v.y))),se:fmt(stats(a.map(v=>v.y)).se),
  diff:diffs.length?'间隔 '+s.step+'　ΔY 均值 '+fmt(avg(diffs))+'　平均每步 '+fmt(avg(diffs)/s.step):'',
  rowKeys:a.map(v=>v.key).join('，')}
}
export function worksheet(p,rows,draft={},exam=false){
 const {cols,sources,s}=prepareSheet(p,rows,draft,exam)
 const persist=()=>{draft.worksheet=s;save()}
 const title=exam?'数据工作纸 · 考试':'数据工作纸'
 const select=(key,choices)=>`<select aria-label="${key.length===1?key.toUpperCase()+' 取值':key[1].toUpperCase()+' 变换'}" data-ws="${key}">${options(choices,s[key])}</select>`
 const axis=key=>`<div class="ws-axis"><b>${key.toUpperCase()}</b>${select(key,sources.map(v=>v.name))}${select('t'+key,transforms.map(v=>v[0].replace('x',key)))}</div>`
 const d=modal(title,`<div class="ws-bar">${btn('科学计算器','calc','primary','Calculator')}${btn('导出图 SVG','graph','','Download')}${btn('导出 CSV','csv','','Download')}<small>配置自动保存 · 不改原始记录</small></div>
 <div class="ws-layout"><section>
 ${axis('x')}${axis('y')}
 <div class="ws-bar">${check('group','同 X 的 Y 取均值',s.group)}${btn('重置区间','reset')}<small class="ws-interval"></small></div>
 <div class="ws-graph"></div><div class="ws-tip" aria-live="polite"></div>
 <div class="ws-summary"></div>
 <details><summary>计算约定与公式</summary>
 <p>先勾选原始行，按标题单位取数值，再作坐标变换。对数针对所列单位下的数值。度分合并用度 + 分 / 60。空值、无定义和超界的坐标成对排除。类别码及开路代码需自行排除。</p>
 <p>勾选分组时，按变换后的 X 精确相等合并，每组等权，顺序取首次出现。框选区间只保留其中的 X。逐差按最终列表顺序计算，第 i + m 项减第 i 项，不按 X 排序。缺行可能改变间隔。</p>
 <p>样本标准差 s = √[Σ(yᵢ − ȳ)² / (n − 1)]。独立重复测量的均值标准误为 s / √n。斜率 k = Σ[(xᵢ − x̄)(yᵢ − ȳ)] / Σ(xᵢ − x̄)²，截距 b = ȳ − kx̄。斜率单位为变换后 Y 单位除以 X 单位。R² = 1 − 残差平方和 / 总平方和。</p></details>
 </section><section>
 <div class="ws-bar"><b>手抄记录</b>${btn('全选','all')}${btn('清空选择','none')}</div>
 <div class="ws-table ws-raw"><table><thead><tr><th>行</th>${cols.map(c=>'<th>'+esc(c)+'</th>').join('')}<th>状态</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${check('r'+i,i+1,s.selected[i])}</td>${cols.map((_,j)=>'<td>'+esc(r.v[j]??'—')+'</td>').join('')}<td></td></tr>`).join('')}</tbody></table></div>
 <div class="ws-bar"><b>逐差</b><label>间隔 m <input data-ws="step" type="number" min="1" step="1" value="${s.step}"></label>${btn('跨半组','half')}</div>
 <div class="ws-diff"></div></section></div>`,'ws')
 const host=$('.ws-graph',d),tip=$('.ws-tip',d)
 let focus='',result,drag=null
 function render(){
  persist()
  result=analyzeSheet(rows,s,sources,focus,host.clientWidth<505)
  const {X,Y,pts,a,eq,plot,statuses}=result
  host.innerHTML=pts.length?plot.html:rows.length?'勾选有效记录生成图表':'尚无记录，可单独使用科学计算器'
  $('[data-act=graph]',d).disabled=!plot.inv
  $('[data-act=csv]',d).disabled=!a.length
  $('.ws-interval',d).textContent=s.range?'X ∈ ['+s.range.map(v=>fmt(v)).join(', ')+']':'全部 X'
  const active=pts.find(v=>v.key===focus)
  tip.textContent=active?'行 '+focus+'　X = '+fmt(active.x,10)+'　Y = '+fmt(active.y,10):'点选查看坐标，沿横轴拖动框选拟合区间。灰点在区间外。'
  $$('.ws-raw tbody tr',d).forEach((tr,i)=>{
   const st=statuses[i]
   tr.lastChild.textContent=typeof st==='string'?st:a.includes(st)?'选入':'区间外'
   tr.classList.toggle('ws-focus',!!active&&active===st)
  })
  const desc=(key,st)=>`<span>${key} 均值 <b>${fmt(st.m)}</b>　s ${fmt(st.s)}　s/√n ${fmt(st.se)}</span>`
  $('.ws-summary',d).innerHTML=`<b>线性拟合　n = ${a.length}</b><div>${eq?'斜率 k = '+fmt(eq.k,9)+'　截距 b = '+fmt(eq.b,9)+'　R² = '+fmt(eq.r2):'需至少两个不同的 X，且数值未超界'}</div>
  ${desc('X',stats(a.map(v=>v.x)))}${desc('Y',stats(a.map(v=>v.y)))}`
  const diff=a.slice(s.step).map((v,i)=>[a[i].key+' → '+v.key,v.x-a[i].x,v.y-a[i].y])
  result.diff=diff
  $('.ws-diff',d).innerHTML=diff.length?`<div class="ws-table"><table><thead><tr><th>原行</th><th>ΔX</th><th>ΔY</th></tr></thead><tbody>${diff.map(([k,x,y])=>'<tr><td>'+k+'</td><td>'+fmt(x)+'</td><td>'+fmt(y)+'</td></tr>').join('')}</tbody></table></div><div class="ws-summary">${desc('ΔX',stats(diff.map(v=>v[1])))}${desc('ΔY',stats(diff.map(v=>v[2])))}<span>平均每步 ΔY = ${fmt(avg(diff.map(v=>v[2]))/s.step)}</span></div>`:'请让间隔小于选入点数。'
 }
 d.addEventListener('change',e=>{
  const t=e.target,k=t.dataset.ws
  if(!k)return
  if(k==='step'){
   if(!Number.isSafeInteger(+t.value)||+t.value<1){t.value=s.step;tip.textContent='间隔应为正整数';return}
   s.step=+t.value
  }else if(k.startsWith('r'))s.selected[+k.slice(1)]=t.checked
  else if(k==='group')s.group=t.checked
  else{s[k]=+t.value;if(k.endsWith('x'))s.range=null}
  focus=''
  render()
 })
 const coords=e=>{
  const box=$('svg',host).getBoundingClientRect()
  return [(e.clientX-box.left)*result.plot.width/box.width,(e.clientY-box.top)*380/box.height]
 }
 host.onpointerdown=e=>{
  if(!result.plot.inv||e.button!==0||drag)return
  drag={id:e.pointerId,x:coords(e)[0]}
  host.setPointerCapture(e.pointerId)
 }
 host.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const u=coords(e)[0],brush=$('.ws-brush',host)
  brush.setAttribute('x',Math.min(drag.x,u))
  brush.setAttribute('width',Math.abs(drag.x-u))
 }
 host.onpointercancel=()=>{drag=null;render()}
 host.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const [u,v]=coords(e),start=drag.x
  drag=null
  if(Math.abs(start-u)>9){
   s.range=[start,u].sort((a,b)=>a-b).map(result.plot.inv)
   focus=''
  }else{
   const distance=p=>Math.hypot(p.cx-u,p.cy-v)
   const best=[...result.pts].sort((a,b)=>distance(a)-distance(b))[0]
   focus=distance(best)<32?best.key:''
  }
  render()
 }
 act(d,a=>{
  if(a==='close')return
  if(a==='calc')return calculator(s,persist)
  if(a==='graph')return download('实验关系图.svg',graph(result.pts,result.a,result.eq,result.X,result.Y,s.range,focus,false).html,'image/svg+xml')
  if(a==='csv'){
   const {X,Y,a:points,diff,eq}=result
   const csv=[['来源行',X,Y],...points.map(p=>[p.key,p.x,p.y]),[],['m = '+s.step,'ΔX','ΔY'],...diff,[],['k','b','R²'],eq?[eq.k,eq.b,finite(eq.r2)?eq.r2:'']:[]]
   return download('处理数据.csv','\ufeff'+csv.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
  }
  if(a==='half')$('[data-ws=step]',d).value=s.step=Math.max(1,Math.floor(result.a.length/2))
  if(a==='reset'||a==='all')s.range=null
  if(a==='all'||a==='none')$$('.ws-raw input',d).forEach((t,i)=>t.checked=s.selected[i]=a==='all')
  focus=''
  render()
 })
 render()
 const observer=new ResizeObserver(()=>{
  if(d.open&&result.plot.inv&&!drag&&(host.clientWidth<505)!==(result.plot.width===446))render()
 })
 observer.observe(host)
 d.addEventListener('close',()=>observer.disconnect(),{once:true})
 return d
}

