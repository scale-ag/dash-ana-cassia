import {mkdir,writeFile} from 'node:fs/promises';
const url='https://scale-ag.github.io/dash-ana-cassia/data/snapshot.json';
const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
if(r.status===404){console.log('Primeira publicação: carga histórica completa.');}else{
 if(!r.ok)throw Error('Falha ao recuperar última coleta; publicação interrompida');
 const s=await r.json();if(s.kind!=='production'||s.account_id!=='556723044427236')throw Error('Base incremental incompatível');
 await mkdir('.work',{recursive:true});await writeFile('.work/snapshot.json',JSON.stringify(s));
}
const gr=await fetch('https://scale-ag.github.io/dash-ana-cassia/data/google.json',{redirect:'error',signal:AbortSignal.timeout(30000)});
if(gr.ok){const google=await gr.json();if(google.customer_id!=='6372377933')throw Error('Base Google de outra conta');if(google.kind==='production'){await mkdir('.work',{recursive:true});await writeFile('.work/google.json',JSON.stringify(google));}}
else if(gr.status!==404)throw Error('Não foi possível preservar a última coleta Google');
