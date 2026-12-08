import {h,clear} from './dom.js';
import {checkVersion} from './version.js';
import {reconcileFilters,detailedMetrics,chartMetric} from './shared/review-model.js';
import {renderComboChart} from './charts.js';
import {dateInTimeZone,presetRange,formatDateBR,weekdayBR,isIsoDate} from './shared/dates.js';
import {FUNNELS,VIEWS,classify,filterRows,metrics,daily,reportingOptions,reportingMetrics,reportingDaily,csvCell} from './shared/model.js';
const $=id=>document.getElementById(id), brl=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n), num=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(n);
let config,snapshot,rows;const state={view:'geral',preset:'this_month',since:'',until:'',region:'',funnel:'',campaign:'',adset:'',ad:'',chart:'auto',tax:true};
function opts(view=state.view){const f=VIEWS[view]||FUNNELS[view];return {factor:state.tax?config.tax.factor:1,result:f.result,available:snapshot.metrics_available?.[f.result]!==false};}
function hash(){history.replaceState(null,'','#'+new URLSearchParams(Object.entries(state).map(([k,v])=>[k,String(v)])));}
function card(label,value,type=''){return h('div',{class:'ana-card '+type},h('small',null,label),h('b',null,value));}
function button(label,fn,cls=''){return h('button',{type:'button',class:cls,onClick:fn},label);}
function selectedRows(){return filterRows(rows,state);}
function change(){Object.assign(state,reconcileFilters(rows,state));if(state.chart!=='auto'&&state.chart!=='traffic'&&!selectedRows().some(r=>r.funnel===state.chart))state.chart='auto';hash();render();}
function setPeriod(){const range=presetRange(state.preset,dateInTimeZone(new Date(),config.timezone),{since:state.since,until:state.until,dataStart:snapshot.coverage.since});state.since=range.since;state.until=range.until;}
function topbar(){
 const bar=clear($('topbar'));bar.append(button('☰',()=>document.body.classList.toggle('nav-open'),'mobile-menu'),h('strong',null,VIEWS[state.view].label));
 const period=h('select',{'aria-label':'Período',onChange:e=>{state.preset=e.target.value;setPeriod();change();}});
 for(const [id,label] of [['today','Hoje'],['yesterday','Ontem'],['rolling_7','Últimos 7 dias'],['this_month','Este mês'],['previous_month','Mês anterior'],['all','Todo período'],['custom','Personalizado']])period.append(h('option',{value:id,selected:id===state.preset},label));bar.append(period);
 for(const [key,label] of [['since','De'],['until','Até']]){const input=h('input',{type:'date',value:state[key],class:'date-filter','aria-label':label,onChange:e=>{if(!isIsoDate(e.target.value))return;state[key]=e.target.value;state.preset='custom';if(state.since>state.until){state[key==='since'?'until':'since']=state[key];}change();}});bar.append(h('label',null,label,input));}
 bar.append(button('Remover filtros',()=>{Object.assign(state,{region:'',funnel:'',campaign:'',adset:'',ad:'',chart:'auto',preset:'this_month'});setPeriod();change();}));
 bar.append(h('label',{title:config.tax.basis},h('input',{type:'checkbox',checked:state.tax,'aria-label':'Imposto Meta',onChange:e=>{state.tax=e.target.checked;change();}}),'Imposto Meta'));
 bar.append(button('◐ Tema',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';render();}));
 bar.append(h('div',{class:'updated'},'Última coleta: ',snapshot.generated_at?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(snapshot.generated_at))+' (Brasília)':'aguardando conexão'));
 bar.append(button('↻ Atualizar dados',()=>load(true),'primary'));
}
function filters(){
 const node=clear($('filters'));
 for(const [key,label,id,name] of [['region','Região','region','region'],['funnel','Funil','funnel','funnel'],['campaign','Campanha','campaign_id','campaign_name'],['adset','Conjunto','adset_id','adset_name'],['ad','Anúncio','ad_id','ad_name']]){
 if((key==='region'&&VIEWS[state.view].region)||(key==='funnel'&&state.view==='seguidores'))continue;
 const context={...state,[key]:''}; if(key==='region'||key==='funnel'){context.campaign='';context.adset='';context.ad='';}if(key==='campaign'){context.adset='';context.ad='';}if(key==='adset')context.ad='';
 const candidates=filterRows(rows,context), map=new Map(candidates.map(r=>[r[id],r[name]]));
 const select=h('select',{'aria-label':label,onChange:e=>{state[key]=e.target.value;if(key==='region'||key==='funnel'||key==='campaign'){state.adset='';state.ad='';}if(key==='region'||key==='funnel')state.campaign='';if(key==='adset')state.ad='';change();}},h('option',{value:''},'Todos'));
 for(const [value,text] of [...map].sort((a,b)=>a[1].localeCompare(b[1])))select.append(h('option',{value,selected:state[key]===value},key==='funnel'?(FUNNELS[value]?.label||text):text));node.append(h('label',null,label,select));
 }node.append(button('↓ Exportar CSV',exportCsv));
}
function table(items,total,first='Data'){
 const pct=n=>n===null?'—':num(n)+'%';
 const headers=[first,'Gasto','Conversas','Custo / conversa','Cliques no link','CPC','Impressões','CTR','CPM','CR WhatsApp','CR leads','Visitas à página','Carregamento LP','Conv. LP','Leads','CPL'];
 const make=(label,m)=>{const w=m.funnels?.whatsapp,l=m.funnels?.leads;return h('tr',null,h('td',null,label),...[brl(m.spend),num(w?.results??null),brl(w?.cost??null),num(m.clicks),brl(m.cpc),num(m.impressions),pct(m.ctr),brl(m.cpm),pct(w?.rate??null),pct(l?.rate??null),num(m.landingViews??null),pct(m.landingRate??null),pct(m.leadPageRate??null),num(l?.results??null),brl(l?.cost??null)].map(v=>h('td',null,v)));};
 return h('div',{class:'ana-scroll'},h('table',{class:'ana-table','aria-label':first==='Data'?'Tabela diária':'Desempenho por '+first},h('thead',null,h('tr',null,...headers.map(x=>h('th',{scope:'col'},x)))),h('tbody',null,...items.map(x=>x.covered===false?h('tr',null,h('td',null,x.label),h('td',{colspan:headers.length-1},'Sem coleta neste dia')):make(x.label,x.metrics))),h('tfoot',null,make('Total do recorte',total))));
}
function detailOptions(){return {factor:state.tax?config.tax.factor:1,followsAvailable:snapshot.metrics_available?.follows};}
function detailDays(data){return daily(data,state,snapshot,opts()).map(p=>({...p,label:formatDateBR(p.date)+' · '+weekdayBR(p.date)+(p.partial?' *':''),metrics:detailedMetrics(data.filter(r=>r.date===p.date),detailOptions())}));}
function hierarchy(data,level=0){
 const keys=[['campaign_id','campaign_name'],['adset_id','adset_name'],['ad_id','ad_name']], [id,name]=keys[level];const groups=new Map();
 for(const r of data){if(!groups.has(r[id]))groups.set(r[id],[]);groups.get(r[id]).push(r);}
 return [...groups].sort((a,b)=>metrics(b[1]).spend-metrics(a[1]).spend).map(([key,items])=>{
 const funnels=[...new Set(items.map(r=>r.funnel))], funnel=funnels.length===1?funnels[0]:null;
 const groupOpts=funnel?opts(funnel):opts(), m=metrics(items,groupOpts);
 const resultText=m.results===null?'':` · ${num(m.results)} ${funnel==='whatsapp'?'conversas':funnel==='leads'?'leads':'seguidores'} · ${brl(m.cost)} por resultado`;
 const detail=h('details',null,h('summary',null,items[0][name],h('span',{class:'summary-values'},`${brl(m.spend)} gastos · ${num(m.clicks)} cliques · CPC ${brl(m.cpc)}${resultText}`)));
 detail.addEventListener('toggle',()=>{if(!detail.open||detail.dataset.built)return;detail.dataset.built='1';detail.append(h('p',{class:'ana-note'},`ID ${key}`));detail.append(table([{label:items[0][name],metrics:detailedMetrics(items,detailOptions())}],detailedMetrics(items,detailOptions()),['Campanha','Conjunto','Anúncio'][level]));if(level<2)detail.append(...hierarchy(items,level+1));else detail.append(table(detailDays(items),detailedMetrics(items,detailOptions())));});return detail;});
}
function render(){
 Object.assign(state,reconcileFilters(rows,state));topbar();filters();$('account').textContent=config.account_name;const tabs=clear($('tabs'));
 for(const [id,f] of Object.entries(VIEWS)){tabs.append(h('button',{class:'nav-item','aria-current':id===state.view?'page':false,onClick:()=>{state.view=id;state.region='';state.funnel='';state.chart='auto';state.campaign='';state.adset='';state.ad='';document.body.classList.remove('nav-open');change();}},f.label));}
 tabs.append(h('a',{class:'nav-item',href:'./google.html'},'Google Ads'));
 const notes=[];if(snapshot.kind==='pending')notes.push('Aguardando a primeira coleta. Nenhum valor exibido é uma estimativa de desempenho.');
 if(snapshot.kind==='connector-preview')notes.push('Prévia com dados reais da conexão Meta. Coleta automática e conferência no Gerenciador ainda pendentes.');
 if(state.since<snapshot.coverage.since||state.until>snapshot.coverage.until)notes.push(`Cobertura disponível: ${formatDateBR(snapshot.coverage.since)} a ${formatDateBR(snapshot.coverage.until)}. Dias fora da cobertura não são tratados como zero.`);
 if(snapshot.generated_at&&(Date.now()-new Date(snapshot.generated_at))/60000>30)notes.push('Dados desatualizados: exibindo a última coleta íntegra.');
 if(state.until>=dateInTimeZone(new Date(),config.timezone))notes.push('Hoje é parcial; os resultados podem mudar.');
 const noFollowers=state.view==='seguidores'&&!Object.values(config.campaigns).some(c=>c.funnel==='seguidores');
 if(noFollowers)notes.push('Ainda não há campanha de seguidores. Esta visualização está preparada; os resultados aparecerão quando uma campanha desse objetivo for configurada.');
 $('banner').textContent=notes.join(' ');
 const main=clear($('main')),data=selectedRows(),o=reportingOptions(data,opts()),m=reportingMetrics(data,o),f=VIEWS[state.view];
 main.append(h('p',{class:'section-label'},`${f.label} · ${formatDateBR(state.since)} – ${formatDateBR(state.until)}`));
 const cards=h('section',{class:'ana-panel','aria-label':'Indicadores'});
 const pending=snapshot.kind==='pending'||state.until<snapshot.coverage.since||state.since>snapshot.coverage.until;
 cards.append(card('Gasto total',pending?'—':brl(m.spend),'spend'));
 cards.append(card('Cliques no link',pending?'—':num(m.clicks),'traffic'),card('CPC',pending?'—':brl(m.cpc),'traffic'));
 if(f.result){
  cards.append(card(f.resultLabel,pending?'—':num(m.results),'result'),card(f.costLabel,pending?'—':brl(m.cost)));
 }else{
  for(const v of (state.funnel&&['whatsapp','leads'].includes(state.funnel)?[state.funnel]:['whatsapp','leads'])){
   const t=metrics(data.filter(r=>r.funnel===v),opts(v));
   cards.append(card(FUNNELS[v].resultLabel,pending?'—':num(t.results),'result'));
   if(data.some(r=>r.funnel===v))cards.append(card(FUNNELS[v].costLabel,pending?'—':brl(t.cost)));
  }
 }
 if(VIEWS[state.view].region)cards.append(h('p',{class:'ana-note'},'Gasto, cliques e CPC respeitam os filtros selecionados nesta região. Custos por conversa e por lead usam apenas o gasto do respectivo funil.'));

 cards.append(h('p',{class:'ana-note'},state.tax?`Imposto incluído · ${config.tax.label}`:'Imposto desativado · gasto bruto da Meta',h('br'),`Fuso dos dias: ${config.timezone}`));
 const detailTotal=detailedMetrics(data,detailOptions());
 const chosen=chartMetric(data,state.chart),chartRows=chosen==='traffic'?data:data.filter(r=>r.funnel===chosen),chartOpts=chosen==='traffic'?opts('geral'):opts(chosen);
 const chartLabel=chosen==='traffic'?'Cliques no link':FUNNELS[chosen].resultLabel;
 const chartChoice=h('select',{'aria-label':'Métrica do gráfico',onChange:e=>{state.chart=e.target.value;change();}},...['auto','whatsapp','leads','traffic'].map(key=>h('option',{value:key,selected:state.chart===key},key==='auto'?'Resultado principal':key==='traffic'?'Cliques no link':FUNNELS[key].label)));
 const panel=h('section',{class:'ana-panel'},h('h2',null,'Evolução diária'),h('label',{class:'chart-control'},'Gráfico',chartChoice),h('p',{class:'ana-note'},chosen==='traffic'?'Cliques em barras · gasto total e CPC em linhas':chartLabel+' em barras · gasto do funil e custo por resultado em linhas. A tabela mantém todos os funis do filtro.'));
 const chart=h('div');panel.append(chart);const points=daily(chartRows,state,snapshot,chartOpts);
 if(noFollowers)panel.append(h('div',{class:'loading-state'},'Nenhuma campanha dedicada a seguidores cadastrada.'));else if(pending)panel.append(h('div',{class:'loading-state'},'Os gráficos aparecerão após conectar a conta.'));else panel.append(table([...detailDays(data)].reverse(),detailTotal));
 panel.append(h('p',{class:'ana-note'},'Conversas e leads separados por funil. CR = resultados / cliques do funil; carregamento LP = visitas / cliques; Conv. LP = leads de site / visitas à página. “—” = indisponível ou sem denominador.'));
 main.append(h('div',{class:'ana-grid'},cards,panel));
 if(!pending&&!noFollowers)renderComboChart(chart,{points,bars:[{key:chosen==='traffic'?'clicks':'results',label:chartLabel,color:'--chart-conv'}],lines:[{key:'spend',label:chosen==='traffic'?'Gasto total':'Gasto do funil',color:'--chart-gasto'},{key:chosen==='traffic'?'cpc':'cost',label:chosen==='traffic'?'CPC':'Custo por resultado',color:'--chart-cost'}],countFormat:num,moneyFormat:brl,countAxis:num,moneyAxis:num,title:'Evolução diária',countTitle:chosen==='traffic'?'Cliques':'Resultados'});
 if(!pending&&data.length){
  const map=new Map();for(const row of data){if(!map.has(row.ad_id))map.set(row.ad_id,[]);map.get(row.ad_id).push(row);}
  const ads=[...map.values()].map(items=>({items,metrics:detailedMetrics(items,detailOptions())})).sort((a,b)=>b.metrics.spend-a.metrics.spend);
  main.append(h('section',{class:'ana-panel overview-ads'},h('h2',null,'Compilado dos anúncios'),h('p',{class:'ana-note'},'Todos os anúncios do recorte, incluindo pausados. Ordenados por gasto. Resultados e custos do respectivo funil.'),table(ads.map(a=>({label:a.items[0].ad_name+' · '+a.items[0].ad_id,metrics:a.metrics})),detailTotal,'Anúncio')));
 }
 main.append(h('section',{class:'ana-hierarchy'},h('h2',{class:'section-label'},'Campanhas → conjuntos → anúncios'),data.length?hierarchy(data):h('p',{class:'ana-note'},pending?'Aguardando dados.':noFollowers?'Nenhuma campanha de seguidores cadastrada.':'Sem veiculação nas datas cobertas para este filtro.')));
 main.append(h('details',{class:'ana-panel'},h('summary',null,'Fontes e metodologia'),h('p',{class:'ana-note'},'Fonte: Meta Ads. Conversas iniciadas atribuídas aos anúncios não representam consultas ou pacientes. Leads são eventos atribuídos pela Meta, sem conciliação com CRM. Custos = soma dos gastos / soma dos resultados do mesmo funil. Sem denominador, exibe-se traço. Nomes e IDs seguem a Meta. O botão Atualizar dados relê a última coleta disponível; não inicia uma coleta. Atribuição conforme cada conjunto, reportada pela data da impressão.')));
}
function exportCsv(){const header=['Data','Campanha','ID campanha','Conjunto','ID conjunto','Anúncio','ID anúncio','Funil','Gasto bruto','Gasto exibido','Conversas','Leads','Seguidores','Cliques no link','Impressões','Visitas à página'];const body=selectedRows().map(r=>[r.date,r.campaign_name,r.campaign_id,r.adset_name,r.adset_id,r.ad_name,r.ad_id,r.funnel,r.spend_cents/100,r.spend_cents/100*(state.tax?config.tax.factor:1),r.conversations,r.leads,r.follows,r.link_clicks,r.impressions,r.landing_page_views]);const blob=new Blob(['\uFEFF'+[header,...body].map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=h('a',{href:url,download:`ana-cassia-${state.since}-${state.until}.csv`});a.click();URL.revokeObjectURL(url);}
async function load(reload=false){try{if(reload&&await checkVersion())return;const json=async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Não foi possível carregar os dados');return r.json();};const [c,s]=await Promise.all([json('./data/config.json'),json('./data/snapshot.json')]);if(s.account_id!==c.account_id||!Array.isArray(s.rows))throw Error('Dados de outra conta ou formato inválido');config=c;snapshot=s;rows=s.rows.map(r=>classify(r,c));if(!reload){const q=new URLSearchParams(location.hash.slice(1));for(const key of ['view','preset','since','until','region','funnel','campaign','adset','ad','chart'])if(q.has(key))state[key]=q.get(key);if(!VIEWS[state.view])state.view='geral';if(VIEWS[state.view].region)state.region='';if(!['today','yesterday','rolling_7','this_month','previous_month','all','custom'].includes(state.preset))state.preset='this_month';if(state.preset==='custom'&&(!isIsoDate(state.since)||!isIsoDate(state.until)||state.since>state.until))state.preset='this_month';state.tax=q.has('tax')?q.get('tax')==='true':c.tax.enabled_by_default;setPeriod();}if(!['auto','whatsapp','leads','traffic'].includes(state.chart))state.chart='auto';if(reload&&state.preset!=='custom')setPeriod();render();}catch(e){if(snapshot){$('banner').textContent='Falha ao atualizar. A última coleta íntegra foi preservada.';}else clear($('main')).append(h('h1',null,'Dados indisponíveis'),h('p',null,e.message),button('Tentar novamente',()=>load()));}}
load();setInterval(()=>load(true),600000);
