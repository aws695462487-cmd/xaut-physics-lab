import {esc,fmt} from './core.js'
import {fit} from './physics.js'
const f=n=>n!==0&&(Math.abs(n)<.001||Math.abs(n)>1e5)?n.toExponential(2):String(+n.toPrecision(5))
export function chart(plot){
 if(!plot)return ''
 const points=plot.points?.filter(a=>a.every(Number.isFinite))||[]
 if(!points.length)return '<div class="blankChart">记录满足条件的测点后显示坐标图</div>'
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 function range(a){
  let lo=Math.min(...a),hi=Math.max(...a),dist=hi-lo
  if(!dist){const d=Math.abs(lo)*.1||1;return [lo-d,hi+d]}
  return [lo-dist*.09,hi+dist*.09]
 }
 const [x1,x2]=range(xs),[y1,y2]=range(ys)
 const X=x=>68+412*(x-x1)/(x2-x1),Y=y=>235-184*(y-y1)/(y2-y1)
 let out='<svg viewBox="0 0 510 295" class="chart" role="img" aria-label="'+esc(plot.y+' 与 '+plot.x+' 关系图')+'"><g font-size="13" fill="currentColor"><text x="12" y="25" font-weight="bold">'+esc(plot.y)+'</text><text text-anchor="end" x="482" y="284" font-weight="bold">'+esc(plot.x)+'</text>'
 for(let i=0;i<=4;i++){
  const x=x1+(x2-x1)*i/4,y=y1+(y2-y1)*i/4
  out+='<path stroke="currentColor" opacity=".14" d="M68 '+Y(y)+'H480 M'+X(x)+' 51V235"/><text text-anchor="end" x="61" y="'+(Y(y)+4)+'">'+f(y)+'</text><text x="'+X(x)+'" y="255" text-anchor="middle">'+f(x)+'</text>'
 }
 out+='<path stroke="currentColor" d="M68 51V235H480" stroke-width="1.2" fill="none"/>'
 if(plot.line){
  const {slope,intercept,r2}=fit(xs,ys)
  if(Number.isFinite(slope)){
   let a=x1,b=x2
   if(slope!==0){const ends=[(y1-intercept)/slope,(y2-intercept)/slope];a=Math.max(a,Math.min(...ends));b=Math.min(b,Math.max(...ends))}
   out+='<path fill="none" stroke="#d07835" stroke-width="2.2" d="M'+X(a)+' '+Y(slope*a+intercept)+'L'+X(b)+' '+Y(slope*b+intercept)+'"/><text text-anchor="end" x="480" y="25">R² = '+(Number.isFinite(r2)?fmt(r2,5):'未定义')+'</text>'
  }
 }else if(points.length>=2){
  out+='<polyline fill="none" stroke="#148779" stroke-width="1.7" opacity=".7" points="'+[...points].sort((a,b)=>a[0]-b[0]).map(([x,y])=>X(x)+','+Y(y)).join(' ')+'"/>'
 }
 return out+points.map(([x,y])=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.4" fill="#067669" stroke="#fff" stroke-width="1.2"><title>'+esc(x+'，'+y)+'</title></circle>').join('')+'</g></svg>'
}

