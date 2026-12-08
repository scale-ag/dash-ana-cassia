# Dashboard da Dra. Ana de Cássia

Dashboard Scale para a conta `act_556723044427236`, BM `1359030057577399`. Fonte Meta Ads, somente leitura. Layout PRC, componentes genéricos de datas, DOM, gráficos e cliente HTTP adaptados da MedClinic no commit `27fc638c8ce25114f46fe03694c667b710804b9a`. Não há dados, IDs ou integrações de outros clientes.

## Estado da entrega

Implementação local com prévia de dados reais de 01 a 06/12/2026 (232 registros anúncio/dia). Repositório privado criado: https://github.com/scale-ag/dash-ana-cassia (ainda vazio; código aguardando envio). Publicação, autenticação do usuário de sistema, primeira coleta direta e execução agendada ainda pendentes. Uma prévia nunca passa pela validação de produção.

Conferência da prévia com o agregado da conta via conexão oficial Meta: R$ 622,46 brutos, 57.703 impressões, 278 cliques no link e 60 conversas. Todos batem com a soma anúncio/dia. Imposto ligado: R$ 708,67; custo por conversa R$ 11,81. Desligado: R$ 10,37 por conversa. Dez testes passaram. Interface inspecionada em desktop e celular (390 px); ajuste móvel sem transbordamento horizontal. A comparação visual com o Gerenciador e o site de produção continua pendente.

Entrada protegida local: `node scripts/secret-setup.mjs`, em `http://127.0.0.1:8790/`. Criptografa com DPAPI do Windows em `C:/workspace/ana-cassia-credentials/meta-token.dpapi`, fora do repositório. Essa entrada não envia credenciais ao chat. Nunca versionar esse arquivo. O GitHub CLI não está autenticado; o conector GitHub atual não tem escrita na conta Scale. O navegador está autenticado como scale-ag.

## Fontes e configuração

- `config/dashboard.json`: conta, BM, fuso, moeda, mapa explícito de campanhas, imposto e periodicidade.
- Fuso da conta confirmado pela conexão Meta: **America/Los_Angeles**. O horário de coleta é exibido em Brasília; as datas das métricas seguem o fuso da conta.
- Início proposto: **01/11/2026**, ainda ajustável. Prévia inicial somente de dezembro, identificada na interface.
- Imposto: fator **1,1385**, mesmo padrão da PRC, uma única vez sobre gastos brutos e custos derivados. É regra de exibição da Scale; não substitui documento fiscal.
- WhatsApp: `onsite_conversion.messaging_conversation_started_7d`, uma unidade por resultado da fonte, sem contar cliques como conversa. Cartões: gasto, conversas iniciadas, custo por conversa, cliques no link e CPC.
- Captação: `lead` em campanhas dedicadas à conversão/formulário; eventos atribuídos pela Meta. Cartões: gasto, leads e CPL. Não há base de pacientes, agendamentos ou CRM conectada.
- Visitas ao perfil: campanha identificada pelo destino dos conjuntos. Perfil Instagram específico e métrica de seguidores ainda precisam ser validados antes de habilitar a aba Seguidores. Não substituir seguidores por visitas.
- Tráfego ao site: não atribuído automaticamente à captação. Campanhas e destinos desconhecidos ficam sem classificação.
- Atribuição: configuração de cada conjunto, `action_report_time=impression`.

## Comandos

Requer Node 22+, sem dependências npm.

```sh
npm test
npm run build -- --preview
npm run preview
```

A prévia abre em `http://127.0.0.1:8788/dash-ana-cassia/`. Se não houver coleta, mostra estado pendente sem números inventados.

Para produção, fornecer `META_ACCESS_TOKEN` apenas pelo ambiente protegido ou GitHub Actions secret. Nunca colocar tokens em argumentos, frontend, commits ou mensagens.

```sh
npm run collect
npm run build
npm run validate
```

## Publicação e operação

Destino proposto: `scale-ag/dash-ana-cassia`, branch `main`, GitHub Pages por Actions. Não confundir URL proposta com site já publicado.

O workflow `.github/workflows/deploy.yml` foi preparado com cron a cada dez minutos e acionamento manual. A agenda do GitHub pode atrasar; **cron-job.org ainda não configurado**. Ao habilitar o disparo externo a cada dez minutos, remover a agenda equivalente do GitHub para não duplicar coletas. No cron-job.org, usar POST `https://api.github.com/repos/scale-ag/dash-ana-cassia/actions/workflows/deploy.yml/dispatches`, body `{"ref":"main"}`, cabeçalho `Accept: application/vnd.github+json`, `Content-Type: application/json`, e `Authorization` com credencial protegida restrita a Actions deste repositório. Conferir se já existe agenda antes de criar.

Segredo: `META_ACCESS_TOKEN`, de usuário de sistema autorizado a ler esta conta. Variável `PUBLIC_DATA_APPROVED=true` somente após autorização do cliente para exposição dos agregados e nomes de campanhas. GitHub Pages público não fornece autenticação; conhecer a URL não é controle de acesso.

O coletor lê anúncio/dia com paginação completa, reprocessa 28 dias e substitui toda a janela para evitar duplicação ou manter registros removidos. Concilia gasto com o nível da conta. Só grava snapshot completo por renomeação atômica. Falha em coleta, validação ou publicação preserva o site anterior e seu horário original. Dados reais ficam em `.work/` e no artefato Pages, nunca em commits.

Para recuperação, corrigir acesso/configuração e disparar o workflow manual. Para carga integral, rodar o coletor sem snapshot anterior em uma área de trabalho nova. Não apagar o último site íntegro. Renovar o secret caso o token seja revogado. O botão do painel apenas recarrega os dados publicados.

## Conferência pendente

Comparar 01–06/12/2026 no Gerenciador e no site publicado: gasto bruto, conversas, cliques, leads, impostos ligado/desligado, fuso, filtros e hierarquia. Confirmar identidade do Instagram. Observar uma execução realmente disparada pela agenda antes de afirmar atualização automática verificada.
