# Glow Up, The Art of Becoming

Aplicativo pessoal de imagem, cuidado e presença: dossiê, visagismo, cores, cabelo, maquiagem, pele, guarda-roupa, treino, comportamento, repertório, rotina e diário. Feito para o iPhone, funciona também no computador e sem internet.

Endereço, depois da publicação: https://cassia1221.github.io/meu-2027-life-management-system/glow-up/

## Publicar e instalar

1. No GitHub, abra **Actions**, escolha **Publicar** e toque em **Run workflow**. O mesmo procedimento publica os três aplicativos.
2. Abra o Meu 2027 uma vez e toque em **Atualizar** quando o aviso aparecer. A versão antiga dele ainda não conhece o endereço novo.
3. No iPhone, abra o endereço do Glow Up no Safari, toque em Compartilhar e em **Adicionar à Tela de Início**.
4. Abra pelo ícone e só então importe o dossiê, porque o iPhone separa os dados do aplicativo instalado dos dados do Safari.

## Privacidade

O repositório é público, e por isso nenhum dado pessoal faz parte dele. O dossiê é um arquivo `.json` à parte, guardado na pasta `dados/`, que o Git ignora. Fotos, registros e dossiê ficam no próprio aparelho, e a política de segurança da página impede conexões com outros endereços. Nunca envie ao GitHub o dossiê nem um backup.

Limpar os dados do navegador ou remover o aplicativo apaga tudo. Baixe o backup em **Ajustes** uma vez por semana. Não há sincronização entre aparelhos.

## O que ele não faz

- O Assistant procura nos guias, no dossiê e nos cadastros. Não é inteligência artificial generativa e diz quando não encontra resposta.
- Nenhuma foto é analisada. O teste de cores e as medidas do rosto dependem do que você informa.
- Os lembretes dependem do arquivo `.ics`, exportado na rotina e aberto no Calendário do iPhone. Mudanças posteriores exigem nova exportação.
- O conteúdo de pele, cabelo e treino é educativo e não substitui consulta.

## Para quem for mexer no código

| Comando | O que faz |
| --- | --- |
| `npm ci` | instala as dependências |
| `npm run dev:glow-up` | abre este aplicativo para desenvolvimento |
| `npm test` | testa conteúdo, cálculos, assistente, backup e PDF |
| `npm run build` e `npm run e2e` | gera os três aplicativos e testa os fluxos no navegador |
| `npm run privacidade` | procura dados pessoais no código e no pacote |

| Pasta | Conteúdo |
| --- | --- |
| `src/conteudo` | guias em texto, ativos, cores e fontes |
| `src/nucleo` | armazenamento, backup, regras de produtos e looks, assistente e PDF |
| `src/telas` e `src/ui` | telas, ilustrações e peças visuais |
| `public/obras` | obras em domínio público usadas nas capas |

Os guias usam marcação simples. Cada um começa com `=== id | Título | Grupo`, seguido de `resumo:` e, quando houver, `fontes:`. Depois vêm `## ` para subtítulo, `- ` para lista, `1. ` para passo, `! ` para aviso, `> ` para exemplo, `{figura}` para ilustração e `[[id|texto]]` para ligação.

O arquivo `vercel.json`, na raiz, permite publicar também na Vercel, sem servidor nem variáveis obrigatórias.

As capas vêm do Metropolitan Museum e do Wikimedia Commons, com ficha em `src/conteudo/obras.json`. Algumas tiveram a moldura recortada. Para baixar novas: `APP=glow-up node menos-feed/scripts/obras.mjs <id>`.
