import {setTimeout as sleep} from 'node:timers/promises';
const url='https://scale-ag.github.io/dash-ana-cassia/data/';
export const sources=['snapshot','google'];
export function timestamp(key,data){
 const meta=key==='snapshot';
 const id=meta?data.account_id:data.customer_id;
 const time=Date.parse(data.generated_at);
 if(data.kind!=='production'||id!==(meta?'556723044427236':'6372377933')||
    !Number.isFinite(time)||!Array.isArray(meta?data.rows:data.campaigns))
   throw Error('Base inválida para '+key);
 return time;
}
export function needsRefresh(times,now=Date.now()){
 return times.length!==2||times.some(t=>!Number.isFinite(t)||now-t>=15*60000||t>now+60000);
}
export async function loadPublic(key,get=fetch,delay=sleep){
 for(let attempt=0;attempt<3;attempt++){
   try{
     const r=await get(url+key+'.json?check='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(12000)});
     if(!r.ok)throw Error('HTTP '+r.status);
     const data=await r.json();
     timestamp(key,data);
     return data;
   }catch(error){
     if(attempt===2) throw error;
     await delay(2000*(attempt+1));
   }
 }
}
export function canPublish(next,current,now=Date.now()){
 return next.length===2 && current.length===2 && next.every((t,i)=>Number.isFinite(t)&&t>=current[i]&&t<=now+60000)
   && next.some((t,i)=>t>current[i]&&now-t<10*60000);
}
