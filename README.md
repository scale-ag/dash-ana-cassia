# Dashboard da Dra. Ana de Cássia

Produção: https://scale-ag.github.io/dash-ana-cassia/
Repositório: https://github.com/scale-ag/dash-ana-cassia, branch main.

## Estado verificado

Publicação pública autorizada por Hiago. Primeira coleta e publicação concluídas no workflow 47960051774, commit 73b8618dbf605cd0b6a963c3ea2d9a345f78f45f, em 07/12/2026 às 22:09 (Brasília). Consulte o HEAD e a execução mais recente para o estado atual.

Carga real inicial: 1.473 registros de anúncio/dia, de 01/11 a 07/12/2026; R$ 5.148,09 conciliados exatamente com o agregado da conta. Período fechado de 01 a 06/12: R$ 622,46 brutos, 60 conversas, 278 cliques no link e 57.703 impressões, iguais à conexão oficial Meta. Com imposto: R$ 708,67 e R$ 11,81 por conversa; sem imposto: R$ 10,37 por conversa.

A versão inicial passou dez testes localmente e no GitHub; a revisão das abas regionais passou doze testes localmente. Interface revisada em desktop e celular (390 px). No site público, período personalizado, imposto, filtro regional e hierarquia até anúncio verificados; sem erros de console. Comparação visual com o Gerenciador ainda pendente.

## Fontes e regras

- Conta act_556723044427236, BM 1359030057577399, moeda BRL.
- Fuso dos dias: America/Los_Angeles, confirmado na conta. Horário da coleta exibido em Brasília.
- Histórico desde 01/11/2026, adotado na ausência de outra data; ajustável.
- Meta Ads somente leitura. Google Ads tem coleta e visualização próprias; CRM e dados de pacientes não são coletados.
- WhatsApp: onsite_conversion.messaging_conversation_started_7d. Conversas e custo por conversa apresentados separadamente dos leads.
- Captação: lead nas campanhas dedicadas a conversão/formulário. Leads e CPL calculados somente com as campanhas desse funil.
- Tráfego e perfil separados. A aba Seguidores permanece visível, sem campanha cadastrada; sua métrica fica indisponível até validar o perfil Instagram e o evento; visitas e cliques não substituem seguidores.
- Mapa por IDs de campanha e validação dos destinos dos conjuntos. Casos desconhecidos ficam sem classificação.
- Atribuição dos conjuntos, action_report_time=impression.
- Imposto: gasto bruto × 1,1385, uma única vez, mesmo padrão PRC. Custos ponderados pela soma dos resultados, nunca média dos custos individuais. Regra de exibição, sem substituir documento fiscal.

## Arquivos

- config/dashboard.json: conta, BM, fuso, funis, imposto e coleta.
- scripts/collect.mjs: carga inicial, paginação, conciliação e reprocessamento de 28 dias.
- scripts/fetch-base.mjs: recupera o snapshot publicado para atualização incremental.
- scripts/build.mjs e scripts/validate.mjs: geram e validam a publicação.
- src/web/app.js e src/web/shared/model.js: interface e cálculos.
- .github/workflows/deploy.yml: coleta e publicação.
- .github/workflows/ci.yml: testes.
- docs/REPASSE-CLAUDE.md: prompt de manutenção.
- .github/workflows/bootstrap.yml: instalação manual de pacote revisado; não acessa o token Meta.

Layout PRC; componentes genéricos adaptados da MedClinic no commit 27fc638c8ce25114f46fe03694c667b710804b9a, sem dados ou IDs de outros clientes.

## Comandos

Node 22+, sem dependências npm.

```sh
npm test
npm run build -- --preview
npm run preview
```

Prévia local: http://127.0.0.1:8788/dash-ana-cassia/. Sem coleta, mostra estado pendente.

Produção, com META_ACCESS_TOKEN apenas em ambiente protegido:

```sh
npm run collect
npm run build
npm run validate
```

Não colocar tokens em argumentos, commits, frontend ou mensagens. A validação bloqueia dados de prévia e snapshots incompletos ou vencidos.

## Publicação e atualização

GitHub Pages por Actions, branch main. Segredo META_ACCESS_TOKEN validado; variável PUBLIC_DATA_APPROVED=true registra autorização pública. Acesso a GitHub Actions e ao usuário de sistema Meta deve ser concedido pela empresa ao gestor; este documento não concede acesso.

Agenda externa ativa no cron-job.org: https://console.cron-job.org/jobs/9031847, a cada dez minutos (*/10 * * * *, America/Sao_Paulo). POST para https://api.github.com/repos/scale-ag/dash-ana-cassia/actions/workflows/deploy.yml/dispatches, body {"ref":"main"}. Cabeçalhos Content-Type application/json, Accept application/vnd.github+json e Authorization protegido. A agenda nativa do GitHub foi removida para evitar duplicidade. O GitHub ainda pode levar algum tempo para executar e publicar após o disparo.

Token GitHub Ana Cassia cron-job Actions: apenas Actions read/write e Metadata read-only de scale-ag/dash-ana-cassia; sem permissões de conta, conteúdo ou outros repositórios privados. Responsável: Hiago/Scale. Expiração: 07/03/2027. Renovar no GitHub e atualizar o cabeçalho protegido do agendador antes dessa data. Não registrar o valor em documentação.

Atualização manual: Actions → Atualizar dashboard Ana → Run workflow → main. O botão do painel apenas recarrega os dados já publicados.

O coletor substitui toda a janela reprocessada, sem duplicar registros, e grava por renomeação atômica após conciliar o gasto. Falhas preservam o site anterior e seu horário de coleta. Dados agregados ficam no artefato Pages, fora dos commits.

Recuperação: corrigir acesso/configuração e executar novamente. Para carga integral, usar área de trabalho nova sem snapshot anterior; preservar o último site íntegro. Se o token for revogado, renovar o secret no GitHub. Nunca publicar a credencial.

## Pendências identificadas

Validar identidade do Instagram antes de habilitar seguidores e comparar visualmente o período fechado no Gerenciador. A conferência numérica já foi feita pela conexão oficial Meta.


Operação externa configurada em 07/12/2026: cron-job.org 9031847, POST a cada 10 minutos para o workflow deploy.yml na main. Token Ana Cassia cron-job Actions, limitado a Actions read/write e Metadata read-only de scale-ag/dash-ana-cassia; responsável Hiago/Scale; validade até 07/03/2027. Valor guardado apenas no cabeçalho Authorization do serviço. Agenda equivalente do GitHub removida para evitar duplicidade. Layout de produção também conferido em 390 px, sem transbordamento. Novembro: captação R$ 380,17 brutos, 14 leads, CPL R$ 27,16; com imposto R$ 432,82 e CPL R$ 30,92.

Execução automática observada: cron-job.org em 07/12/2026 às 22:30:14 (Brasília), HTTP 204; workflow 47963087244, código 92fe5be. Snapshot público atualizado às 22:30:35, com reprocessamento desde 09/11, sem duplicações e conciliação de R$ 3.933,28 no intervalo reprocessado. A primeira carga completa permaneceu preservada desde 01/11.

Interface ajustada a pedido de Hiago: Visão geral + Seguidores + Bahia + Alagoas + Telemedicina. Seguidores sempre visível, com aviso de ausência de campanha. Gasto total, cliques no link e CPC são os três primeiros cartões de todas as abas. Abas regionais incluem todos os funis da região, com conversas e leads separados. Hierarquia preserva nomes exatos e IDs nos três níveis, com gasto, cliques e CPC em cada resumo. Campanha histórica de Pernambuco aparece apenas na Visão geral. Mapa explícito de IDs e nomenclaturas em config/dashboard.json; nunca usar apenas o nome como chave.
