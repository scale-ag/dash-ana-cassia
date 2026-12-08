// Componentes visuais no padrão Scale (mesma linguagem do dashboard da Clínica PRC).
// Só apresentação: nenhum cálculo de métrica acontece aqui.
import {h,clear} from './dom.js';
import {formatDateBR} from './shared/dates.js';

export const PRESETS=[['today','Hoje'],['yesterday','Ontem'],['rolling_7','Últimos 7 dias'],['this_month','Este mês'],['previous_month','Mês anterior'],['all','Todo período'],['custom','Personalizado']];
export const NAV_ICONS={geral:'◱',bahia:'◨',alagoas:'◧',telemedicina:'✚',seguidores:'♥',google:'◎'};

export function navItem(key,label,active,attrs={}){
 const tag=attrs.href?'a':'button';
 return h(tag,{class:'nav-item'+(active?' active':''),'aria-current':active?'page':false,type:tag==='button'?'button':undefined,...attrs},h('span',{class:'ic','aria-hidden':'true'},NAV_ICONS[key]||'•'),h('span',null,label));
}

export function btn(label,fn,cls=''){return h('button',{type:'button',class:('btn '+cls).trim(),onClick:fn},label);}

// Fecha o seletor de período ao clicar fora (registrado uma única vez).
let outsideBound=false;
function bindOutside(){if(outsideBound)return;outsideBound=true;document.addEventListener('click',e=>{for(const p of document.querySelectorAll('.period-picker')){if(!p.contains(e.target)){const pop=p.querySelector('.period-pop');if(pop&&!pop.hidden){pop.hidden=true;p.querySelector('.period-btn')?.setAttribute('aria-expanded','false');}}}});document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const pop of document.querySelectorAll('.period-pop'))pop.hidden=true;});}

/** Seletor de período estilo PRC: botão 🗓 com o intervalo + painel com atalhos e datas. */
export function periodPicker({preset,since,until,min,max,onPreset,onCustom}){
 bindOutside();
 const presetLabel=(PRESETS.find(p=>p[0]===preset)||PRESETS[3])[1];
 const pop=h('div',{class:'period-pop',hidden:true,role:'dialog','aria-label':'Selecionar período'});
 const trigger=h('button',{type:'button',class:'btn period-btn','aria-haspopup':'dialog','aria-expanded':'false',onClick:()=>{pop.hidden=!pop.hidden;trigger.setAttribute('aria-expanded',String(!pop.hidden));}},
  h('span',{class:'period-ic','aria-hidden':'true'},'🗓'),h('span',{class:'period-label'},`${formatDateBR(since)} – ${formatDateBR(until)} · ${presetLabel}`),h('span',{class:'period-caret','aria-hidden':'true'},'▾'));
 const presets=h('div',{class:'pp-presets'},...PRESETS.filter(p=>p[0]!=='custom').map(([id,label])=>h('button',{type:'button',class:'pp-preset'+(id===preset?' active':''),onClick:()=>{pop.hidden=true;onPreset(id);}},label)));
 const from=h('input',{type:'date',value:since,min,max,'aria-label':'De'}),to=h('input',{type:'date',value:until,min,max,'aria-label':'Até'});
 const range=h('div',{class:'pp-range'},`${formatDateBR(since)} – ${formatDateBR(until)}`);
 const sync=()=>{range.textContent=`${from.value?formatDateBR(from.value):'—'} – ${to.value?formatDateBR(to.value):'—'}`;};from.addEventListener('input',sync);to.addEventListener('input',sync);
 const dates=h('div',{class:'pp-dates'},h('label',{class:'pp-field'},h('span',null,'De'),from),h('label',{class:'pp-field'},h('span',null,'Até'),to),h('p',{class:'pp-hint'},'Escolha as datas e clique em Aplicar para um intervalo personalizado.'));
 pop.append(h('div',{class:'pp-body'},presets,dates),h('div',{class:'pp-foot'},range,h('div',{class:'pp-actions'},btn('Cancelar',()=>{pop.hidden=true;}),btn('Aplicar',()=>{pop.hidden=true;onCustom(from.value,to.value);},'primary'))));
 return h('div',{class:'period-picker'},trigger,pop);
}

/** Chave ON/OFF do imposto Meta (mesmo visual da PRC). */
export function taxToggle(on,title,onChange){
 return h('button',{type:'button',class:'tax-toggle',role:'switch','aria-checked':String(on),title,onClick:()=>onChange(!on)},h('span',{class:'toggle-track','aria-hidden':'true'},h('span',{class:'toggle-thumb'})),h('span',{class:'toggle-label'},'Imposto Meta'));
}

export function updatedLabel(prefix,text){return h('div',{class:'updated'},prefix,h('br'),h('strong',null,text));}

/** Etapa do funil de indicadores: rótulo, valor principal e secundários à direita. */
export function step(label,value,cls='',secs=[]){
 return h('div',{class:('step '+cls).trim()},h('div',{class:'step-main'},h('div',{class:'m-label'},label),h('div',{class:'m-val'},value)),secs.length?h('div',{class:'secs'},...secs.map(([l,v])=>h('div',null,h('span',{class:'s-label'},l),h('span',{class:'s-val'},v)))):null);
}

export function secTitle(text){return h('h2',{class:'sec-title'},text);}

/** Avisos no topo, em blocos com ícone. */
export function notices(node,messages,kind='warn'){
 clear(node);for(const text of messages)node.append(h('div',{class:'notice notice-'+kind},h('span',{class:'notice-icon','aria-hidden':'true'},'!'),h('span',null,text)));
}

/** Cor de heatmap por coluna (intensidade proporcional ao máximo da coluna). */
export function heat(value,max,color){
 if(!(value>0)||!(max>0))return undefined;
 const pct=Math.round(12+58*Math.min(1,value/max));
 return `background:color-mix(in srgb,var(${color}) ${pct}%,transparent)`;
}

export function pageFoot(text){return h('p',{class:'page-foot'},text);}

// Fecha o menu lateral (celular) ao tocar fora dele.
document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.classList.contains('scrim'))document.body.classList.remove('nav-open');});
