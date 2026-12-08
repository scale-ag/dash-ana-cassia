Vou assumir a manutenção do dashboard da Dra. Ana de Cássia da Agência Scale. Repositório https://github.com/scale-ag/dash-ana-cassia, branch main. Produção confirmada em https://scale-ag.github.io/dash-ana-cassia/. Primeira publicação: commit 73b8618dbf605cd0b6a963c3ea2d9a345f78f45f, workflow 47960051774 concluído com sucesso. Confira o HEAD e a execução mais recente.

Leia README.md, config/dashboard.json, scripts/collect.mjs, scripts/fetch-base.mjs, src/web/app.js, src/web/shared/model.js e .github/workflows/deploy.yml. Conta act_556723044427236, BM 1359030057577399, BRL, fuso America/Los_Angeles; horário de coleta em Brasília. Histórico desde 01/11/2026 e reprocessamento de 28 dias. WhatsApp usa onsite_conversion.messaging_conversation_started_7d; leads usam lead em campanhas dedicadas; tráfego e perfil ficam separados. Seguidores aguardam validação. Imposto: bruto × 1,1385, uma única vez.

Preserve os três primeiros cartões nesta ordem: gasto total, cliques no link e CPC. Conversas e leads ficam separados em todas as regiões; filtros e hierarquia campanha → conjunto → anúncio no padrão PRC. Segredo META_ACCESS_TOKEN em GitHub Actions; PUBLIC_DATA_APPROVED=true registra autorização pública. Nunca expor credenciais.

Coleta e publicação por GitHub Actions, disparadas pelo cron-job.org 9031847 a cada dez minutos. Agenda nativa removida para evitar duplicidade. Token GitHub exclusivo, Actions read/write somente neste repositório, protegido no cabeçalho Authorization; expira em 07/03/2027. Responsável pela renovação: Hiago/Scale.

Conferência: 01 a 06/12/2026, R$ 622,46 brutos, 60 conversas, 278 cliques e 57.703 impressões, iguais ao agregado da conexão oficial Meta. Imposto ligado: R$ 708,67 e R$ 11,81 por conversa; desligado: R$ 10,37 por conversa. Site público, filtros e hierarquia testados; dez testes passaram. Comparação visual no Gerenciador pendente.

Node 22+, sem dependências npm. Rode npm test, npm run build -- --preview e npm run preview. Produção: npm run collect, npm run build e npm run validate. Prévia não pode passar como produção; falhas preservam a última publicação. Aguarde meu pedido de mudança.


Operação externa configurada em 07/12/2026: cron-job.org 9031847, POST a cada 10 minutos para o workflow deploy.yml na main. Token Ana Cassia cron-job Actions, limitado a Actions read/write e Metadata read-only de scale-ag/dash-ana-cassia; responsável Hiago/Scale; validade até 07/03/2027. Valor guardado apenas no cabeçalho Authorization do serviço. Agenda equivalente do GitHub removida para evitar duplicidade. Layout de produção também conferido em 390 px, sem transbordamento. Novembro: captação R$ 380,17 brutos, 14 leads, CPL R$ 27,16; com imposto R$ 432,82 e CPL R$ 30,92.

Execução automática observada: cron-job.org em 07/12/2026 às 22:30:14 (Brasília), HTTP 204; workflow 47963087244, código 92fe5be. Snapshot público atualizado às 22:30:35, com reprocessamento desde 09/11, sem duplicações e conciliação de R$ 3.933,28 no intervalo reprocessado. A primeira carga completa permaneceu preservada desde 01/11.

Interface ajustada a pedido de Hiago: Visão geral + Seguidores + Bahia + Alagoas + Telemedicina. Seguidores sempre visível, com aviso de ausência de campanha. Gasto total, cliques no link e CPC são os três primeiros cartões de todas as abas. Abas regionais incluem todos os funis da região, com conversas e leads separados. Hierarquia preserva nomes exatos e IDs nos três níveis, com gasto, cliques e CPC em cada resumo. Campanha histórica de Pernambuco aparece apenas na Visão geral. Mapa explícito de IDs e nomenclaturas em config/dashboard.json; nunca usar apenas o nome como chave.
## Atualização autoritativa — revisão de 08/12/2026

Use este bloco como prompt de repasse; ele prevalece sobre os registros anteriores deste documento.

Vou assumir a manutenção do dashboard Dra. Ana, repositório https://github.com/scale-ag/dash-ana-cassia, main. Leia docs/REVISAO-2026-12-08.md e confirme o HEAD. Revisão publicada no workflow 48044215390, ambas as coletas bem-sucedidas, 27 testes aprovados. Nota técnica 97/100.

Meta: act_556723044427236, BRL, America/Los_Angeles. Google: 6372377933, BRL, America/Maceio. Histórico desde 01/11/2026, reprocessamento 28 dias. Meta esquema 2 inclui landing_page_views; não descarte os primeiros dias. Visão geral só Meta, Google separado. Preserve primeiros cartões Meta gasto/cliques/CPC, resultados e custos separados por funil. Imposto Meta bruto × 1,1385 uma vez; nunca no Google. Não substitua seguidores por visitas ao perfil. Não há campanha dedicada a seguidores no mapa validado.

WhatsApp usa onsite_conversion.messaging_conversation_started_7d; captação usa lead nas campanhas dedicadas. Não somar eventos secundários de outro funil. Google usa metrics.conversions, não all_conversions nem CRM. Novembro: Meta R$ 4.410,07, 3.099 cliques, 399.541 impressões, 575 visitas à página; WhatsApp 361 conversas / R$ 3.839,08 do funil; leads 14 / R$ 380,17. Google R$ 1.520,057372, 229 cliques, 1.970 impressões e 30 conversões. Conciliação API Meta por campanha e Google por dia, sem diferenças.

Filtros em cascata limpam seleções inválidas; gráfico selecionável; métricas completas nas tabelas e hierarquia. Palavras-chave históricas incluem pausadas/removidas; segmentação atual separada de locais alcançados. JS/CSS versionados; interface detecta novas versões. Leia src/web/shared/review-model.js e src/web/version.js antes de alterar.

Node 22+, npm test, npm run build -- --preview e npm run preview. Produção: fetch-base, coletores, build e validate. Falha preserva cada fonte independentemente; publicação exige pelo menos uma fonte recente e valida ambas. Verifique desktop, celular, site público e execução recorrente após mudanças.

Segredos GitHub META_ACCESS_TOKEN e GOOGLE_ADS_OAUTH; PUBLIC_DATA_APPROVED=true já autorizado. Google OAuth em produção, acesso Exploração, projeto quixotic-tesla-517101-c2. Nunca exponha credenciais. Cron-job.org 9031847 a cada 10 minutos; não duplique a agenda. Token de disparo limitado ao repositório, expiração registrada 07/03/2027, responsável Hiago/Scale. Aguarde meu pedido de mudança.

---

