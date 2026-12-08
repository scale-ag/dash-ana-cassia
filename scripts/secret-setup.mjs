// Entrada local temporária. O token é criptografado com Windows DPAPI do usuário atual.
// Nunca serve o segredo; nunca imprime o token. Não acessível pela rede externa.
import http from 'node:http';import {randomBytes} from 'node:crypto';import {spawn} from 'node:child_process';import {mkdir,writeFile,readFile} from 'node:fs/promises';
const dir='C:/workspace/ana-cassia-credentials',nonce=randomBytes(32).toString('hex'),origin='http://127.0.0.1:8790';
await mkdir(dir,{recursive:true});
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const page=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Conectar Meta · Dra. Ana de Cássia</title><style>body{background:#10121a;color:#edf0f8;font:16px system-ui;margin:0;display:grid;place-items:center;min-height:100vh}main{max-width:520px;background:#1a1e2a;border:1px solid #30394d;border-radius:18px;padding:32px}h1{font-size:26px}p{color:#adb6ca;line-height:1.6}input{box-sizing:border-box;width:100%;padding:14px;background:#10121a;color:white;border:1px solid #52617b;border-radius:8px;margin:12px 0}button{padding:14px 22px;background:#5274ed;color:white;border:0;border-radius:8px;font-weight:600}small{color:#adb6ca}</style><main><small>AGÊNCIA SCALE · CONEXÃO PROTEGIDA</small><h1>Dra. Ana de Cássia</h1><p>Cole a chave do usuário de sistema que tem acesso de leitura à conta <b>556723044427236</b>.</p><form method="post" action="/save" autocomplete="off"><input type="hidden" name="nonce" value="${nonce}"><label for="token">Chave de acesso Meta</label><input id="token" name="token" type="password" autocomplete="new-password" required minlength="20" maxlength="10000"><button type="submit">Salvar chave protegida</button></form><p>A chave será criptografada neste computador, fora do repositório. Ela será usada para testar a coleta da Meta e configurar o segredo META_ACCESS_TOKEN do dashboard no GitHub Actions.</p><small>Não cole a chave na conversa.</small></main></html>`;
let saved=false;
const server=http.createServer(async(req,res)=>{
 const respond=(status,text)=>{res.writeHead(status,headers);res.end(text);};
 if(req.headers.host!=='127.0.0.1:8790')return respond(403,'Origem não permitida');
 if(req.method==='GET'&&req.url==='/')return respond(200,saved?'<h1>Chave salva com proteção.</h1><p>Você pode voltar à conversa. Nenhuma chave é exibida aqui.</p>':page);
 if(req.method!=='POST'||req.url!=='/save'||req.headers.origin!==origin||saved)return respond(403,'Solicitação não permitida');
 let body='';for await(const chunk of req){body+=chunk;if(body.length>15000)return respond(413,'Entrada muito longa');}
 const form=new URLSearchParams(body),token=form.get('token')?.trim();if(form.get('nonce')!==nonce||!token||token.length<20||/\s/.test(token))return respond(400,'Chave inválida. Volte e confira a entrada.');
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$v=[Console]::In.ReadToEnd(); $s=ConvertTo-SecureString -String $v -AsPlainText -Force; ConvertFrom-SecureString -SecureString $s"],{windowsHide:true,stdio:['pipe','pipe','pipe']});
 let encrypted='';child.stdout.on('data',b=>encrypted+=b);child.stderr.resume();child.stdin.end(token);
 child.on('close',async code=>{if(code!==0||!encrypted.trim())return respond(500,'Não foi possível proteger a chave. Nenhum token foi salvo.');await writeFile(dir+'/meta-token.dpapi',encrypted.trim());saved=true;respond(200,'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Chave salva</title><h1>Chave salva com proteção.</h1><p>Volte à conversa e avise que concluiu. A chave não será exibida.</p></html>');});
});
server.listen(8790,'127.0.0.1',()=>console.log('Entrada protegida disponível em http://127.0.0.1:8790/'));
setTimeout(()=>server.close(),60*60*1000).unref();
