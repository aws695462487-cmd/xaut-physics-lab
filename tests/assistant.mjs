import assert from 'node:assert/strict'
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {mkdir,unlink} from 'node:fs/promises'
import {setTimeout as sleep} from 'node:timers/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {next,reply,protocol} from '../scripts/assistant.mjs'
const dir=await mkdtemp(join(tmpdir(),'zhiheng-agent-'))
try{
 const id='a'.repeat(32),f=join(dir,id+'.request.json')
 const payload={protocol,id,kind:'ping',expiresAt:new Date(Date.now()+30000).toISOString(),payload:{}}
 const write=packet=>writeFile(f,JSON.stringify(packet))
 await write({...payload,id:'b'.repeat(32)})
 assert.equal(await next(dir,0),undefined)
 await write({...payload,expiresAt:'2000-01-01T00:00:00Z'})
 await assert.rejects(reply(dir,id,'过期'))
 await write(payload)
 assert.deepEqual(await next(dir,0),payload)
 await assert.rejects(reply(dir,'../other','x'))
 await assert.rejects(reply(dir,id,'x'.repeat(3501)))
 await reply(dir,id,'已连接')
 assert.equal(await readFile(join(dir,id+'.reply.txt'),'utf8'),'已连接')
 await assert.rejects(reply(dir,id,'重复'))
 assert.equal(await next(dir,0),undefined)
 const box=join(dir,'ZhihengLabAssistant','v1')
 await mkdir(box,{recursive:true})
 await writeFile(join(box,'assistant.json'),JSON.stringify({protocol}))
 const send=packet=>writeFile(join(box,packet.id+'.request.json'),JSON.stringify(packet))
 await send(payload)
 const child=spawn(process.execPath,['scripts/assistant.mjs','stdio'],{env:{...process.env,LOCALAPPDATA:dir},timeout:12000,windowsHide:true})
 const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
 try{
  assert.deepEqual(JSON.parse((await lines.next()).value),payload)
  await unlink(join(box,id+'.request.json'))
  const fresh={...payload,id:'b'.repeat(32),kind:'review'}
  await send(fresh)
  assert.deepEqual(JSON.parse((await lines.next()).value),fresh)
  child.stdin.write(JSON.stringify({id,text:'过期'})+'\n'+JSON.stringify({id:fresh.id,text:'中文回复'})+'\n')
  for(let n=0;n<30&&await next(box,0);n++)await sleep(100)
  assert.equal(await readFile(join(box,fresh.id+'.reply.txt'),'utf8'),'中文回复')
 }finally{child.stdin.end();await new Promise(resolve=>child.exitCode===null?child.once('exit',resolve):resolve())}
 console.log('PASS assistant adapter')
}finally{await rm(dir,{recursive:true,force:true})}
