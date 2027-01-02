# Meu 2027

Este repositório guarda três aplicativos independentes: o **Meu 2027**, descrito abaixo, o **Menos Feed, Mais Vida**, de cultura e vida fora da tela, descrito em [menos-feed/LEIAME.md](menos-feed/LEIAME.md), e o **Glow Up**, de imagem, cuidado e presença, descrito em [glow-up/LEIAME.md](glow-up/LEIAME.md). Cada um tem ícone, dados e funcionamento sem internet próprios.

Aplicativo pessoal de planejamento. Funciona no celular e no computador, inclusive sem internet. Não há servidor, conta nem senha: tudo o que você registra fica guardado só no aparelho.

## Abrir e instalar no celular

Endereço: https://cassia1221.github.io/meu-2027-life-management-system/

**iPhone:** abra o endereço no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Restaure o backup já no aplicativo instalado, porque o iPhone separa os dados dele dos dados do Safari.

**Android:** abra o endereço no Chrome, toque no menu de três pontos e em "Instalar aplicativo" ou "Adicionar à tela inicial".

Abra uma vez com internet. Depois disso, ele funciona sem conexão.

## Trazer seus dados

1. Salve o arquivo de backup no celular.
2. No aplicativo instalado, abra **Mais** e toque em **Restaurar backup**.
3. Confira as datas e o resumo, e confirme. O aplicativo avisa se o arquivo for mais antigo que os dados atuais. A restauração substitui tudo o que havia antes.

## O que já funciona

O aplicativo está sendo refeito em três etapas. A versão atual traz Painel, Metas, Decisão de carreira, Agenda, Hábitos, revisão semanal, Finanças, Estudos, Saúde e backup. Conquistas, demais revisões e Ajustes entram na Etapa 3. A tela Glow up, antes prevista aqui, virou o aplicativo próprio. Dados dessas áreas que estejam no seu backup continuam guardados.

## Fazer backup

Em **Mais**, toque em **Baixar backup** e guarde o arquivo em local seu, como o Drive ou o e-mail. Uma vez por semana basta. Trocar de aparelho, limpar os dados do navegador ou desinstalar o aplicativo apaga os registros, e só o backup os traz de volta. Cada aparelho tem os próprios dados: não há sincronização.

## Atualizar

Quando houver versão nova, o aplicativo mostra "Há uma nova versão". Toque em **Atualizar**. Seus dados são mantidos.

## Publicar uma versão nova

A publicação é manual. No GitHub, abra a aba **Actions**, escolha **Publicar** e toque em **Run workflow**.

O código é visível a qualquer pessoa. Seus dados não: a pasta `dados/` fica fora do repositório. Nunca envie um arquivo de backup para o GitHub.

## Para quem for mexer no código

| Comando | O que faz |
| --- | --- |
| `npm ci` | instala as dependências |
| `npm run dev` | abre para desenvolvimento |
| `npm test` | testa os cálculos e o backup |
| `npm run build` e `npm run e2e` | gera o pacote e testa os fluxos no tamanho de celular, também no motor do iPhone (`npx playwright install webkit` na primeira vez) |
| `npm run privacidade` | procura dados pessoais no código e no pacote |
