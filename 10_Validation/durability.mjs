// Disposable working directory. Exercise the actual bundled service and checkpoint file.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,mkdirSync,rmdirSync,writeFileSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const root=mkdtempSync(join(tmpdir(),'cf-restart-')), origin='http://127.0.0.1:4173',entry=resolve('dist/server.mjs')
const hook=join(root,'interrupt.mjs')
writeFileSync(hook,`import fs from 'node:fs'; import {syncBuiltinESMExports} from 'node:module';
const rename=fs.renameSync
fs.renameSync=(a,b)=>{if(b.endsWith('sessions.json')) process.kill(process.pid,'SIGKILL');return rename(a,b)}
syncBuiltinESMExports()`)
let child,view
const log={date:new Date(),restarts:[],caseMs:[],raceMs:0}
async function boot(cut=false){
 child=spawn(process.execPath,cut?['--import',hook,entry]:[entry],{cwd:root,stdio:['ignore','pipe','inherit']})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Free port 4173 before this test')})])
 const restored=await (await fetch(origin+'/api')).json()
 if(view){assert.deepEqual(restored,view);log.restarts.push(view.session.run.db.Case[0].status)}
 view=restored
}
async function stop(){
 if(child&&child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGKILL');await done}
}
const post=(op,extra={})=>fetch(origin+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op,revision:view.revision,...extra})})
async function send(op,extra){
 const res=await post(op,extra);assert.equal(res.status,200);view=await res.json()
}
const db=()=>view.session.run.db
try{
 await boot()
 await send('new',{scenario:7})
 for(let i=0;i<6;i++)await send('step')
 const tmp=join(root,'.synthetic-v2','sessions.json.tmp')
 mkdirSync(tmp)
 assert.equal((await post('approve')).status,400)
 rmdirSync(tmp)
 await stop();await boot(true)
 const died=once(child,'exit')
 await assert.rejects(post('approve'));assert.equal((await died)[1],'SIGKILL')
 await boot()
 const start=performance.now()
 const replies=await Promise.all(Array.from({length:12},()=>post('approve')))
 log.raceMs=performance.now()-start
 assert.equal(replies.filter(x=>x.status===400).length,11)
 view=await replies.find(x=>x.status===200).json()
 assert.equal(db().Approval.length,1);assert.equal(db().ReplacementOrder.length,0)
 await stop();await boot()
 await send('step')
 await stop();await boot(true)
 const cut=once(child,'exit')
 await assert.rejects(post('step'));assert.equal((await cut)[1],'SIGKILL')
 await boot();assert.equal(db().ReplacementOrder.length,0)
 for(const op of ['step','step','recover','step','step']){
 await send(op);await stop();await boot();assert.equal(db().ReplacementOrder.length,1)
 }
 assert.equal(db().Case[0].status,'CLOSED')
 assert.equal((await post('approve')).status,400)
 assert.equal((await post('recover')).status,400)
 for(let n=0;n<10;n++){
 const start=performance.now()
 await send('new',{scenario:1,seed:n})
 for(let i=0;i<15&&db().Case[0].status!=='CLOSED';i++)await send(db().Case[0].status==='APPROVAL_PENDING'?'approve':'step')
 assert.equal(db().Case[0].status,'CLOSED');assert.equal(db().ReplacementOrder.length,1)
 log.caseMs.push(performance.now()-start)
 }
 console.log(JSON.stringify({...log,meanMs:log.caseMs.reduce((a,b)=>a+b)/10,competingApprovals:12,accepted:1,failedWrites:1,preRenameKills:2,pass:true},null,2))
}finally{await stop();rmSync(root,{recursive:true,force:true})}
