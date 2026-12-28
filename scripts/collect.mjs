import {follows} from '../src/node/follows.js';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createMetaClient} from '../src/node/meta-client.js';
import {dateInTimeZone,addDays,isIsoDate} from '../src/web/shared/dates.js';
import {mergeRows} from '../src/web/shared/model.js';
const config=JSON.parse(await readFile('config/dashboard.json','utf8'));
const token=process.env.META_ACCESS_TOKEN;
try {
 const client=createMetaClient({token,apiVersion:config.api_version,allowedAccountIds:[config.account_id],maxDelayMs:30000});
 const account=await client.get('act_'+config.account_id,{fields:'id,name,currency,timezone_name,business'});
 if(account.id!=='act_'+config.account_id||account.currency!==config.currency||account.timezone_name!==config.timezone||account.business?.id!==config.business_id)throw Error('Identidade, moeda, fuso ou BM divergente da configuração');
 let previous=null;try{previous=JSON.parse(await readFile('.work/snapshot.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw Error('Snapshot anterior ilegível; nenhuma substituição realizada');}
 const today=dateInTimeZone(new Date(),config.timezone), until=process.env.DATA_UNTIL||today;
 const validPrevious=previous?.metrics_available?.follows===true&&previous?.kind==='production'&&previous.schema_version===2&&previous.account_id===config.account_id&&previous.coverage?.since===config.data_start&&previous.timezone===config.timezone&&Array.isArray(previous.reconciliation?.daily)&&previous.reconciliation.method==='daily-actions-v1';
 const since=validPrevious?[config.data_start,addDays(previous.coverage.until,-config.reprocess_days)].sort().at(-1):config.data_start;
 if(!isIsoDate(until)||until>today||since>until)throw Error('Período de coleta inválido');
 const sets=await client.getAll('act_'+config.account_id+'/adsets',{fields:'id,name,campaign_id,destination_type,optimization_goal',limit:500});
 const bySet=new Map(sets.map(s=>[s.id,s]));const fresh=[],accountDaily=[];let accountCents=0;
 const base={time_increment:1,...config.attribution,limit:500};
 const fields='account_id,date_start,date_stop,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,spend,impressions,inline_link_clicks,actions,instagram_profile_follow';
 const cents=v=>{if(!/^\d+(\.\d+)?$/.test(String(v)))throw Error('Gasto inválido');return Math.round(Number(v)*100);};
 for(let start=since;start<=until;start=addDays(start,config.window_days)){
  const end=[addDays(start,config.window_days-1),until].sort()[0];const time_range={since:start,until:end};
  let raw,total,expected,actual;
  for(let attempt=0;attempt<3;attempt++){
   raw=await client.getAll('act_'+config.account_id+'/insights',{...base,level:'ad',fields,time_range});
   total=await client.getAll('act_'+config.account_id+'/insights',{...base,level:'account',fields:'spend,date_start,impressions,inline_link_clicks,actions,instagram_profile_follow',time_range});
   expected=total.reduce((s,r)=>s+cents(r.spend),0);actual=raw.reduce((s,r)=>s+cents(r.spend),0);
   const closedAds=raw.filter(r=>r.date_start!==today),closedAccount=total.filter(r=>r.date_start!==today);
   const closedDelta=Math.abs(closedAccount.reduce((s,r)=>s+cents(r.spend),0)-closedAds.reduce((s,r)=>s+cents(r.spend),0));
   if(closedDelta<=Math.max(5,closedAds.length))break;
   if(attempt===2)throw Error(`Conciliação de gasto falhou: ${start} a ${end}, conta ${expected} centavos, anúncios ${actual} centavos (${raw.length} linhas)`);
  }accountCents+=expected;
  const actionValue=(r,key)=>Number(r.actions?.find(a=>a.action_type===key)?.value||0);
  const actionKeys=['onsite_conversion.messaging_conversation_started_7d','lead'];
  const matchesActions=()=>total.filter(r=>r.date_start!==today).every(r=>actionKeys.every(key=>actionValue(r,key)===raw.filter(a=>a.date_start===r.date_start).reduce((s,a)=>s+actionValue(a,key),0)));
  if(!matchesActions()){
   // A janela curta pode omitir ações de anúncios sem entrega no intervalo.
   const expanded=await client.getAll('act_'+config.account_id+'/insights',{...base,level:'ad',fields,time_range:{since:config.data_start,until:end}});
   raw=expanded.filter(r=>r.date_start>=start&&r.date_start<=end);
   const closedAds=raw.filter(r=>r.date_start!==today),closedAccount=total.filter(r=>r.date_start!==today);
   const delta=Math.abs(closedAccount.reduce((s,r)=>s+cents(r.spend),0)-closedAds.reduce((s,r)=>s+cents(r.spend),0));
   if(delta>Math.max(5,closedAds.length)||!matchesActions())throw Error(`Conciliação de resultados falhou em ${start} a ${end}; coleta anterior preservada`);
   console.log(`Resultados reconciliados por consulta ampliada: ${start} a ${end}.`);
  }
  for(const t of total){
   const n=raw.filter(r=>r.date_start===t.date_start).reduce((s,r)=>s+follows(r.instagram_profile_follow),0);
   if(t.date_start!==today && n!==follows(t.instagram_profile_follow))throw Error('Divergência de seguidores em '+t.date_start);
  }
  for(const r of total)accountDaily.push({follows:follows(r.instagram_profile_follow),date:r.date_start,spend_cents:cents(r.spend),impressions:Number(r.impressions||0),link_clicks:Number(r.inline_link_clicks||0),conversations:Number(r.actions?.find(a=>a.action_type==='onsite_conversion.messaging_conversation_started_7d')?.value||0),leads:Number(r.actions?.find(a=>a.action_type==='lead')?.value||0)});
  for(const r of raw){
   if(r.account_id!==config.account_id||r.date_start<start||r.date_start>end||r.date_start!==r.date_stop)throw Error('Linha fora do escopo de coleta');
   let adset=bySet.get(r.adset_id);if(!adset){adset=await client.getObject(r.adset_id,'id,account_id,destination_type');if(adset&&adset.account_id!==config.account_id)throw Error('Conjunto de outra conta');bySet.set(r.adset_id,adset||{});}
   if(!Array.isArray(r.actions))r.actions=[];
   const action=key=>Number(r.actions.find(a=>a.action_type===key)?.value||0);
   fresh.push({date:r.date_start,ad_id:r.ad_id,ad_name:r.ad_name,adset_id:r.adset_id,adset_name:r.adset_name,campaign_id:r.campaign_id,campaign_name:r.campaign_name,destination_type:adset?.destination_type||'UNKNOWN',spend_cents:cents(r.spend),impressions:Number(r.impressions||0),link_clicks:Number(r.inline_link_clicks||0),conversations:action('onsite_conversion.messaging_conversation_started_7d'),leads:action('lead'),landing_page_views:action('landing_page_view'),follows:follows(r.instagram_profile_follow)});
  }
 }
 const rows=mergeRows(validPrevious?previous.rows:[],fresh,since,until);
 const snapshot={schema_version:2,kind:'production',account_id:config.account_id,timezone:config.timezone,currency:config.currency,generated_at:new Date().toISOString(),today,coverage:{since:config.data_start,until},metrics_available:{conversations:true,leads:true,landing_page_views:true,follows:true},reconciliation:{method:'daily-actions-v1',since,until,account_cents:accountCents,ad_cents:fresh.reduce((s,r)=>s+r.spend_cents,0),daily:[...(validPrevious?previous.reconciliation.daily.filter(r=>r.date<since||r.date>until):[]),...accountDaily]},api_versions:[...client.effectiveVersions],rows};
 await mkdir('.work',{recursive:true});await writeFile('.work/snapshot.next.json',JSON.stringify(snapshot));await rename('.work/snapshot.next.json','.work/snapshot.json');console.log(`Coleta íntegra: ${rows.length} registros; ${since} a ${until}.`);
}catch(e){console.error(`Coleta interrompida; último snapshot preservado. ${String(e.message).replaceAll(token||'__NO_TOKEN__','[REDACTED]')}`);process.exitCode=1;}
