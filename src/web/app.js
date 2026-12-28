import {h,clear} from './dom.js';
import {checkVersion} from './version.js';
import {reconcileFilters,detailedMetrics,chartMetric} from './shared/review-model.js';
import {renderComboChart} from './charts.js';
import {navItem,btn,periodPicker,taxToggle,updatedLabel,step,secTitle,notices,heat,pageFoot} from './ui.js';
import {dateInTimeZone,presetRange,formatDateBR,weekdayBR,isIsoDate} from './shared/dates.js';
import {FUNNELS,VIEWS,classify,filterRows,metrics,daily,reportingOptions,reportingMetrics,reportingDaily,csvCell} from './shared/model.js';
const $=id=>document.getElementById(id), brl=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n), num=n=>n===null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(n);
let config,snapshot,rows;const state={view:'geral',preset:'this_month',since:'',until:'',region:'',funnel:'',campaign:'',adset:'',ad:'',chart:'auto',tax:true};
function opts(view=state.view){const f=VIEWS[view]||FUNNELS[view];return {factor:state.tax?config.tax.factor:1,result:f.result,available:snapshot.metrics_available?.[f.result]!==false};}
function hash(){history.replaceState(null,'','#'+new URLSearchParams(Object.entries(state).map(([k,v])=>[k,String(v)])));}
function button(label,fn,cls=''){return btn(label,fn,cls);}
function selectedRows(){return filterRows(rows,state);}
function change(){Object.assign(state,reconcileFilters(rows,state));if(state.chart!=='auto'&&state.chart!=='traffic'&&!selectedRows().some(r=>r.funnel===state.chart))state.chart='auto';hash();render();}
function setPeriod(){const range=presetRange(state.preset,dateInTimeZone(new Date(),config.timezone),{since:state.since,until:state.until,dataStart:snapshot.coverage.since});state.since=range.since;state.until=range.until;}
function topbar(){
 const bar=clear($('topbar'));
 bar.append(h('button',{type:'button',class:'ham','aria-label':'Abrir menu',onClick:()=>document.body.classList.toggle('nav-open')},'☰'),h('h1',{class:'ptitle'},VIEWS[state.view].label),h('span',{class:'sep'}));
 bar.append(periodPicker({preset:state.preset,since:state.since,until:state.until,min:snapshot.coverage.since,max:dateInTimeZone(new Date(),config.timezone),onPreset:id=>{state.preset=id;setPeriod();change();},onCustom:(since,until)=>{if(!isIsoDate(since)||!isIsoDate(until))return;state.preset='custom';state.since=since<=until?since:until;state.until=since<=until?until:since;change();}}));
 bar.append(btn('Remover filtros',()=>{Object.assign(state,{region:'',funnel:'',campaign:'',adset:'',ad:'',chart:'auto',preset:'this_month'});setPeriod();change();}),h('span',{class:'sep'}));
 bar.append(taxToggle(state.tax,config.tax.basis,on=>{state.tax=on;change();}));
 bar.append(btn('◐ Tema',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';render();}),h('span',{class:'spacer'}));
 bar.append(updatedLabel('Última coleta:',snapshot.generated_at?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(snapshot.generated_at))+' (Brasília)':'aguardando conexão'));
 bar.append(btn('↻ Atualizar dados',()=>load(true),'primary'));
}
function filters(){
 const node=clear($('filters'));
 for(const [key,label,id,name] of [['region','Região','region','region'],['funnel','Funil','funnel','funnel'],['campaign','Campanha','campaign_id','campaign_name'],['adset','Conjunto','adset_id','adset_name'],['ad','Anúncio','ad_id','ad_name']]){
 if((key==='region'&&VIEWS[state.view].region)||(key==='funnel'&&state.view==='seguidores'))continue;
 const context={...state,[key]:''}; if(key==='region'||key==='funnel'){context.campaign='';context.adset='';context.ad='';}if(key==='campaign'){context.adset='';context.ad='';}if(key==='adset')context.ad='';
 const candidates=filterRows(rows,context), map=new Map(candidates.map(r=>[r[id],r[name]]));
 const select=h('select',{class:'select','aria-label':label,onChange:e=>{state[key]=e.target.value;if(key==='region'||key==='funnel'||key==='campaign'){state.adset='';state.ad='';}if(key==='region'||key==='funnel')state.campaign='';if(key==='adset')state.ad='';change();}},h('option',{value:''},'Todos'));
 for(const [value,text] of [...map].sort((a,b)=>a[1].localeCompare(b[1])))select.append(h('option',{value,selected:state[key]===value},key==='funnel'?(FUNNELS[value]?.label||text):text));node.append(h('label',{class:'field'},h('span',null,label),select));
 }node.append(btn('↓ Exportar CSV',exportCsv));
}
function table(items,total,first='Data',{heatmap=false,maxHeight=''}={}){
 const pct=n=>n===null?'—':num(n)+'%';
 const followers=state.view==='seguidores'||state.funnel==='seguidores';
 const headers=followers?[first,'Gasto','Seguidores','Custo / seguidor','Cliques no link','CPC','Impressões','CTR','CPM']:[first,'Gasto','Conversas','Custo / conversa','Cliques no link','CPC','Impressões','CTR','CPM','CR WhatsApp','CR leads','Visitas à página','Carregamento LP','Conv. LP','Leads','CPL'];
 const covered=items.filter(x=>x.covered!==false&&x.metrics);
 const maxSpend=heatmap?Math.max(0,...covered.map(x=>x.metrics.spend||0)):0, maxConv=heatmap?Math.max(0,...covered.map(x=>x.metrics.funnels?.[followers?"seguidores":"whatsapp"]?.results||0)):0;
 const make=(label,m,isTotal=false)=>{const w=m.funnels?.whatsapp,l=m.funnels?.leads;const cells=followers?[brl(m.spend),num(m.funnels.seguidores.results),brl(m.funnels.seguidores.cost),num(m.clicks),brl(m.cpc),num(m.impressions),pct(m.ctr),brl(m.cpm)]:[brl(m.spend),num(w?.results??null),brl(w?.cost??null),num(m.clicks),brl(m.cpc),num(m.impressions),pct(m.ctr),brl(m.cpm),pct(w?.rate??null),pct(l?.rate??null),num(m.landingViews??null),pct(m.landingRate??null),pct(m.leadPageRate??null),num(l?.results??null),brl(l?.cost??null)];
  const styles=heatmap&&!isTotal?[heat(m.spend,maxSpend,'--heat-gasto'),heat(followers?m.funnels.seguidores.results:w?.results,maxConv,'--heat-conv')]:[];
  return h('tr',null,h(isTotal?'td':'th',{scope:isTotal?undefined:'row',class:'dim'},label),...cells.map((v,i)=>h('td',{class:'num',style:styles[i]},v)));};
 return h('div',{class:'tbl-wrap'+(maxHeight?' '+maxHeight:'')},h('table',{class:'dt ana-dt','aria-label':first==='Data'?'Tabela diária':'Desempenho por '+first},h('thead',null,h('tr',null,...headers.map((x,i)=>h('th',{scope:'col',class:i?'num':'dim'},x)))),h('tbody',null,...items.map(x=>x.covered===false?h('tr',{class:'row-uncovered'},h('th',{scope:'row',class:'dim'},x.label),h('td',{colspan:headers.length-1},'Sem coleta neste dia')):make(x.label,x.metrics))),h('tfoot',null,make('Total do recorte',total,true))));
}
function detailOptions(){return {factor:state.tax?config.tax.factor:1,followsAvailable:snapshot.metrics_available?.follows};}
function detailDays(data){return daily(data,state,snapshot,opts()).map(p=>({...p,label:formatDateBR(p.date)+' · '+weekdayBR(p.date)+(p.partial?' *':''),metrics:detailedMetrics(data.filter(r=>r.date===p.date),detailOptions())}));}
function chip(label,value,cls=''){return h('span',{class:('tree-chip '+cls).trim()},h('small',null,label),h('b',null,value));}
function hierarchy(data,level=0){
 const keys=[['campaign_id','campaign_name'],['adset_id','adset_name'],['ad_id','ad_name']], [id,name]=keys[level];const groups=new Map();
 for(const r of data){if(!groups.has(r[id]))groups.set(r[id],[]);groups.get(r[id]).push(r);}
 return [...groups].sort((a,b)=>metrics(b[1]).spend-metrics(a[1]).spend).map(([key,items])=>{
 const funnels=[...new Set(items.map(r=>r.funnel))], funnel=funnels.length===1?funnels[0]:null;
 const groupOpts=funnel?opts(funnel):opts(), m=metrics(items,groupOpts);
 const resultName=funnel==='whatsapp'?'Conversas':funnel==='leads'?'Leads':'Seguidores';
 const chips=[chip('Gasto',brl(m.spend),'spend'),chip('Cliques',num(m.clicks)),chip('CPC',brl(m.cpc))];
 if(m.results!==null)chips.push(chip(resultName,num(m.results),'result'),chip('Custo / resultado',brl(m.cost)));
 const detail=h('details',{class:'tree-item level-'+level},h('summary',null,h('span',{class:'tree-head'},h('span',{class:'tree-level'},['Campanha','Conjunto','Anúncio'][level]),funnel?h('span',{class:'tree-funnel'},FUNNELS[funnel]?.label||funnel):null,h('span',{class:'tree-name'},items[0][name])),h('span',{class:'tree-chips'},...chips)));
 detail.addEventListener('toggle',()=>{if(!detail.open||detail.dataset.built)return;detail.dataset.built='1';const body=h('div',{class:'tree-body'});detail.append(body);body.append(h('p',{class:'tree-id'},`ID ${key}`));body.append(table([{label:items[0][name],metrics:detailedMetrics(items,detailOptions())}],detailedMetrics(items,detailOptions()),['Campanha','Conjunto','Anúncio'][level]));if(level<2)body.append(...hierarchy(items,level+1));else body.append(table(detailDays(items),detailedMetrics(items,detailOptions()),'Data',{heatmap:true,maxHeight:'tbl-daily'}));});return detail;});
}
function render(){
 Object.assign(state,reconcileFilters(rows,state));topbar();filters();$('account').textContent=config.account_name;const tabs=clear($('tabs'));
 for(const [id,f] of Object.entries(VIEWS)){tabs.append(navItem(id,f.label,id===state.view,{onClick:()=>{state.view=id;state.region='';state.funnel='';state.chart='auto';state.campaign='';state.adset='';state.ad='';document.body.classList.remove('nav-open');change();}}));}
 tabs.append(navItem('google','Google Ads',false,{href:'./google.html#'+new URLSearchParams({preset:state.preset,since:state.since,until:state.until})}));
 const notes=[];if(snapshot.kind==='pending')notes.push('Aguardando a primeira coleta. Nenhum valor exibido é uma estimativa de desempenho.');
 if(snapshot.kind==='connector-preview')notes.push('Prévia com dados reais da conexão Meta. Coleta automática e conferência no Gerenciador ainda pendentes.');
 if(state.since<snapshot.coverage.since||state.until>snapshot.coverage.until)notes.push(`Cobertura disponível: ${formatDateBR(snapshot.coverage.since)} a ${formatDateBR(snapshot.coverage.until)}. Dias fora da cobertura não são tratados como zero.`);
 if(snapshot.generated_at&&(Date.now()-new Date(snapshot.generated_at))/60000>30)notes.push('Dados desatualizados: exibindo a última coleta íntegra.');
 if(state.until>=dateInTimeZone(new Date(),config.timezone))notes.push('Hoje é parcial; os resultados podem mudar.');
 const noFollowers=state.view==='seguidores'&&!rows.some(r=>r.funnel==='seguidores');
 if(noFollowers)notes.push('Nenhuma campanha de seguidores com entrega na cobertura disponível.');
 if(state.view==='seguidores'&&!snapshot.metrics_available?.follows)notes.push('Seguidores indisponíveis nesta coleta. Cliques e visitas não são seguidores.');
 notices($('banner'),notes);
 const main=clear($('main')),data=selectedRows(),o=reportingOptions(data,opts()),m=reportingMetrics(data,o),f=VIEWS[state.view];
 const pending=snapshot.kind==='pending'||state.until<snapshot.coverage.since||state.since>snapshot.coverage.until;
 const detailTotal=detailedMetrics(data,detailOptions());
 const dash=v=>pending?'—':v, pctTxt=n=>n===null||n===undefined?'—':num(n)+'%';
 main.append(secTitle(`Funil de tráfego pago (Meta Ads) & evolução diária · ${f.label.replace(' - Meta','')}`));
 const funnel=h('div',{class:'funnel'});
 funnel.append(step('Gasto total',dash(brl(m.spend)),'hl-gasto',[['Impressões',dash(num(detailTotal.impressions))],['CPM',dash(brl(detailTotal.cpm))]]));
 funnel.append(step('Cliques no link',dash(num(m.clicks)),'',[['CTR',dash(pctTxt(detailTotal.ctr))]]),step('CPC',dash(brl(m.cpc))));
 if(f.result||state.funnel==='seguidores'){
  funnel.append(step(f.result?f.resultLabel:FUNNELS.seguidores.resultLabel,dash(num(m.results)),'hl-conv'),step(f.result?f.costLabel:FUNNELS.seguidores.costLabel,dash(brl(m.cost))));
 }else{
  for(const v of (state.funnel&&state.funnel!=='whatsapp'?[]:['whatsapp'])){
   const t=metrics(data.filter(r=>r.funnel===v),opts(v));
   funnel.append(step(FUNNELS[v].resultLabel,dash(num(t.results)),'hl-conv'));
   if(data.some(r=>r.funnel===v))funnel.append(step(FUNNELS[v].costLabel,dash(brl(t.cost))));
  }
 }
 const cards=h('div',{class:'card funnel-card'},funnel);
 if(VIEWS[state.view].region)cards.append(h('p',{class:'note'},'Gasto, cliques e CPC respeitam os filtros selecionados nesta região. Custos por conversa e por lead usam apenas o gasto do respectivo funil.'));
 cards.append(h('p',{class:'note'},state.tax?`Imposto incluído · ${config.tax.label}`:'Imposto desativado · gasto bruto da Meta',h('br'),`Fuso dos dias: ${config.timezone}`));
 const chosen=chartMetric(data,state.chart),chartRows=chosen==='traffic'?data:data.filter(r=>r.funnel===chosen),chartOpts=chosen==='traffic'?opts('geral'):opts(chosen);
 const chartLabel=chosen==='traffic'?'Cliques no link':FUNNELS[chosen].resultLabel;
 const chartChoice=h('select',{class:'select','aria-label':'Métrica do gráfico',onChange:e=>{state.chart=e.target.value;change();}},...['auto','whatsapp','leads','seguidores','traffic'].filter(key=>['auto','traffic'].includes(key)||data.some(r=>r.funnel===key)).map(key=>h('option',{value:key,selected:state.chart===key},key==='auto'?'Resultado principal':key==='traffic'?'Cliques no link':FUNNELS[key].label)));
 const chart=h('div',{class:'chart-host'});
 const panel=h('div',{class:'panel'},h('div',{class:'panel-chart'},h('div',{class:'panel-head'},h('div',null,h('h3',null,'Evolução diária'),h('p',{class:'hint'},chosen==='traffic'?'Cliques (barra) · Gasto total (linha vermelha) · CPC (linha)':chartLabel+' (barra) · Gasto do funil (linha vermelha) · Custo por resultado (linha)')),h('label',{class:'chart-control'},h('span',null,'Gráfico'),chartChoice)),chart));
 const points=daily(chartRows,state,snapshot,chartOpts);
 if(noFollowers)panel.append(h('div',{class:'loading-state'},'Sem entrega de seguidores na cobertura disponível.'));else if(pending)panel.append(h('div',{class:'loading-state'},'Os gráficos aparecerão após conectar a conta.'));else panel.append(table([...detailDays(data)].reverse(),detailTotal,'Data',{heatmap:true,maxHeight:'tbl-daily'}));
 panel.append(h('p',{class:'note'},state.view==='seguidores'?'Seguidores atribuídos aos anúncios pela Meta. Custo por seguidor = gasto dividido por seguidores ganhos. * Dia parcial.':'Heatmap por coluna (Gasto · Conversas) · último dia no topo · * dia parcial. Conversas e leads separados por funil. CR = resultados / cliques do funil; carregamento LP = visitas / cliques; Conv. LP = leads de site / visitas à página. “—” = indisponível ou sem denominador. Valores em R$.'));
 main.append(h('div',{class:'grid funnel-grid'},cards,panel));
 if(!pending&&!noFollowers)renderComboChart(chart,{points,bars:[{key:chosen==='traffic'?'clicks':'results',label:chartLabel,color:'--chart-conv'}],lines:[{key:'spend',label:chosen==='traffic'?'Gasto total':'Gasto do funil',color:'--chart-gasto'},{key:chosen==='traffic'?'cpc':'cost',label:chosen==='traffic'?'CPC':'Custo por resultado',color:'--chart-cost'}],countFormat:num,moneyFormat:brl,countAxis:num,moneyAxis:num,title:'Evolução diária',countTitle:chosen==='traffic'?'Cliques':'Resultados'});
 if(!pending&&data.length){
  const map=new Map();for(const row of data){if(!map.has(row.ad_id))map.set(row.ad_id,[]);map.get(row.ad_id).push(row);}
  const ads=[...map.values()].map(items=>({items,metrics:detailedMetrics(items,detailOptions())})).sort((a,b)=>b.metrics.spend-a.metrics.spend);
  main.append(secTitle('Anúncios · compilado do recorte'),h('section',{class:'table-chart-pair overview-ads'},h('div',{class:'thead-title'},'Compilado dos anúncios'),h('p',{class:'pair-hint'},'Todos os anúncios do recorte, incluindo pausados. Ordenados por gasto. Resultados e custos do respectivo funil.'),table(ads.map(a=>({label:a.items[0].ad_name+' · '+a.items[0].ad_id,metrics:a.metrics})),detailTotal,'Anúncio',{maxHeight:'tbl-double'})));
 }
 main.append(secTitle('Hierarquia · Campanha → Conjunto → Anúncio'),h('section',{class:'ana-hierarchy'},data.length?hierarchy(data):h('div',{class:'card empty-panel'},h('p',null,pending?'Aguardando dados.':noFollowers?'Nenhuma campanha de seguidores cadastrada.':'Sem veiculação nas datas cobertas para este filtro.'))));
 main.append(h('details',{class:'card method'},h('summary',null,'ⓘ Fontes e metodologia'),h('p',{class:'note'},'Fonte: Meta Ads. Conversas iniciadas atribuídas aos anúncios não representam consultas ou pacientes. Leads são eventos atribuídos pela Meta, sem conciliação com CRM. Custos = soma dos gastos / soma dos resultados do mesmo funil. Sem denominador, exibe-se traço. Nomes e IDs seguem a Meta. O botão Atualizar dados relê a última coleta disponível; não inicia uma coleta. Atribuição conforme cada conjunto, reportada pela data da impressão.')));
 main.append(pageFoot('Atualizado automaticamente a cada ~10 min via GitHub Actions + cron-job.org. Somente leitura da Meta Ads. Agência Scale.'));
}
function exportCsv(){const header=['Data','Campanha','ID campanha','Conjunto','ID conjunto','Anúncio','ID anúncio','Funil','Gasto bruto','Gasto exibido','Conversas','Leads','Seguidores','Cliques no link','Impressões','Visitas à página'];const body=selectedRows().map(r=>[r.date,r.campaign_name,r.campaign_id,r.adset_name,r.adset_id,r.ad_name,r.ad_id,r.funnel,r.spend_cents/100,r.spend_cents/100*(state.tax?config.tax.factor:1),r.conversations,r.leads,r.follows,r.link_clicks,r.impressions,r.landing_page_views]);const blob=new Blob(['\uFEFF'+[header,...body].map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=h('a',{href:url,download:`ana-cassia-${state.since}-${state.until}.csv`});a.click();URL.revokeObjectURL(url);}
function readHash(){Object.assign(state,{view:'geral',preset:'this_month',since:'',until:'',region:'',funnel:'',campaign:'',adset:'',ad:'',chart:'auto'});const q=new URLSearchParams(location.hash.slice(1));for(const key of ['view','preset','since','until','region','funnel','campaign','adset','ad','chart'])if(q.has(key))state[key]=q.get(key);if(!VIEWS[state.view])state.view='geral';if(VIEWS[state.view].region)state.region='';if(!['today','yesterday','rolling_3','rolling_7','rolling_14','rolling_30','last_7_complete','month_to_yesterday','this_month','previous_month','all','custom'].includes(state.preset))state.preset='this_month';if(state.preset==='custom'&&(!isIsoDate(state.since)||!isIsoDate(state.until)||state.since>state.until))state.preset='this_month';state.tax=q.has('tax')?q.get('tax')==='true':config.tax.enabled_by_default;setPeriod();}
async function load(reload=false){try{if(reload&&await checkVersion())return;const json=async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Não foi possível carregar os dados');return r.json();};const [c,s]=await Promise.all([json('./data/config.json'),json('./data/snapshot.json')]);if(s.account_id!==c.account_id||!Array.isArray(s.rows))throw Error('Dados de outra conta ou formato inválido');config=c;snapshot=s;rows=s.rows.map(r=>classify(r,c));if(!reload)readHash();if(!['auto','whatsapp','leads','seguidores','traffic'].includes(state.chart))state.chart='auto';if(reload&&state.preset!=='custom')setPeriod();render();}catch(e){if(snapshot){$('banner').textContent='Falha ao atualizar. A última coleta íntegra foi preservada.';}else clear($('main')).append(h('h1',null,'Dados indisponíveis'),h('p',null,e.message),button('Tentar novamente',()=>load()));}}
// Link compartilhado, voltar/avançar do navegador: relê período e filtros do endereço.
window.addEventListener('hashchange',()=>{if(!config)return;readHash();if(!['auto','whatsapp','leads','seguidores','traffic'].includes(state.chart))state.chart='auto';change();});
load();setInterval(()=>load(true),600000);
