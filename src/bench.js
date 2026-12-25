// Repeatable instrument-to-instrument variation, independent of time and operation order.
// Bench 0 always reproduces the guided lesson. Each numerical salt is one parameter.
export const benchOK=n=>Number.isInteger(n)&&n>=1000&&n<=9999
export function jitter(s,salt=0){
 if(!benchOK(s?.bench))return 0
 let n=(s.bench+Math.imul(0x9e3779b9,salt+1))|0
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/2147483647.5-1
}
export function drawBench(except=0){
 let n=1000+Math.floor(9000*Math.random())
 if(n===except)n=n===9999?1000:n+1
 return n
}
export function setBench(p,s,bench){
 if(!benchOK(bench))return s
 s.bench=bench
 p.onBench?.(s)
 return s
}
