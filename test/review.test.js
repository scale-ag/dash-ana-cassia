import test from 'node:test';
import assert from 'node:assert/strict';
import {presetRange} from '../src/web/shared/dates.js';
import {filterRows} from '../src/web/shared/model.js';
import {reconcileFilters,detailedMetrics,chartMetric} from '../src/web/shared/review-model.js';
import {googleKeywordRows,validateGoogleSnapshot} from '../src/web/shared/google-model.js';
const w={date:'2026-11-15',campaign_id:'1',adset_id:'2',ad_id:'3',region:'Alagoas',funnel:'whatsapp',spend_cents:10000,conversations:5,leads:3,link_clicks:20,impressions:1000,landing_page_views:0,destination_type:'WHATSAPP'};
const l={...w,campaign_id:'4',adset_id:'5',ad_id:'6',funnel:'leads',spend_cents:5000,conversations:2,leads:2,link_clicks:10,landing_page_views:5,destination_type:'WEBSITE'};
const state={view:'alagoas',since:'2026-11-01',until:'2026-11-30',region:'',funnel:'',campaign:'',adset:'',ad:''};
test('mês anterior inclui novembro inteiro e atravessa ano e fevereiro bissexto',()=>{
 assert.deepEqual([presetRange('previous_month','2026-12-08').since,presetRange('previous_month','2026-12-08').until],['2026-11-01','2026-11-30']);
 assert.equal(presetRange('previous_month','2027-01-01').since,'2026-12-01');
 assert.equal(presetRange('previous_month','2024-03-01').until,'2024-02-29');
});
test('filtro oculto inválido não deixa o mês vazio com seletor em Todos',()=>{
 const s=reconcileFilters([w,l],{...state,campaign:'999',adset:'8',ad:'9'});assert.equal(s.campaign,'');assert.equal(s.adset,'');assert.equal(s.ad,'');assert.equal(filterRows([w,l],s).length,2);
});
test('filtros válidos são preservados ao trocar período',()=>{
 const s=reconcileFilters([w,l],{...state,campaign:'1',adset:'2',ad:'3'});assert.equal(s.campaign,'1');assert.equal(filterRows([w,l],s).length,1);
});
test('funil restringe todos os dados sem misturar resultados secundários',()=>{
 assert.equal(filterRows([w,l],{...state,funnel:'leads'}).length,1);
 const m=detailedMetrics([w,l],{factor:1});assert.equal(m.funnels.whatsapp.results,5);assert.equal(m.funnels.leads.results,2);assert.equal(m.funnels.whatsapp.cost,20);assert.equal(m.funnels.leads.cost,25);
});
test('imposto afeta somente custos e taxas de página usam fonte conhecida',()=>{
 const m=detailedMetrics([w,l],{factor:1.1385});assert.equal(m.spend,170.775);assert.equal(m.funnels.leads.cost,28.462500000000002);assert.equal(m.funnels.whatsapp.rate,25);assert.equal(m.leadPageRate,40);assert.equal(m.landingViews,5);
 assert.equal(detailedMetrics([{...l,landing_page_views:undefined}]).landingViews,null);
});
test('gráfico de recorte misto prioriza resultado e permite troca explícita',()=>{assert.equal(chartMetric([w,l]),'whatsapp');assert.equal(chartMetric([w,l],'leads'),'leads');assert.equal(chartMetric([{...w,funnel:'trafego'}]),'traffic');});
test('Google histórico inclui palavra removida e modo atual só inclui ativas',()=>{
 const base={date:'2026-11-15',campaign_id:'1',ad_group_id:'2',ad_group_name:'Grupo',keyword_key:'2:3',keyword:'pediatra',status:'REMOVED',campaign_status:'ENABLED',ad_group_status:'ENABLED',cost_micros:10000000,clicks:5,impressions:50,conversions:1};
 const snap={keywords:[base],keyword_inventory:[{...base,date:undefined,keyword_key:'2:4',status:'ENABLED',keyword:'consulta'}]};
 assert.equal(googleKeywordRows(snap,{...state,keywordMode:'period'})[0].keyword,'pediatra');
 assert.equal(googleKeywordRows(snap,{...state,keywordMode:'active'})[0].keyword,'consulta');
 assert.equal(googleKeywordRows(snap,{...state,keywordMode:'period',keyword:' pediatra '}).length,1);
});
test('Google rejeita duplicação de campanha por dia',()=>{
 const c={customer_id:'1',timezone:'America/Maceio',currency:'BRL'},r={date:'2026-11-01',campaign_id:'1',cost_micros:0,clicks:0,impressions:1,conversions:0};
 const s={...c,kind:'production',generated_at:'2026-12-08T10:00:00Z',coverage:{since:'2026-11-01',until:'2026-12-08'},campaigns:[r,r],adgroups:[],keywords:[],locations:[],actions:[],targets:[],keyword_inventory:[]};assert.throws(()=>validateGoogleSnapshot(s,c),/duplicado/);
});
