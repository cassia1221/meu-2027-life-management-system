# Menos Feed, Mais Vida

Aplicativo pessoal de cultura, conhecimento e vida fora da tela, com programa de doze meses, agenda, biblioteca de estudo e caderno próprio. Funciona no iPhone, em outros celulares e no computador, inclusive sem internet.

Endereço, depois da publicação: https://cassia1221.github.io/meu-2027-life-management-system/menos-feed/

## Publicar

A publicação é manual. No GitHub, abra a aba **Actions**, escolha **Publicar** e toque em **Run workflow**. O mesmo procedimento publica o Meu 2027 e este aplicativo.

Se o Meu 2027 já esteve aberto no mesmo navegador, abra-o uma vez depois da publicação e toque em **Atualizar** quando o aviso aparecer. A versão antiga dele ainda não conhece o novo endereço e pode exibir a própria tela no lugar.

## Instalar no iPhone

1. Abra o endereço no Safari.
2. Toque em Compartilhar e em **Adicionar à Tela de Início**.
3. Abra pelo ícone e faça ali a configuração inicial, porque o iPhone separa os dados do aplicativo instalado dos dados do Safari.

Abra uma vez com internet. Depois disso, os textos funcionam sem conexão, e cada fotografia fica guardada quando é vista pela primeira vez.

## Onde ficam os dados

Tudo o que você registra fica no próprio aparelho. Limpar os dados do navegador ou remover o aplicativo apaga os registros, e por isso convém baixar o backup em **Ajustes** com regularidade. O arquivo de backup restaura o conteúdo em qualquer aparelho. Nunca envie esse arquivo para o GitHub, pois o repositório é público.

## Lembretes e calendários

O aplicativo avisa dez minutos antes enquanto estiver aberto. Um site não consegue disparar avisos com o aplicativo fechado sem um servidor próprio, de modo que o caminho confiável é exportar a agenda em **Ajustes**: o arquivo `.ics` leva os alarmes para o Calendário do iPhone, para o Google Agenda ou para o Outlook. Trata-se de cópia, e não de sincronização: alterações posteriores exigem nova exportação.

## Conta e sincronização (opcional)

Sem configuração, o aplicativo é inteiramente local e informa isso em **Ajustes**. Para usar os mesmos dados em mais de um aparelho:

1. Crie um projeto em https://supabase.com.
2. No **SQL Editor**, execute o conteúdo de `supabase/migrations/20270101000000_menos_feed.sql`. Ele cria a tabela e as regras pelas quais cada pessoa acessa somente os próprios registros.
3. Em **Authentication**, mantenha ativo o acesso por e-mail e, em **URL Configuration**, informe o endereço publicado do aplicativo.
4. No GitHub, em **Settings > Secrets and variables > Actions > Variables**, crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. No computador, copie `.env.example` para `.env`.
5. Publique novamente.

Use somente a chave pública (`anon` ou `publishable`), que é visível por natureza e só alcança o que as regras permitem. A chave `service_role` nunca deve ser usada aqui. Depois de criar a sua conta, você pode desativar novos cadastros no painel do Supabase.

## Para quem for mexer no código

| Comando | O que faz |
| --- | --- |
| `npm ci` | instala as dependências |
| `npm run dev:menos-feed` | abre este aplicativo para desenvolvimento |
| `npm test` | testa conteúdo, recorrência, indicadores, calendário e backup |
| `npm run build` e `npm run e2e` | gera os dois aplicativos e testa os fluxos no navegador |
| `node menos-feed/scripts/obras.mjs` | baixa as obras que faltam |

| Pasta | Conteúdo |
| --- | --- |
| `src/conteudo` | textos, programa anual, fontes e fichas das obras |
| `src/nucleo` | armazenamento, agenda, recomendações, indicadores, backup e sincronização |
| `src/telas` e `src/ui` | telas e peças visuais |
| `public/obras` | fotografias das obras |

Datas, avisos, folhas e navegação são reaproveitados do Meu 2027, em `src/nucleo` e `src/ui` da raiz.

## Imagens

`scripts/lista-obras.json` relaciona cada obra ao respectivo arquivo no Metropolitan Museum ou no Wikimedia Commons. O script consulta o acervo e recusa qualquer peça que não esteja marcada como domínio público ou CC0. O aplicativo mostra título, autoria, data, acervo, licença e ligação para a origem. Artistas cuja obra ainda é protegida, como Tarsila, Portinari, Picasso, Dalí e Magritte, aparecem sem reprodução, com indicação das instituições que os expõem.
