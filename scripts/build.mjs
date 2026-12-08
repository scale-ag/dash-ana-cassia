import {readFile,writeFile,cp,mkdir} from 'node:fs/promises';
import {validateGoogleSnapshot} from '../src/web/shared/google-model.js';
const preview=process.argv.includes('--preview');
const config=JSON.parse(await readFile('config/dashboard.json','utf8'));
let snapshot;try{snapshot=JSON.parse(await readFile('.work/snapshot.json','utf8'));}catch(e){if(!preview)throw Error('Coleta real obrigatória para build de produção');snapshot={schema_version:1,kind:'pending',account_id:config.account_id,timezone:config.timezone,generated_at:null,today:null,coverage:{since:config.data_start,until:config.data_start},rows:[]};}
if(!preview&&snapshot.kind!=='production')throw Error('Prévia não pode ser publicada como produção');
if(snapshot.account_id!==config.account_id)throw Error('Conta incorreta no snapshot');
await mkdir('dist/data',{recursive:true});await cp('src/web','dist',{recursive:true});
const {validation,...publicConfig}=config;
const googleConfig=JSON.parse(await readFile('config/google.json','utf8'));
let google;try{google=JSON.parse(await readFile('.work/google.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;google={kind:'pending',customer_id:googleConfig.customer_id,campaigns:[],adgroups:[],keywords:[],locations:[],actions:[],keyword_inventory:[],targets:[]};}
validateGoogleSnapshot(google,googleConfig);
await writeFile('dist/data/google-config.json',JSON.stringify(googleConfig));await writeFile('dist/data/google.json',JSON.stringify(google));
await writeFile('dist/data/config.json',JSON.stringify(publicConfig));await writeFile('dist/data/snapshot.json',JSON.stringify(snapshot));await writeFile('dist/.nojekyll','');console.log(`Build ${preview?'de prévia':'de produção'} concluído.`);
