import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createGoogleClient} from '../src/node/google-client.js';
import {dateInTimeZone,addDays} from '../src/web/shared/dates.js';
import {mergeGoogleRows,validateGoogleSnapshot} from '../src/web/shared/google-model.js';
const config=JSON.parse(await readFile('config/google.json','utf8'));
const output='.work/google.json';
try{
 if(!process.env.GOOGLE_ADS_OAUTH)throw Error('Autorização Google Ads ainda não configurada');
 const auth=JSON.parse(process.env.GOOGLE_ADS_OAUTH);
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:auth.client_id,client_secret:auth.client_secret,refresh_token:auth.refresh_token,grant_type:'refresh_token'}),signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Falha ao renovar autorização Google: HTTP '+response.status);
 const {access_token}=await response.json();
 const query=createGoogleClient({accessToken:access_token,customerId:config.customer_id,version:config.api_version,loginCustomerId:process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID});
 const identity=(await query('SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone FROM customer'))[0]?.customer;
 if(String(identity?.id)!==config.customer_id||identity.currencyCode!==config.currency||identity.timeZone!==config.timezone)throw Error('Identidade, moeda ou fuso Google divergente');
 let previous=null;try{previous=JSON.parse(await readFile(output,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(previous&&previous.customer_id!==config.customer_id)throw Error('Snapshot Google de outra conta');
 const validPrevious=previous?.kind==='production'&&previous.coverage?.since===config.data_start&&previous.timezone===config.timezone&&previous.currency===config.currency;
 const today=dateInTimeZone(new Date(),config.timezone),since=validPrevious?[config.data_start,addDays(previous.coverage.until,-config.reprocess_days)].sort().at(-1):config.data_start,until=today;
 const period=`segments.date BETWEEN '${since}' AND '${until}'`;
 const mf='metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions';
 const cf='campaign.id, campaign.name, campaign.status';
 const gf='ad_group.id, ad_group.name, ad_group.status';
 const normalize=r=>({date:r.segments?.date,campaign_id:String(r.campaign?.id||''),campaign_name:r.campaign?.name||'',campaign_status:r.campaign?.status||'',ad_group_id:String(r.adGroup?.id||''),ad_group_name:r.adGroup?.name||'',ad_group_status:r.adGroup?.status||'',cost_micros:Number(r.metrics?.costMicros||0),clicks:Number(r.metrics?.clicks||0),impressions:Number(r.metrics?.impressions||0),conversions:Number(r.metrics?.conversions||0)});
 const campaignRows=await query(`SELECT segments.date, ${cf}, ${mf} FROM campaign WHERE ${period}`);
 const accountRows=await query(`SELECT segments.date, ${mf} FROM customer WHERE ${period}`);
 for(const field of ['costMicros','clicks','impressions','conversions']){
  const sum=rows=>rows.reduce((total,r)=>total+Number(r.metrics?.[field]||0),0);
  const difference=Math.abs(sum(accountRows)-sum(campaignRows));
  if(difference>(field==='costMicros'?10000:0.01))throw Error('Conciliação Google divergente: '+field);
 }
 const adgroupRows=await query(`SELECT segments.date, ${cf}, ${gf}, ${mf} FROM ad_group WHERE ${period}`);
 const keywordRows=await query(`SELECT segments.date, ${cf}, ${gf}, ad_group_criterion.criterion_id, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status, ${mf} FROM keyword_view WHERE ${period}`);
 const keywordInventory=await query(`SELECT ${cf}, ${gf}, ad_group_criterion.criterion_id, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status FROM ad_group_criterion WHERE ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`);
 const geoRows=await query(`SELECT segments.date, ${cf}, geographic_view.country_criterion_id, geographic_view.location_type, segments.geo_target_city, ${mf} FROM geographic_view WHERE ${period} AND geographic_view.location_type = 'LOCATION_OF_PRESENCE'`);
 const targets=await query(`SELECT ${cf}, campaign_criterion.criterion_id, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.location.geo_target_constant, campaign_criterion.proximity.radius, campaign_criterion.proximity.radius_units, campaign_criterion.proximity.geo_point.latitude_in_micro_degrees, campaign_criterion.proximity.geo_point.longitude_in_micro_degrees FROM campaign_criterion WHERE campaign_criterion.type IN ('LOCATION','PROXIMITY') AND campaign_criterion.status != 'REMOVED'`);
 const actions=await query(`SELECT segments.date, ${cf}, segments.conversion_action, segments.conversion_action_name, metrics.conversions FROM campaign WHERE ${period}`);
 const conversionSettings=await query('SELECT conversion_action.id, conversion_action.name, conversion_action.status, conversion_action.type, conversion_action.category, conversion_action.primary_for_goal, conversion_action.counting_type FROM conversion_action');
 const resources=[...new Set([...geoRows.map(r=>r.segments?.geoTargetCity),...targets.map(r=>r.campaignCriterion?.location?.geoTargetConstant)].filter(r=>/^geoTargetConstants\/\d+$/.test(r)))];
 const geoNames={};for(let i=0;i<resources.length;i+=100){const names=await query(`SELECT geo_target_constant.resource_name, geo_target_constant.canonical_name FROM geo_target_constant WHERE geo_target_constant.resource_name IN (${resources.slice(i,i+100).map(x=>`'${x}'`).join(',')})`);for(const r of names)geoNames[r.geoTargetConstant.resourceName]=r.geoTargetConstant.canonicalName;}
 const keyword=r=>({...normalize(r),keyword_id:String(r.adGroupCriterion.criterionId),keyword_key:`${r.adGroup.id}:${r.adGroupCriterion.criterionId}`,keyword:r.adGroupCriterion.keyword.text,match_type:r.adGroupCriterion.keyword.matchType,status:r.adGroupCriterion.status});
 const fresh={campaigns:campaignRows.map(normalize),adgroups:adgroupRows.map(normalize),keywords:keywordRows.map(keyword),locations:geoRows.map(r=>({...normalize(r),location_id:r.segments?.geoTargetCity||`country:${r.geographicView.countryCriterionId}`,location:geoNames[r.segments?.geoTargetCity]||'Local não detalhado',location_type:r.geographicView.locationType})),actions:actions.map(r=>({...normalize(r),action_id:r.segments.conversionAction,action_name:r.segments.conversionActionName}))};
 const snapshot={kind:'production',schema_version:1,customer_id:config.customer_id,account_name:identity.descriptiveName,timezone:identity.timeZone,currency:identity.currencyCode,generated_at:new Date().toISOString(),today,coverage:{since:config.data_start,until},api_version:config.api_version,keyword_inventory:keywordInventory.map(keyword),targets:targets.map(r=>({...normalize(r),id:String(r.campaignCriterion.criterionId),negative:r.campaignCriterion.negative||false,type:r.campaignCriterion.type,name:geoNames[r.campaignCriterion.location?.geoTargetConstant]||'',proximity:r.campaignCriterion.proximity||null})),conversion_settings:conversionSettings.map(r=>r.conversionAction)};
 for(const [key,data]of Object.entries(fresh))snapshot[key]=mergeGoogleRows(validPrevious?previous[key]||[]:[],data,since);
 validateGoogleSnapshot(snapshot,config);
 for(const key of ['campaigns','adgroups','keywords','locations'])for(const row of snapshot[key])for(const m of ['cost_micros','clicks','impressions','conversions'])if(!Number.isFinite(row[m])||row[m]<0)throw Error('Métrica Google inválida');
 await mkdir('.work',{recursive:true});await writeFile(output+'.next',JSON.stringify(snapshot));await rename(output+'.next',output);console.log(`Google Ads: ${snapshot.campaigns.length} registros campanha/dia, conta ${config.customer_id}, ${since} a ${until}.`);
}catch(e){console.error('Google: última coleta preservada. '+String(e.message).replace(/ya29\.[\w.-]+|GOCSPX-[\w-]+|1\/\/[\w-]+/g,'[REDACTED]'));process.exitCode=1;}
