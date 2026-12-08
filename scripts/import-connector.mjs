import {readFile,writeFile} from 'node:fs/promises';
const config=JSON.parse(await readFile('config/dashboard.json','utf8'));
const raw=JSON.parse(await readFile('.work/connector-dec01-06.json','utf8'));
if(raw.pagination?.next_cursor)throw Error('Prévia incompleta: falta paginação');
const meta=JSON.parse(JSON.parse(await readFile('.work/adsets-inspection.json','utf8')).ad_entities),bySet=new Map(meta.map(x=>[x.id,x]));
const rows=JSON.parse(raw.ad_entities).map(r=>({date:r.date_start,ad_id:r.id,ad_name:r.name,adset_id:r.adset_id,adset_name:r.adset_name,campaign_id:r.campaign_id,campaign_name:r.campaign_name,destination_type:bySet.get(r.adset_id)?.destination_type||'UNKNOWN',spend_cents:Math.round(Number(r.amount_spent?.value||0)*100),impressions:Number(r.impressions||0),link_clicks:Number(r.link_click||0),conversations:Number(r['actions:onsite_conversion.messaging_conversation_started_7d']||0),leads:Number(r.lead||0),follows:r.instagram_profile_follow_v2==null?0:Number(r.instagram_profile_follow_v2)}));
await writeFile('.work/snapshot.json',JSON.stringify({schema_version:1,kind:'connector-preview',source:'Meta Ads Oficial; consulta anúncio/dia com gasto positivo',account_id:config.account_id,timezone:config.timezone,currency:'BRL',generated_at:new Date().toISOString(),today:'2026-12-07',coverage:{since:'2026-12-01',until:'2026-12-06'},metrics_available:{conversations:true,leads:true,follows:true},rows}));
console.log(`Prévia real: ${rows.length} linhas. Não apta para publicação de produção.`);
