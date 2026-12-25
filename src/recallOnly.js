import {rawBank,titles} from './bank.js'
export const chapters=[...new Set(rawBank.map(q=>q.lab))].map(l=>[l,titles[l],rawBank.filter(q=>q.lab===l).map(q=>[q.topic])])
export const cards=rawBank.map(q=>({id:q.lab,title:titles[q.lab],topic:q.topic,q:q.q,answer:(q.display||q.a)+(q.unit||'')+'。'+q.reason,ref:q.source==='w'?['w',1]:q.source.split('.'),task:'',key:'p1-'+q.id}))
export const recallIndex=Object.fromEntries(cards.map(c=>[c.key,c]))
