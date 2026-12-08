import {isIsoDate} from './dates.js';
export function validateGoogleSnapshot(snapshot,config) {
 if(snapshot.customer_id!==config.customer_id)throw Error('Conta Google divergente');
 const tables=['campaigns','adgroups','keywords','locations','actions','keyword_inventory','targets'];
 if(tables.some(key=>!Array.isArray(snapshot[key])))throw Error('Dados Google incompletos');
 if(snapshot.kind==='pending')return;
 if(snapshot.kind!=='production'||snapshot.currency!==config.currency||snapshot.timezone!==config.timezone||!Number.isFinite(Date.parse(snapshot.generated_at)))throw Error('Coleta Google inválida');
 const coverage=snapshot.coverage;
 if(!coverage||!isIsoDate(coverage.since)||!isIsoDate(coverage.until)||coverage.since>coverage.until)throw Error('Cobertura Google inválida');
 for(const key of ['campaigns','adgroups','keywords','locations','actions'])for(const row of snapshot[key]){
  if(!isIsoDate(row.date)||row.date<coverage.since||row.date>coverage.until)throw Error('Data Google fora da cobertura');
  for(const field of ['cost_micros','clicks','impressions','conversions'])if(!Number.isFinite(row[field])||row[field]<0)throw Error('Métrica Google inválida');
 }
}
export function googleMetrics(rows) {
 const sum=k=>rows.reduce((n,r)=>n+Number(r[k]||0),0);
 const spend=sum('cost_micros')/1e6, clicks=sum('clicks'), conversions=sum('conversions'), impressions=sum('impressions');
 return {spend,clicks,conversions,impressions,cpa:conversions>0?spend/conversions:null,cpc:clicks>0?spend/clicks:null,ctr:impressions>0?100*clicks/impressions:null,conversionRate:clicks>0?100*conversions/clicks:null};
}
export function googleFilter(rows,state) {
 return rows.filter(r=>(!r.date||(r.date>=state.since&&r.date<=state.until))&&(!state.campaign||r.campaign_id===state.campaign)&&(!state.adgroup||r.ad_group_id===state.adgroup));
}
export function googleGroups(rows,key,name) {
 const groups=new Map();
 for(const r of rows){const id=String(r[key]);if(!groups.has(id))groups.set(id,{id,name:r[name],rows:[],...r});groups.get(id).rows.push(r);}
 return [...groups.values()].map(g=>({...g,metrics:googleMetrics(g.rows)})).sort((a,b)=>b.metrics.spend-a.metrics.spend||a.name.localeCompare(b.name));
}
export function mergeGoogleRows(previous,fresh,since) {
 return [...previous.filter(r=>r.date<since),...fresh];
}
