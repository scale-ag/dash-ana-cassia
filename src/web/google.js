import {h,clear} from './dom.js';
import {checkVersion} from './version.js';
import {VIEWS,csvCell} from './shared/model.js';
import {googleMetrics,googleFilter,googleGroups,validateGoogleSnapshot,googleKeywordRows} from './shared/google-model.js';
import {presetRange,dateInTimeZone,formatDateBR,formatDateTimeBR,weekdayBR,isIsoDate,eachDay} from './shared/dates.js';
import {renderComboChart} from './charts.js';
import {navItem,btn,periodPicker,updatedLabel,step,secTitle,notices,heat,pageFoot} from './ui.js';
const $=id=>document.getElementById(id),money=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n),number=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(n);
let snapshot,config;
const state={preset:'this_month',since:'',until:'',campaign:'',adgroup:'',keyword:'',keywordMode:'period'};
const note=text=>h('p',{class:'note'},text);
const panel=(title,...children)=>h('section',{class:'table-chart-pair google-section'},h('div',{class:'thead-title'},title),...children);
const hint=text=>h('p',{class:'pair-hint'},text);
function range(){Object.assign(state,presetRange(state.preset,dateInTimeZone(new Date(),config.timezone),{...state,dataStart:snapshot.coverage?.since||config.data_start}));}
function update(){history.replaceState(null,'','#'+new URLSearchParams(Object.entries(state).filter(([k])=>['preset','since','until','campaign','adgroup','keyword','keywordMode'].includes(k))));render();}
function select(label,values,value,fn){return h('label',{class:'field'},h('span',null,label),h('select',{class:'select','aria-label':label,onChange:e=>fn(e.target.value)},...values.map(([v,l])=>h('option',{value:v,selected:v===value},l))));}
function dataTable(label,rows,total,{heatmap=false,maxHeight='tbl-normal'}={}){
 const headers=[label,'Gasto','Cliques','CPC','Conversões','CPA','Impressões','CTR','Taxa de conversão'];
 const maxSpend=heatmap?Math.max(0,...rows.map(r=>r.metrics.spend||0)):0,maxConv=heatmap?Math.max(0,...rows.map(r=>r.metrics.conversions||0)):0;
 const tr=(name,m,isTotal=false)=>{const styles=heatmap&&!isTotal?[heat(m.spend,maxSpend,'--heat-gasto'),undefined,undefined,heat(m.conversions,maxConv,'--heat-conv')]:[];return h('tr',null,h(isTotal?'td':'th',{scope:isTotal?undefined:'row',class:'dim'},name),...[money(m.spend),number(m.clicks),money(m.cpc),number(m.conversions),money(m.cpa),number(m.impressions),m.ctr===null?'—':number(m.ctr)+'%',m.conversionRate===null?'—':number(m.conversionRate)+'%'].map((v,i)=>h('td',{class:'num',style:styles[i]},v)));};
 return h('div',{class:'tbl-wrap '+maxHeight},h('table',{class:'dt ana-dt'},h('thead',null,h('tr',null,...headers.map((t,i)=>h('th',{scope:'col',class:i?'num':'dim'},t)))),h('tbody',null,...rows.map(r=>tr(r.name,r.metrics))),total?h('tfoot',null,tr('Total do recorte',total,true)):null));
}
function render(){
 const pending=snapshot.kind!=='production';
 // Filtros dependentes valem só para o período: campanha/grupo sem dados no recorte são limpos (mesma regra da Meta).
 const inPeriod=r=>r.date>=state.since&&r.date<=state.until;
 const periodCampaigns=snapshot.campaigns.filter(inPeriod),periodGroups=snapshot.adgroups.filter(inPeriod);
 if(state.campaign&&!periodCampaigns.some(r=>r.campaign_id===state.campaign)){state.campaign='';state.adgroup='';}
 if(state.adgroup&&!periodGroups.some(r=>r.ad_group_id===state.adgroup&&(!state.campaign||r.campaign_id===state.campaign)))state.adgroup='';
 const nav=clear($('tabs'));for(const [key,view] of Object.entries(VIEWS))nav.append(navItem(key,view.label,false,{href:'./#'+new URLSearchParams({view:key,preset:state.preset,since:state.since,until:state.until})}));nav.append(navItem('google','Google Ads',true,{href:'./google.html'}));
 $('account').textContent=config.account_name+' · '+config.customer_id.replace(/(\d{3})(\d{3})(\d{4})/,'$1-$2-$3');
 const bar=clear($('topbar'));
 bar.append(h('button',{type:'button',class:'ham','aria-label':'Abrir menu',onClick:()=>document.body.classList.toggle('nav-open')},'☰'),h('h1',{class:'ptitle'},'Google Ads'),h('span',{class:'sep'}));
 bar.append(periodPicker({preset:state.preset,since:state.since,until:state.until,min:snapshot.coverage?.since,max:dateInTimeZone(new Date(),config.timezone),onPreset:v=>{state.preset=v;range();update();},onCustom:(since,until)=>{if(!isIsoDate(since)||!isIsoDate(until))return;state.preset='custom';state.since=since<=until?since:until;state.until=since<=until?until:since;update();}}));
 bar.append(btn('Remover filtros',()=>{Object.assign(state,{preset:'this_month',campaign:'',adgroup:'',keyword:'',keywordMode:'period'});range();update();}),h('span',{class:'sep'}),btn('◐ Tema',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';render();}),h('span',{class:'spacer'}),updatedLabel('Última coleta Google:',snapshot.generated_at?formatDateTimeBR(snapshot.generated_at)+' (Brasília)':'aguardando conexão'),btn('↻ Atualizar dados',()=>load(true),'primary'));
 const filters=clear($('filters'));
 const campaigns=[...new Map(periodCampaigns.map(r=>[r.campaign_id,r.campaign_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
 filters.append(select('Campanha',[['','Todas'],...campaigns],state.campaign,v=>{state.campaign=v;state.adgroup='';update();}));
 const groups=[...new Map(periodGroups.filter(r=>!state.campaign||r.campaign_id===state.campaign).map(r=>[r.ad_group_id,r.ad_group_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
 filters.append(select('Grupo',[['','Todos'],...groups],state.adgroup,v=>{state.adgroup=v;update();}),btn('↓ Exportar CSV',exportCsv));
 const messages=[];if(pending)messages.push('Google Ads: integração em configuração. Nenhum número estimado é exibido.');
 if(!pending&&(state.since<snapshot.coverage.since||state.until>snapshot.coverage.until))messages.push(`Cobertura Google: ${formatDateBR(snapshot.coverage.since)} a ${formatDateBR(snapshot.coverage.until)}. Dias fora da cobertura não são tratados como zero.`);
 if(snapshot.generated_at&&Date.now()-new Date(snapshot.generated_at)>30*60000)messages.push('Coleta Google desatualizada; exibindo a última versão íntegra.');
 if(state.until>=dateInTimeZone(new Date(),config.timezone))messages.push('Hoje é parcial.');
 notices($('banner'),messages);
 const main=clear($('main'));
 const foot=()=>pageFoot('Atualizado automaticamente a cada ~10 min via GitHub Actions + cron-job.org. Somente leitura do Google Ads. Agência Scale.');
 if(pending){main.append(secTitle('Google Ads'),h('div',{class:'card empty-panel'},h('h3',null,'Google Ads em configuração'),h('p',null,'Acesso à conta 637-237-7933 já identificado. Os dados aparecerão após a validação da coleta automática.')),foot());return;}
 if(state.until<snapshot.coverage.since||state.since>snapshot.coverage.until){main.append(secTitle('Google Ads'),h('div',{class:'card empty-panel'},h('h3',null,'Período sem coleta'),h('p',null,'Selecione datas dentro da cobertura disponível. Ausência de coleta não significa gasto ou resultado zero.')),foot());return;}
 const selected=googleFilter(state.adgroup?snapshot.adgroups:snapshot.campaigns,state),m=googleMetrics(selected);
 const pct=n=>n===null?'—':number(n)+'%';
 main.append(secTitle('Funil do Google Ads & evolução diária'));
 const cards=h('div',{class:'card funnel-card'},h('div',{class:'funnel'},
  step('Gasto total',money(m.spend),'hl-gasto',[['Impressões',number(m.impressions)]]),
  step('Cliques no anúncio',number(m.clicks),'',[['CTR',pct(m.ctr)]]),
  step('CPC',money(m.cpc)),
  step('Conversões',number(m.conversions),'hl-conv',[['Taxa de conv.',pct(m.conversionRate)]]),
  step('CPA · custo por conversão',money(m.cpa))),
  note('Valores do Google Ads, sem o fator de imposto da Meta. Conversões registradas no Google não equivalem a consultas realizadas.'),note('Fuso dos dias: '+config.timezone));
 const points=eachDay(state.since,state.until).map(date=>({date,covered:date>=snapshot.coverage.since&&date<=snapshot.coverage.until,partial:date===snapshot.today,values:{...googleMetrics(selected.filter(r=>r.date===date))}}));
 const chart=h('div',{class:'chart-host'});
 const evolution=h('div',{class:'panel'},h('div',{class:'panel-chart'},h('h3',null,'Evolução diária'),h('p',{class:'hint'},'Conversões (barra) · Gasto (linha vermelha) · CPA (linha)'),chart),dataTable('Data',points.filter(p=>p.covered).reverse().map(p=>({name:formatDateBR(p.date)+' · '+weekdayBR(p.date)+(p.partial?' *':''),metrics:p.values})),m,{heatmap:true,maxHeight:'tbl-daily'}),note('Heatmap por coluna (Gasto · Conversões) · último dia no topo · * dia parcial. Valores em R$.'));
 main.append(h('div',{class:'grid funnel-grid'},cards,evolution));
 renderComboChart(chart,{points,bars:[{key:'conversions',label:'Conversões',color:'--chart-conv'}],lines:[{key:'spend',label:'Gasto',color:'--chart-gasto'},{key:'cpa',label:'CPA',color:'--chart-cost'}],countFormat:number,moneyFormat:money,countAxis:number,moneyAxis:number,title:'Google Ads por dia',countTitle:'Conversões'});
 main.append(secTitle('Campanhas & grupos de anúncios'));
 const campaignGroups=googleGroups(selected,'campaign_id','campaign_name');
 main.append(panel('Campanhas',hint('Inclui Performance Max.'),dataTable('Campanha',campaignGroups,m)));
 const groupRows=googleFilter(snapshot.adgroups,state),grouped=googleGroups(groupRows,'ad_group_id','ad_group_name');
 main.append(panel('Grupos de anúncios',hint('Este detalhamento inclui somente campanhas com grupos de anúncios. Performance Max usa grupos de recursos; seus resultados completos estão na tabela Campanhas e nos indicadores acima.'),dataTable('Campanha · grupo',grouped.map(g=>({...g,name:g.campaign_name+' · '+g.name})),googleMetrics(groupRows))));
 main.append(secTitle('Palavras-chave'));
 const keywordControls=h('div',{class:'google-keyword-filters'},select('Exibir',[['period','Com veiculação no período'],['active','Ativas atualmente'],['all','Todo o inventário e histórico']],state.keywordMode,v=>{state.keywordMode=v;update();}),h('form',{class:'kw-search',onSubmit:e=>{e.preventDefault();state.keyword=e.target.elements.keyword.value.trim();update();}},h('input',{type:'search',name:'keyword',class:'select','aria-label':'Buscar palavra-chave',placeholder:'🔍 Buscar palavra-chave',value:state.keyword}),h('button',{type:'submit',class:'btn'},'Buscar')));
 const inventory=googleKeywordRows(snapshot,state);
 const match={EXACT:'Exata',PHRASE:'Frase',BROAD:'Ampla'},status={ENABLED:'Ativa',PAUSED:'Pausada',REMOVED:'Removida'};
 const keywordDisplay=inventory.map(r=>({name:`${r.keyword} · ${match[r.match_type]||r.match_type} · ${status[r.status]||r.status} · ${r.ad_group_name}`,metrics:r.metrics})).sort((a,b)=>b.metrics.spend-a.metrics.spend||a.name.localeCompare(b.name));
 main.append(panel('Palavras-chave cadastradas',keywordControls,hint(`${inventory.length} palavras-chave no filtro. “Com veiculação” inclui palavras pausadas ou removidas que tiveram dados nas datas selecionadas. Status indica a configuração consultada. Palavras-chave não são os termos pesquisados.`),dataTable('Palavra-chave · correspondência · status · grupo',keywordDisplay,googleMetrics(googleFilter(snapshot.keywords,state).filter(r=>inventory.some(k=>k.keyword_key===r.keyword_key))),{maxHeight:'tbl-double'})));
 main.append(secTitle('Geografia & conversões'));
 const locationState={...state,adgroup:''};const locationData=googleFilter(snapshot.locations,locationState);
 main.append(panel('📍 Locais alcançados · presença do usuário',hint('Desempenho por presença informada pelo Google. Respeita período e campanha; não é segmentado por grupo. Localizações sem detalhamento e regras de privacidade podem impedir que a soma coincida com o total da conta.'),dataTable('Local',googleGroups(locationData,'location_id','location'))));
 const targetRows=snapshot.targets.filter(r=>state.campaign?r.campaign_id===state.campaign:r.campaign_status==='ENABLED');
 const targetText=r=>r.name||(r.proximity?`Raio de ${r.proximity.radius} ${r.proximity.radiusUnits==='KILOMETERS'?'km':'milhas'} em ${Number(r.proximity.geoPoint?.latitudeInMicroDegrees)/1e6}, ${Number(r.proximity.geoPoint?.longitudeInMicroDegrees)/1e6}`:'Local sem descrição');
 const actionData=googleFilter(snapshot.actions,{...state,adgroup:''});const actionGroups=googleGroups(actionData,'action_id','action_name');
 main.append(h('div',{class:'duo'},
  panel('🎯 Segmentação geográfica atual',hint('Configuração atual, independente das datas. Sem campanha selecionada, são exibidas somente as campanhas ativas. Inclui cidades, raios e exclusões.'),h('ul',{class:'clean-list'},...targetRows.map(r=>h('li',null,h('span',{class:'pill '+(r.negative?'pill-bad':'pill-ok')},r.negative?'Excluído':'Segmentado'),h('span',{class:'li-main'},targetText(r)),h('span',{class:'li-sub'},r.campaign_name))))),
  panel('✅ Ações que compõem as conversões',hint('Coluna Conversões, respeitando as metas usadas nas campanhas. Sem somar Todas as conversões. Detalhamento por período e campanha.'),h('ul',{class:'clean-list'},...actionGroups.map(a=>h('li',null,h('span',{class:'li-main'},a.name),h('b',{class:'li-val'},number(a.metrics.conversions))))))));
 main.append(foot());
}
function exportCsv(){const rows=googleFilter(state.adgroup?snapshot.adgroups:snapshot.campaigns,state);const data=[['Data','ID campanha','Campanha','ID grupo','Grupo','Gasto','Cliques','Conversões','CPA','CPC','Impressões'],...rows.map(r=>{const m=googleMetrics([r]);return[r.date,r.campaign_id,r.campaign_name,r.ad_group_id,r.ad_group_name,m.spend,m.clicks,m.conversions,m.cpa,m.cpc,m.impressions];})];const url=URL.createObjectURL(new Blob(['\uFEFF'+data.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));h('a',{href:url,download:`ana-google-${state.since}-${state.until}.csv`}).click();URL.revokeObjectURL(url);}
function readHash(){Object.assign(state,{preset:'this_month',since:'',until:'',campaign:'',adgroup:'',keyword:'',keywordMode:'period'});const q=new URLSearchParams(location.hash.slice(1));for(const key of ['preset','since','until','campaign','adgroup','keyword','keywordMode'])if(q.has(key))state[key]=q.get(key);if(!['period','active','all'].includes(state.keywordMode))state.keywordMode='period';if(!['today','yesterday','rolling_3','rolling_7','rolling_14','rolling_30','last_7_complete','month_to_yesterday','this_month','previous_month','all','custom'].includes(state.preset))state.preset='this_month';if(state.preset==='custom'&&(!isIsoDate(state.since)||!isIsoDate(state.until)||state.since>state.until))state.preset='this_month';range();}
async function load(refresh=false){try{if(refresh&&await checkVersion())return;const json=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error('Dados Google indisponíveis');return r.json();};const [c,s]=await Promise.all([json('./data/google-config.json'),json('./data/google.json')]);validateGoogleSnapshot(s,c);config=c;snapshot=s;if(!refresh)readHash();if(refresh&&state.preset!=='custom')range();render();}catch(e){$('banner').textContent=snapshot?'Não foi possível atualizar o Google. A última visualização foi preservada.':e.message;}}
// Link compartilhado, voltar/avançar do navegador: relê período e filtros do endereço.
window.addEventListener('hashchange',()=>{if(!config)return;readHash();render();});
load();setInterval(()=>load(true),600000);
