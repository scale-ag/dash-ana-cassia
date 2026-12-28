import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPublish,needsRefresh,loadPublic} from '../src/node/refresh.js';
const now=Date.now(),old=now-20*60000;
test('a reserva só coleta se alguma fonte atrasar',()=>{
 assert.equal(needsRefresh([now,now],now),false);
 assert.equal(needsRefresh([old,now],now),true);
 assert.equal(needsRefresh([now,old],now),true);
});
test('publicação parcial preserva a outra fonte, sem retrocesso ou reenvio vencido',()=>{
 assert.ok(canPublish([now,old],[old,old],now));
 assert.ok(!canPublish([now,old],[old,now],now));
 assert.ok(!canPublish([old,old],[old-1000,old-1000],now));
 assert.ok(!canPublish([now,now],[now,now],now));
});
test('recupera erro temporário e rejeita uma base de outra conta',async()=>{
 let attempts=0;
 const data={kind:'production',account_id:'556723044427236',rows:[],generated_at:new Date().toISOString()};
 const get=async()=>({ok:++attempts>1,json:async()=>data});
 assert.equal(await loadPublic('snapshot',get,async()=>{}),data);
 assert.equal(attempts,2);
 await assert.rejects(loadPublic('google',get,async()=>{}));
});

import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('a coleta sobrescreve .work, mas a comparação usa o horário inicial',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'ana-check-'));
 const script=fileURLToPath(new URL('../scripts/check-refresh.mjs',import.meta.url));
 const run=mode=>execFileSync(process.execPath,[script,mode],{cwd,env:{...process.env,GITHUB_OUTPUT:''},encoding:'utf8'});
 const write=(dir,time)=>{
   mkdirSync(join(cwd,dir),{recursive:true});
   const base={kind:'production',generated_at:new Date(time).toISOString()};
   writeFileSync(join(cwd,dir,'snapshot.json'),JSON.stringify({...base,account_id:'556723044427236',rows:[]}));
   writeFileSync(join(cwd,dir,'google.json'),JSON.stringify({...base,customer_id:'6372377933',campaigns:[]}));
 };
 try{
   write('.work',old);
   run('prepare');
   write('.work',now);
   write('dist/data',now);
   assert.match(run('record'),/times [0-9]+,[0-9]+/);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
