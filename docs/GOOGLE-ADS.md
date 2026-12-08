# Google Ads — Dra. Ana

Conta 637-237-7933 (Dra Ana Pediatra - Maceió). Projeto Google Cloud exclusivo: Ana Cassia Dashboard, quixotic-tesla-517101-c2. Fuso America/Maceio, moeda BRL. Histórico previsto desde 01/11/2026. Google fica em google.html; nunca entra na Visão geral da Meta.

## Coleta

scripts/collect-google.mjs usa OAuth offline e Google Ads API v25. O segredo GOOGLE_ADS_OAUTH é um JSON com client_id, client_secret e refresh_token. Nunca salvar esse valor em código, artefatos públicos ou logs. A autorização da Valdirene foi aprovada expressamente por Hiago em 07/12/2026. O escopo Google adwords também permite edição; src/node/google-client.js só aceita SELECT e fixa o customer configurado. Não existe endpoint de mutação no coletor.

Coleta por dia, campanha, grupo, palavras-chave e localização de presença. Inventário atual de palavras-chave e segmentação geográfica é separado do desempenho histórico. Conversões são metrics.conversions, preservando frações; ações de conversão não somam custo novamente. CPA e CPC são ponderados, divisor zero fica indisponível. Não aplicar o fator de imposto Meta ao Google.

Conciliação do agregado de campanhas contra customer para gasto, cliques, impressões e conversões. Reprocessamento dos últimos 28 dias sem duplicação. Atualização a cada dez minutos pelo mesmo workflow, com falha do Google preservando a última coleta válida e aviso de atraso na interface. A configuração ou publicação com dados pendentes não equivale a integração concluída.

## Autorização local

Criar cliente OAuth do tipo computador no projeto próprio. Baixar o JSON pelo Google Cloud e executar `node scripts/authorize-google.mjs CAMINHO_JSON`. O auxiliar abre apenas 127.0.0.1:8789, usa state e PKCE e grava o resultado em .work/google-oauth.json (ignorado pelo Git). A interface local permite copiar para o segredo GitHub sem mostrar o valor. Encerrar o auxiliar após salvar e validar o segredo. O app OAuth deve estar em produção para evitar expiração de sete dias do modo de teste. Permissões ou alertas de segurança são concluídos conforme autorização do usuário.

## Referência de conferência

Google Ads, período fechado 01–06/12/2026, consultado pela sessão Valdirene: R$ 261,96, 38 cliques, 280 impressões, 8 conversões, CPC R$ 6,89 e CPA R$ 32,74. Campanha: [AMA] [SEARCH] [Maceio] - LP Imunid. Suplem. e Alergia. A ação Whatsapp aparece como secundária nas configurações; conferir a coluna Conversões e metas específicas da campanha, sem substituir por Todas as conversões. Primeira coleta real conciliada em 08/12/2026: os totais de 01-06/12 coincidem com essa referência. OAuth em produção, acesso Exploração aprovado e segredo GOOGLE_ADS_OAUTH salvo no GitHub.

Tabelas de palavras-chave não equivalem a termos pesquisados. Localizações alcançadas usam presença; alvos de campanha são configuração atual e podem incluir raio, cidades e exclusões. As tabelas de localidades e ações não têm segmentação por grupo; isso é indicado na interface.
