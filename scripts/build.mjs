import {readFile,writeFile,cp,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {validateGoogleSnapshot} from '../src/web/shared/google-model.js';
const preview=process.argv.includes('--preview');
const config=JSON.parse(await readFile('config/dashboard.json','utf8'));
let snapshot;try{snapshot=JSON.parse(await readFile('.work/snapshot.json','utf8'));}catch(e){if(!preview)throw Error('Coleta real obrigatória para build de produção');snapshot={schema_version:1,kind:'pending',account_id:config.account_id,timezone:config.timezone,generated_at:null,today:null,coverage:{since:config.data_start,until:config.data_start},rows:[]};}
if(!preview&&snapshot.kind!=='production')throw Error('Prévia não pode ser publicada como produção');
if(snapshot.account_id!==config.account_id)throw Error('Conta incorreta no snapshot');
await mkdir('dist/data',{recursive:true});await cp('src/web','dist',{recursive:true});
const sourceFiles=[];async function list(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await list(p);else sourceFiles.push(p);}}await list('src/web');
const digest=createHash('sha256');for(const p of sourceFiles.sort())digest.update(await readFile(p));
const version=digest.digest('hex').slice(0,12);
for(const p of sourceFiles){let t=await readFile(p,'utf8');if(p.endsWith('.js'))t=t.replace(/(['"])(\.{1,2}\/[^'"\n]+\.js)\1/g,(_,q,url)=>q+url+'?v='+version+q);if(p.endsWith('.html'))t=t.replace(/(src|href)="(\.\/[^"?]+\.(?:js|css))"/g,(_,attr,url)=>`${attr}="${url}?v=${version}"`);await writeFile(path.join('dist',path.relative('src/web',p)),t);}
await writeFile('dist/data/version.json',JSON.stringify({version,built_at:new Date().toISOString()}));
const {validation,...publicConfig}=config;
const googleConfig=JSON.parse(await readFile('config/google.json','utf8'));
let google;try{google=JSON.parse(await readFile('.work/google.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;google={kind:'pending',customer_id:googleConfig.customer_id,campaigns:[],adgroups:[],keywords:[],locations:[],actions:[],keyword_inventory:[],targets:[]};}
validateGoogleSnapshot(google,googleConfig);
await writeFile('dist/data/google-config.json',JSON.stringify(googleConfig));await writeFile('dist/data/google.json',JSON.stringify(google));
await writeFile('dist/data/config.json',JSON.stringify(publicConfig));await writeFile('dist/data/snapshot.json',JSON.stringify(snapshot));await writeFile('dist/.nojekyll','');console.log(`Build ${preview?'de prévia':'de produção'} concluído.`);
