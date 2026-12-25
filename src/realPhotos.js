import optics from './photoOptic.js'
import electric from './photoElectric.js'
import modern from './photoModern.js'
import {course} from './course.js'
const numbers={}
export const details=[...optics,...electric,...modern].sort((a,b)=>a[0]-b[0]).map(([photo,title,prompt,why,x,y,rx,ry])=>{
 const id=course.find(l=>l.photos.includes(photo)).id
 const vi=id===9?(photo===427?0:1):[413,414,415,419,420].includes(photo)?1:0
 const index=numbers[photo]=(numbers[photo]||0)+1
 return {key:photo+'-'+index,index,photo,id,vi,title,prompt,why,x,y,rx,ry}
})
export const catalog=Object.keys(numbers).map(Number)
export const byKey=Object.fromEntries(details.map(q=>[q.key,q]))
export const inPhoto=n=>details.filter(q=>q.photo===n)
export const near=(q,x,y)=>x!=null&&y!=null&&Math.hypot((x-q.x)/q.rx,(y-q.y)/q.ry)<=1+1e-10
export function photoSaveOK(data){
 if(!data||!data.stats||typeof data.stats!=='object')return false
 for(const [key,r] of Object.entries(data.stats)){
  if(!Object.hasOwn(byKey,key)||!r||typeof r.ok!=='boolean'||!Number.isFinite(r.at)||!Number.isInteger(r.right)||!Number.isInteger(r.wrong)||r.right<0||r.wrong<0)return false
 }
 const s=data.run
 if(!s)return true
 if(!Array.isArray(s.keys)||!s.keys.length||s.keys.length>details.length||s.keys.some(k=>!Object.hasOwn(byKey,k))||new Set(s.keys).size!==s.keys.length)return false
 if(!Number.isInteger(s.i)||s.i<0||s.i>=s.keys.length||typeof s.title!=='string'||!Array.isArray(s.answers)||s.answers.length>s.keys.length||s.i>s.answers.length)return false
 if(s.finished&&s.answers.length!==s.keys.length)return false
 return s.answers.every((a,i)=>a&&typeof a.ok==='boolean'&&[a.x,a.y].every(n=>n===null||Number.isFinite(n)&&n>=0&&n<=100)&&a.ok===near(byKey[s.keys[i]],a.x,a.y))
}
