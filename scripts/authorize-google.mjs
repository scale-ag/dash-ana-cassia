// Local, one-time OAuth setup. Credentials stay in ignored .work/.
import http from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
const input=process.argv[2];
if(!input)throw Error('Informe o JSON do cliente OAuth baixado do Google Cloud');
const client=JSON.parse(await readFile(input,'utf8')).installed;
if(!client?.client_id||!client?.client_secret)throw Error('Use um cliente OAuth para computador');
const state=randomBytes(32).toString('hex'),verifier=randomBytes(48).toString('base64url');
let credential=null,authorized=false;
if(process.argv.includes('--resume')){
 credential=JSON.parse(await readFile('.work/google-oauth.json','utf8'));
 if(credential.client_id!==client.client_id||!credential.refresh_token)throw Error('Autorização salva divergente');
 authorized=true;
}
const port=8789,redirect='http://127.0.0.1:'+port+'/oauth/callback';
const page=body=>'<!doctype html><meta charset="utf-8"><title>Conectar Google — Ana Cassia</title><style>body{font:18px system-ui;max-width:750px;margin:60px auto;padding:24px}button,a{font:inherit;padding:12px}</style>'+body;
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Type','text/html; charset=utf-8');
 if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);res.end();return;}
 const url=new URL(req.url,redirect);
 try{
  if(url.pathname==='/'){
   const params=new URLSearchParams({client_id:client.client_id,redirect_uri:redirect,response_type:'code',scope:'https://www.googleapis.com/auth/adwords',access_type:'offline',prompt:'consent',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',login_hint:'valdirenetuao23@gmail.com'});
   res.end(page('<h1>Dashboard da Dra. Ana — Google Ads</h1><p>Autorizar a coleta da conta 637-237-7933 pelo usuário Valdirene. O código do coletor executa somente consultas de leitura.</p><a href="https://accounts.google.com/o/oauth2/v2/auth?'+params.toString().replaceAll('&','&amp;')+'">Autorizar no Google</a>'));return;
  }
  if(url.pathname==='/oauth/callback'){
   if(authorized||url.searchParams.get('state')!==state||!url.searchParams.get('code'))throw Error('Retorno OAuth inválido');
   const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:client.client_id,client_secret:client.client_secret,code:url.searchParams.get('code'),code_verifier:verifier,redirect_uri:redirect,grant_type:'authorization_code'}),signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw Error('Falha na autorização: HTTP '+response.status);
   const data=await response.json();if(!data.refresh_token)throw Error('Google não retornou autorização offline');
   credential={client_id:client.client_id,client_secret:client.client_secret,refresh_token:data.refresh_token};
   await mkdir('.work',{recursive:true});await writeFile('.work/google-oauth.json',JSON.stringify(credential),{mode:0o600});authorized=true;
   res.writeHead(303,{Location:'/ready'});res.end();console.log('Autorização salva em .work/google-oauth.json; nenhuma credencial foi registrada no log.');return;
  }
  if(url.pathname==='/ready'&&authorized){res.end(page('<h1>Google conectado</h1><p>A autorização foi salva localmente. Próximo passo: salvar como segredo GOOGLE_ADS_OAUTH no repositório scale-ag/dash-ana-cassia.</p><button id="copy">Copiar autorização para o cofre GitHub</button><p id="status"></p><script>document.getElementById("copy").onclick=async()=>{const r=await fetch("/credential",{method:"POST",headers:{"X-Setup-State":"'+state+'"}});if(!r.ok)throw Error("Falha");await navigator.clipboard.writeText(await r.text());document.getElementById("status").textContent="Autorização copiada. Salve apenas no campo Secret do GitHub."}</script>'));return;}
  if(url.pathname==='/credential'&&req.method==='POST'&&authorized&&req.headers['x-setup-state']===state){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(credential));return;}
  res.writeHead(404);res.end('Página não encontrada');
 }catch(e){res.writeHead(400);res.end(page('<h1>Não foi possível concluir</h1><p>Confira a autorização no Google e reinicie o fluxo local.</p>'));console.error('Falha na configuração OAuth; credenciais não exibidas.');}
});
server.listen(port,'127.0.0.1',()=>console.log('Configuração local: http://127.0.0.1:'+port));
