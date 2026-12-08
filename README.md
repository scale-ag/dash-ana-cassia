# Dashboard da Dra. Ana de Cássia

Produção: https://scale-ag.github.io/dash-ana-cassia/
Repositório: https://github.com/scale-ag/dash-ana-cassia, branch main.

## Estado verificado

Publicação pública autorizada por Hiago. Primeira coleta e publicação concluídas no workflow 47960051774, commit 73b8618dbf605cd0b6a963c3ea2d9a345f78f45f, em 07/12/2026 às 22:09 (Brasília). Consulte o HEAD e a execução mais recente para o estado atual.

Carga real inicial: 1.473 registros de anúncio/dia, de 01/11 a 07/12/2026; R$ 5.148,09 conciliados exatamente com o agregado da conta. Período fechado de 01 a 06/12: R$ 622,46 brutos, 60 conversas, 278 cliques no link e 57.703 impressões, iguais à conexão oficial Meta. Com imposto: R$ 708,67 e R$ 11,81 por conversa; sem imposto: R$ 10,37 por conversa.

Dez testes passaram localmente e no GitHub. Interface revisada em desktop e celular (390 px). No site público, período personalizado, imposto, filtro regional e hierarquia até anúncio verificados; sem erros de console. Comparação visual com o Gerenciador ainda pendente.

## Fontes e regras

- Conta act_556723044427236, BM 1359030057577399, moeda BRL.
- Fuso dos dias: America/Los_Angeles, confirmado na conta. Horário da coleta exibido em Brasília.
- Histórico desde 01/11/2026, adotado na ausência de outra data; ajustável.
- Meta Ads somente leitura. Sem Google Ads, CRM ou dados de pacientes.
- WhatsApp: onsite_conversion.messaging_conversation_started_7d. Cartões: gasto, conversas iniciadas, custo por conversa, cliques no link e CPC.
- Captação: lead nas campanhas dedicadas a conversão/formulário. Cartões: gasto, leads e CPL.
- Tráfego e perfil separados. Seguidores indisponíveis até validar o perfil Instagram e a métrica; visitas e cliques não substituem seguidores.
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

Agenda nativa configurada nos minutos 3, 13, 23, 33, 43 e 53 de cada hora. A fila do GitHub pode atrasar execuções. A primeira execução manual foi verificada. Confira o evento schedule no Actions para confirmar execução agendada efetiva.

cron-job.org ainda não configurado: requer credencial GitHub protegida limitada a Actions deste repositório. Não reutilizar credenciais de outros clientes. Antes de cadastrar, verificar agenda equivalente. POST https://api.github.com/repos/scale-ag/dash-ana-cassia/actions/workflows/deploy.yml/dispatches, body {"ref":"main"}, Content-Type application/json, Accept application/vnd.github+json, Authorization em cabeçalho protegido. Quando o disparo externo estiver validado, remover a agenda equivalente do GitHub para evitar duplicidade. Registrar responsável e validade da credencial.

Atualização manual: Actions → Atualizar dashboard Ana → Run workflow → main. O botão do painel apenas recarrega os dados já publicados.

O coletor substitui toda a janela reprocessada, sem duplicar registros, e grava por renomeação atômica após conciliar o gasto. Falhas preservam o site anterior e seu horário de coleta. Dados agregados ficam no artefato Pages, fora dos commits.

Recuperação: corrigir acesso/configuração e executar novamente. Para carga integral, usar área de trabalho nova sem snapshot anterior; preservar o último site íntegro. Se o token for revogado, renovar o secret no GitHub. Nunca publicar a credencial.

## Pendências identificadas

Validar identidade do Instagram antes de habilitar seguidores, comparar visualmente o período fechado no Gerenciador e habilitar cron externo apenas com credencial restrita. Distinguir agenda configurada de execução automática observada.

Agenda externa preparada e desativada: https://console.cron-job.org/jobs/9031847 (10 minutos). Falta somente a credencial GitHub restrita e o teste do disparo. Manter desativada ate validar e remover a agenda GitHub equivalente.
