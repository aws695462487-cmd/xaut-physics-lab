// Optional stdio adapter. Run in the same Windows account as the desktop app.
import {readFile,writeFile,readdir,rename,unlink,lstat} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline'
import {setTimeout as sleep} from 'node:timers/promises'

export const protocol='zhiheng.lab.assistant/v1'
const valid=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
async function exists(f){
 try{await lstat(f);return true}catch(e){if(e.code==='ENOENT')return false;throw e}
}
async function read(dir,id){
 if(!valid(id))throw Error('Invalid request id')
 const path=join(dir,id+'.request.json')
 try{
  const stat=await lstat(path)
  if(!stat.isFile()||stat.size>262144)return
  const packet=JSON.parse(await readFile(path,'utf8'))
  if(packet.protocol===protocol&&packet.id===id&&['ping','review'].includes(packet.kind)&&Date.parse(packet.expiresAt)>Date.now())return packet
 }catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e}
}
export async function next(dir,timeout=600000,signal){
 const end=Date.now()+timeout
 do{
  if(signal?.aborted)return
  for(const f of await readdir(dir)){
   if(!/^[a-f0-9]{32}\.request\.json$/.test(f))continue
   const packet=await read(dir,f.slice(0,32))
   if(packet&&!await exists(join(dir,packet.id+'.reply.txt')))return packet
  }
  if(Date.now()>=end)return
  await sleep(500)
 }while(Date.now()<=end)
}
export async function reply(dir,id,text){
 if(!valid(id)||typeof text!=='string'||!text.trim()||text.length>3500||Buffer.byteLength(text)>14000)throw Error('Invalid id or reply')
 const tmp=join(dir,randomUUID()+'.tmp'),dest=join(dir,id+'.reply.txt')
 await writeFile(tmp,text,{flag:'wx'})
 try{
  if(!await read(dir,id)||await exists(dest))throw Error('No active request for this id')
  await rename(tmp,dest)
 }finally{await unlink(tmp).catch(()=>{})}
}
async function main(){
 const [, ,cmd,id]=process.argv
 if(!process.env.LOCALAPPDATA)throw Error('Use a local Windows account')
 const dir=join(process.env.LOCALAPPDATA,'ZhihengLabAssistant','v1')
 if(!await exists(join(dir,'assistant.json')))throw Error('请先在知衡桌面版的 AI 助教中选择外部 Agent。')
 const spec=JSON.parse(await readFile(join(dir,'assistant.json'),'utf8'))
 if(spec.protocol!==protocol)throw Error('Incompatible assistant protocol')
 if(cmd==='discover')return console.log(JSON.stringify({dir,spec}))
 if(cmd==='reply'){
  let text=''
  process.stdin.setEncoding('utf8')
  for await(const chunk of process.stdin){text+=chunk;if(text.length>3500)throw Error('Reply too long')}
  return reply(dir,id,text)
 }
 if(cmd==='next'){const packet=await next(dir);if(packet)console.log(JSON.stringify(packet));return}
 if(cmd!=='stdio')throw Error('Usage: node scripts/assistant.mjs discover | next | reply ID | stdio')
 const input=createInterface({input:process.stdin,terminal:false})
 const stop=new AbortController()
 let active=null,answer=null
 input.once('close',()=>stop.abort())
 input.on('line',line=>{
  if(!active||line.length>24576)return
  try{
   const data=JSON.parse(line)
   if(data.id===active.id&&typeof data.text==='string')answer=data.text
  }catch{console.error('Expected one JSON object per line')}
 })
 try{
  while(!stop.signal.aborted){
   active=await next(dir,600000,stop.signal)
   if(!active)break
   answer=null
   console.log(JSON.stringify(active))
   while(!stop.signal.aborted&&answer===null&&await read(dir,active.id))await sleep(250)
   if(answer!==null&&await read(dir,active.id)){
    try{await reply(dir,active.id,answer)}catch(e){console.error(e.message)}
   }
   active=null
  }
 }finally{input.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1})
