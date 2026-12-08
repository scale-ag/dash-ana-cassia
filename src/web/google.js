import {h,clear} from './dom.js';
import {VIEWS,csvCell} from './shared/model.js';
import {googleMetrics,googleFilter,googleGroups,validateGoogleSnapshot} from './shared/google-model.js';
import {presetRange,dateInTimeZone,formatDateBR,formatDateTimeBR,isIsoDate,eachDay} from './shared/dates.js';
import {renderComboChart} from './charts.js';
const $=id=>document.getElementById(id),money=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n),number=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(n);
let snapshot,config;
const state={preset:'this_month',since:'',until:'',campaign:'',adgroup:'',keyword:'',activeKeywords:true};
const btn=(label,fn,cls='')=>h('button',{type:'button',class:cls,onClick:fn},label);
const note=text=>h('p',{class:'ana-note'},text);
const panel=(title,...children)=>h('section',{class:'ana-panel google-section'},h('h2',null,title),...children);
function range(){Object.assign(state,presetRange(state.preset,dateInTimeZone(new Date(),config.timezone),state));}
function update(){history.replaceState(null,'','#'+new URLSearchParams(Object.entries(state).filter(([k])=>['preset','since','until','campaign','adgroup','keyword','activeKeywords'].includes(k))));render();}
function select(label,values,value,fn){return h('label',null,label,h('select',{'aria-label':label,onChange:e=>fn(e.target.value)},...values.map(([v,l])=>h('option',{value:v,selected:v===value},l))));}
function dataTable(label,rows,total){
 const headers=[label,'Gasto','Cliques','CPC','Conversões','CPA','Impressões','CTR','Taxa de conversão'];
 const tr=(name,m)=>h('tr',null,h('td',null,name),...[money(m.spend),number(m.clicks),money(m.cpc),number(m.conversions),money(m.cpa),number(m.impressions),m.ctr===null?'—':number(m.ctr)+'%',m.conversionRate===null?'—':number(m.conversionRate)+'%'].map(v=>h('td',null,v)));
 return h('div',{class:'ana-scroll'},h('table',{class:'ana-table'},h('thead',null,h('tr',null,...headers.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,...rows.map(r=>tr(r.name,r.metrics))),total?h('tfoot',null,tr('Total do recorte',total)):null));
}
function render(){
 const pending=snapshot.kind!=='production';
 const nav=clear($('tabs'));for(const [key,view] of Object.entries(VIEWS))nav.append(h('a',{class:'nav-item',href:'./#view='+key},view.label));nav.append(h('a',{class:'nav-item','aria-current':'page',href:'./google.html'},'Google Ads'));
 $('account').textContent=config.account_name+' · '+config.customer_id.replace(/(\d{3})(\d{3})(\d{4})/,'$1-$2-$3');
 const bar=clear($('topbar'));bar.append(btn('☰',()=>document.body.classList.toggle('nav-open'),'mobile-menu'),h('strong',null,'Google Ads'),select('Período',[['today','Hoje'],['yesterday','Ontem'],['rolling_7','Últimos 7 dias'],['this_month','Este mês'],['previous_month','Mês anterior'],['custom','Personalizado']],state.preset,v=>{state.preset=v;range();update();}));
 for(const [key,label]of [['since','De'],['until','Até']])bar.append(h('label',null,label,h('input',{type:'date','aria-label':label,class:'date-filter',value:state[key],onChange:e=>{if(!isIsoDate(e.target.value))return;state[key]=e.target.value;state.preset='custom';if(state.since>state.until)state[key==='since'?'until':'since']=state[key];update();}})));
 bar.append(btn('Remover filtros',()=>{Object.assign(state,{preset:'this_month',campaign:'',adgroup:'',keyword:''});range();update();}),btn('◐ Tema',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';render();}),h('div',{class:'updated'},snapshot.generated_at?'Última coleta Google: '+formatDateTimeBR(snapshot.generated_at)+' (Brasília)':'Google: aguardando conexão'),btn('↻ Atualizar dados',()=>load(true),'primary'));
 const filters=clear($('filters'));
 const campaigns=[...new Map(snapshot.campaigns.map(r=>[r.campaign_id,r.campaign_name])).entries()];
 filters.append(select('Campanha',[['','Todas'],...campaigns],state.campaign,v=>{state.campaign=v;state.adgroup='';update();}));
 const groups=[...new Map(snapshot.adgroups.filter(r=>!state.campaign||r.campaign_id===state.campaign).map(r=>[r.ad_group_id,r.ad_group_name])).entries()];
 filters.append(select('Grupo',[['','Todos'],...groups],state.adgroup,v=>{state.adgroup=v;update();}),btn('↓ Exportar CSV',exportCsv));
 const messages=[];if(pending)messages.push('Google Ads: integração em configuração. Nenhum número estimado é exibido.');
 if(!pending&&(state.since<snapshot.coverage.since||state.until>snapshot.coverage.until))messages.push(`Cobertura Google: ${formatDateBR(snapshot.coverage.since)} a ${formatDateBR(snapshot.coverage.until)}. Dias fora da cobertura não são tratados como zero.`);
 if(snapshot.generated_at&&Date.now()-new Date(snapshot.generated_at)>30*60000)messages.push('Coleta Google desatualizada; exibindo a última versão íntegra.');
 if(state.until>=dateInTimeZone(new Date(),config.timezone))messages.push('Hoje é parcial.');
 $('banner').textContent=messages.join(' ');
 const main=clear($('main'));main.append(h('p',{class:'section-label'},`Google Ads · ${formatDateBR(state.since)} – ${formatDateBR(state.until)}`));
 if(pending){main.append(panel('Google Ads em configuração',note('Acesso à conta 637-237-7933 já identificado. Os dados aparecerão após a validação da coleta automática.')));return;}
 const selected=googleFilter(state.adgroup?snapshot.adgroups:snapshot.campaigns,state),m=googleMetrics(selected);
 const cards=panel('Indicadores',...[
 ['Gasto total',money(m.spend),'spend'],['Cliques no anúncio',number(m.clicks),'traffic'],['CPC',money(m.cpc),'traffic'],['Conversões',number(m.conversions),'result'],['CPA - custo por conversão',money(m.cpa),'result'],['Impressões',number(m.impressions),'traffic'],['CTR',m.ctr===null?'-':number(m.ctr)+'%','traffic'],['Taxa de conversão',m.conversionRate===null?'-':number(m.conversionRate)+'%','result']
 ].map(([label,value,cls])=>h('div',{class:'ana-card '+cls},h('small',null,label),h('b',null,value))),note('Valores do Google Ads, sem o fator de imposto da Meta. Conversões registradas pelo Google não equivalem a consultas realizadas.'),note('Fuso dos dias: '+config.timezone));
 const points=eachDay(state.since,state.until).map(date=>({date,covered:date>=snapshot.coverage.since&&date<=snapshot.coverage.until,partial:date===snapshot.today,values:{...googleMetrics(selected.filter(r=>r.date===date))}}));
 const chart=h('div');const evolution=panel('Evolução diária',note('Conversões em barras · gasto e CPA em linhas'),chart,dataTable('Data',points.filter(p=>p.covered).reverse().map(p=>({name:formatDateBR(p.date)+(p.partial?' *':''),metrics:p.values})),m));
 main.append(h('div',{class:'ana-grid'},cards,evolution));
 renderComboChart(chart,{points,bars:[{key:'conversions',label:'Conversões',color:'--chart-conv'}],lines:[{key:'spend',label:'Gasto',color:'--chart-gasto'},{key:'cpa',label:'CPA',color:'--chart-cost'}],countFormat:number,moneyFormat:money,countAxis:number,moneyAxis:number,title:'Google Ads por dia',countTitle:'Conversões'});
 const grouped=googleGroups(googleFilter(snapshot.adgroups,state),'ad_group_id','ad_group_name');
 main.append(panel('Campanhas e grupos de anúncios',dataTable('Campanha · grupo',grouped.map(g=>({...g,name:g.campaign_name+' · '+g.name})),m)));
 const keywordControls=h('div',{class:'google-keyword-filters'},h('label',null,h('input',{type:'checkbox',checked:state.activeKeywords,onChange:e=>{state.activeKeywords=e.target.checked;update();}}),'Somente palavras-chave de campanhas e grupos ativos'),h('input',{type:'search','aria-label':'Buscar palavra-chave',placeholder:'Buscar palavra-chave',value:state.keyword,onChange:e=>{state.keyword=e.target.value;update();}}));
 const keywordData=googleFilter(snapshot.keywords,state),keywordGroups=new Map(googleGroups(keywordData,'keyword_key','keyword').map(g=>[g.id,g]));
 const inventory=googleFilter(snapshot.keyword_inventory,state).filter(r=>(!state.activeKeywords||(r.status==='ENABLED'&&r.campaign_status==='ENABLED'&&r.ad_group_status==='ENABLED'))&&(!state.keyword||r.keyword.toLocaleLowerCase('pt-BR').includes(state.keyword.toLocaleLowerCase('pt-BR'))));
 const match={EXACT:'Exata',PHRASE:'Frase',BROAD:'Ampla'},status={ENABLED:'Ativa',PAUSED:'Pausada',REMOVED:'Removida'};
 const keywordDisplay=inventory.map(r=>({name:`${r.keyword} · ${match[r.match_type]||r.match_type} · ${status[r.status]||r.status} · ${r.ad_group_name}`,metrics:keywordGroups.get(r.keyword_key)?.metrics||googleMetrics([])})).sort((a,b)=>b.metrics.spend-a.metrics.spend||a.name.localeCompare(b.name));
 main.append(panel('Palavras-chave cadastradas',keywordControls,note(`${inventory.length} palavras-chave no filtro. Palavra-chave cadastrada e termo pesquisado são informações distintas. Os filtros acima desta tabela não alteram os indicadores gerais.`),dataTable('Palavra-chave · correspondência · status · grupo',keywordDisplay)));
 const locationState={...state,adgroup:''};const locationData=googleFilter(snapshot.locations,locationState);
 main.append(panel('Locais alcançados · presença do usuário',note('Desempenho por localização de presença informada pelo Google. A tabela respeita período e campanha; não é segmentada por grupo.'),dataTable('Local',googleGroups(locationData,'location_id','location'))));
 const targetRows=snapshot.targets.filter(r=>!state.campaign||r.campaign_id===state.campaign);
 main.append(panel('Segmentação geográfica atual',note('Configuração atual das campanhas. Inclui cidades, raios e exclusões; não é um relatório de residência de pacientes.'),h('ul',null,...targetRows.map(r=>h('li',null,r.campaign_name+' · '+(r.negative?'Excluído: ':'Segmentado: ')+(r.name||(r.proximity?`Raio de ${r.proximity.radius} ${r.proximity.radiusUnits==='KILOMETERS'?'km':'milhas'} em ${Number(r.proximity.geoPoint?.latitudeInMicroDegrees)/1e6}, ${Number(r.proximity.geoPoint?.longitudeInMicroDegrees)/1e6}`:'Local sem descrição')))))));
 const actionData=googleFilter(snapshot.actions,{...state,adgroup:''});const actionGroups=googleGroups(actionData,'action_id','action_name');
 main.append(panel('Ações que compõem as conversões',note('Coluna Conversões, respeitando as metas usadas nas campanhas. Sem somar Todas as conversões. Detalhamento por período e campanha.'),h('ul',null,...actionGroups.map(a=>h('li',null,`${a.name}: ${number(a.metrics.conversions)}`)))));
}
function exportCsv(){const rows=googleFilter(state.adgroup?snapshot.adgroups:snapshot.campaigns,state);const data=[['Data','ID campanha','Campanha','ID grupo','Grupo','Gasto','Cliques','Conversões','CPA','CPC','Impressões'],...rows.map(r=>{const m=googleMetrics([r]);return[r.date,r.campaign_id,r.campaign_name,r.ad_group_id,r.ad_group_name,m.spend,m.clicks,m.conversions,m.cpa,m.cpc,m.impressions];})];const url=URL.createObjectURL(new Blob(['\uFEFF'+data.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));h('a',{href:url,download:`ana-google-${state.since}-${state.until}.csv`}).click();URL.revokeObjectURL(url);}
async function load(refresh=false){try{const json=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error('Dados Google indisponíveis');return r.json();};const [c,s]=await Promise.all([json('./data/google-config.json'),json('./data/google.json')]);validateGoogleSnapshot(s,c);config=c;snapshot=s;if(!refresh){const q=new URLSearchParams(location.hash.slice(1));for(const key of ['preset','since','until','campaign','adgroup','keyword'])if(q.has(key))state[key]=q.get(key);state.activeKeywords=q.get('activeKeywords')!=='false';if(!['today','yesterday','rolling_7','this_month','previous_month','custom'].includes(state.preset))state.preset='this_month';if(state.preset==='custom'&&(!isIsoDate(state.since)||!isIsoDate(state.until)))state.preset='this_month';range();}render();}catch(e){$('banner').textContent=snapshot?'Não foi possível atualizar o Google. A última visualização foi preservada.':e.message;}}
load();setInterval(()=>load(true),600000);
