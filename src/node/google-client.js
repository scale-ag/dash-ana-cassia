export function createGoogleClient({accessToken,customerId,version='v25',loginCustomerId,fetcher=fetch}) {
 if(!accessToken||!/^\d{10}$/.test(customerId)||!/^v\d+$/.test(version))throw Error('Configuração Google Ads inválida');
 const headers={Authorization:'Bearer '+accessToken,'Content-Type':'application/json'};
 if(loginCustomerId){if(!/^\d{10}$/.test(loginCustomerId))throw Error('Conta administradora inválida');headers['login-customer-id']=loginCustomerId;}
 return async function query(gaql){
  if(!/^SELECT\s/i.test(gaql))throw Error('Somente consultas de leitura são permitidas');
  let pageToken;const rows=[];
  do{
   let response;
   for(let attempt=0;attempt<3;attempt++){
    response=await fetcher(`https://googleads.googleapis.com/${version}/customers/${customerId}/googleAds:search`,{method:'POST',headers,body:JSON.stringify({query:gaql,...(pageToken?{pageToken}:{})}),signal:AbortSignal.timeout(60000)});
    if(![429,500,502,503,504].includes(response.status)||attempt===2)break;
    await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
   }
   if(!response.ok){let codes=[];try{const body=await response.json();codes=(body.error?.details||[]).flatMap(d=>(d.errors||[]).map(e=>Object.values(e.errorCode||{}).join(',')));}catch{}throw Error(`Google Ads HTTP ${response.status}: ${codes.join(';').replace(/[^A-Z0-9_,;]/g,'').slice(0,220)}`);}
   const data=await response.json();rows.push(...(data.results||[]));pageToken=data.nextPageToken;
  }while(pageToken);
  return rows;
 };
}
