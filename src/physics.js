export const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
export const mean=a=>a.reduce((v,n)=>v+n,0)/a.length
export const linked=(s,a,b)=>s.wires.some(([x,y])=>x===a&&y===b||x===b&&y===a)
export function net(s,a,b){
 const seen=new Set([a])
 for(const key of seen){
   if(key===b)return true
   for(const [x,y] of s.wires) {if(x===key)seen.add(y);if(y===key)seen.add(x)}
 }
 return false
}
export function fit(xs,ys) {
 const x=mean(xs),y=mean(ys)
 let xx=0,yy=0,xy=0
 for(let i=0;i<xs.length;i++){
  const dx=xs[i]-x,dy=ys[i]-y;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy
 }
 if(xs.length<2||xs.length!==ys.length||!xx||xs.every(v=>v===xs[0]))return {slope:NaN,intercept:NaN,r2:NaN}
 const flat=!yy||ys.every(v=>v===ys[0]),slope=flat?0:xy/xx
 return {slope,intercept:y-slope*x,r2:flat?NaN:clamp(xy/xx*(xy/yy),0,1)}
}
export function migratePanel(s,p){
 for(const key of ['tempRaise','tempLower','tempConfirm'])if(p.controls[key]?.button&&!Object.hasOwn(s,key))s[key]=0
 return s
}
export function modelState(p){
 return {...Object.fromEntries(Object.entries(p.controls).map(([k,c])=>[k,c.value])),time:0,wires:[],...structuredClone(p.initial||{})}
}
export function adj(s,p,key,val){
 const old=s[key],c=p.controls[key]
 if(c&&!c.button){
  const step=c.step||1,base=c.min??0
  val=clamp(+(base+Math.round((val-base)/step)*step).toPrecision(12),base,c.options?c.options.length-1:c.max)
 }
 if(old===val)return
 s[key]=val
 p.change?.(s,key,old)
 return true
}

