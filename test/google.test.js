import test from 'node:test';import assert from 'node:assert/strict';
import {googleMetrics,googleFilter,googleGroups,mergeGoogleRows} from '../src/web/shared/google-model.js';
import {createGoogleClient} from '../src/node/google-client.js';
import {validateGoogleSnapshot} from '../src/web/shared/google-model.js';
test('Google rejeita conta errada e coleta incompleta antes de trocar o painel',()=>{
 const config={customer_id:'6372377933',currency:'BRL',timezone:'America/Sao_Paulo'};
 const s={...config,kind:'production',generated_at:'2026-12-08T09:00:00Z',coverage:{since:'2026-12-01',until:'2026-12-06'},campaigns:[],adgroups:[],keywords:[],locations:[],actions:[],keyword_inventory:[],targets:[]};
 assert.doesNotThrow(()=>validateGoogleSnapshot(s,config));
 assert.throws(()=>validateGoogleSnapshot({...s,customer_id:'9999999999'},config));
 assert.throws(()=>validateGoogleSnapshot({...s,keywords:undefined},config));
 assert.throws(()=>validateGoogleSnapshot({...s,generated_at:'inválido'},config));
 assert.throws(()=>validateGoogleSnapshot({...s,campaigns:[{date:'2026-12-07'}]},config));
});
const row={date:'2026-12-01',campaign_id:'123',campaign_name:'Campanha',ad_group_id:'456',ad_group_name:'Grupo',cost_micros:100000000,clicks:20,impressions:200,conversions:2.5};
test('Google preserva conversões fracionárias e não recebe imposto da Meta',()=>{const m=googleMetrics([row,{...row,cost_micros:50000000,conversions:1.5}]);assert.equal(m.spend,150);assert.equal(m.conversions,4);assert.equal(m.cpa,37.5);assert.equal(m.cpc,3.75);assert.equal(googleMetrics([]).cpa,null);});
test('Google filtra campanha, grupo e período sem incluir outra fonte',()=>{assert.equal(googleFilter([row],{since:'2026-12-01',until:'2026-12-06',campaign:'999'}).length,0);assert.equal(googleFilter([row],{since:'2026-12-01',until:'2026-12-06',adgroup:'456'}).length,1);assert.equal(googleGroups([row,row],'ad_group_id','ad_group_name')[0].metrics.clicks,40);});
test('Google reprocessa janela sem duplicar linhas',()=>{assert.equal(mergeGoogleRows([row],[row],'2026-12-01').length,1);});
test('cliente Google limita conta, somente SELECT, token no cabeçalho e paginação',async()=>{const requests=[];const query=createGoogleClient({accessToken:'sensitive-token',customerId:'6372377933',fetcher:async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>requests.length===1?{results:[{id:1}],nextPageToken:'next'}:{results:[{id:2}]}};}});assert.equal((await query('SELECT customer.id FROM customer')).length,2);assert.ok(requests.every(r=>r.url.includes('/customers/6372377933/')));assert.ok(requests.every(r=>!r.url.includes('sensitive-token')&&!r.options.body.includes('sensitive-token')));await assert.rejects(query('DELETE FROM campaign'));});
