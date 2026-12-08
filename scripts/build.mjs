import {readFile,writeFile,cp,mkdir} from 'node:fs/promises';
const preview=process.argv.includes('--preview');
const config=JSON.parse(await readFile('config/dashboard.json','utf8'));
let snapshot;try{snapshot=JSON.parse(await readFile('.work/snapshot.json','utf8'));}catch(e){if(!preview)throw Error('Coleta real obrigatória para build de produção');snapshot={schema_version:1,kind:'pending',account_id:config.account_id,timezone:config.timezone,generated_at:null,today:null,coverage:{since:config.data_start,until:config.data_start},rows:[]};}
if(!preview&&snapshot.kind!=='production')throw Error('Prévia não pode ser publicada como produção');
if(snapshot.account_id!==config.account_id)throw Error('Conta incorreta no snapshot');
await mkdir('dist/data',{recursive:true});await cp('src/web','dist',{recursive:true});
const {validation,...publicConfig}=config;
await writeFile('dist/data/config.json',JSON.stringify(publicConfig));await writeFile('dist/data/snapshot.json',JSON.stringify(snapshot));await writeFile('dist/.nojekyll','');console.log(`Build ${preview?'de prévia':'de produção'} concluído.`);
