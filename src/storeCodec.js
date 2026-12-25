import {gzipSync,gunzipSync,strToU8,strFromU8} from 'fflate'
const zip=raw=>btoa(strFromU8(gzipSync(strToU8(raw),{level:3,mtime:0}),true))
const unzip=raw=>strFromU8(gunzipSync(strToU8(atob(raw),true)))
// Only immutable records are cached. Live, editable drafts always use fresh data.
const saved=new WeakMap()
const prefix='ZH1.'
const fields=[['rows','tableGZ',40],['log','logGZ',32]]
function archive(record){
 const entry={...record}
 for(const [key,target,min] of fields){
  const arr=entry[key]
  if(!Array.isArray(arr)||arr.length<min)continue
  let bytes=saved.get(arr)
  if(!bytes){bytes=zip(JSON.stringify(arr));saved.set(arr,bytes)}
  entry[target]=bytes
  entry[key]=null
 }
 return entry
}
export function encode(db,force=false){
 const text=JSON.stringify({...db,attempts:db.attempts.map(archive)})
 return force||text.length>700000?prefix+zip(text):text
}
export function decode(source){
 const raw=source.startsWith(prefix)?unzip(source.slice(prefix.length)):source
 const db=JSON.parse(raw)
 for(const entry of db.attempts||[]){
  for(const [key,target] of fields){
   if(!entry[target])continue
   entry[key]=JSON.parse(unzip(entry[target]))
   saved.set(entry[key],entry[target])
   delete entry[target]
  }
 }
 return db
}

