import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const AGORA = '2027-01-06T19:30:00-03:00'; // quarta, dia de filosofia
const B = '/menos-feed/';
async function abrir(p: Page, rota = '') { await p.clock.install({ time: new Date(AGORA) }); await p.goto(B + rota); }
async function entrar(p: Page) {
  await abrir(p);
  await p.getByLabel('Como quer ser chamada?').fill('Ana');
  for (const b of ['Começar', 'Continuar', 'Continuar', 'Continuar', 'Criar calendário', 'Abrir a descoberta']) await p.getByRole('button', { name: b, exact: true }).click();
  await expect(p.getByRole('button', { name: 'Estudar com concentração' })).toBeVisible();
}
const ir = async (p: Page, r: string) => { await p.goto(`${B}#/${r}`); };
const folha = (p: Page) => p.getByRole('dialog');

test('primeiro acesso cria perfil, calendário e abre a primeira descoberta; tudo persiste', async ({ page }) => {
  await entrar(page);
  await ir(page, 'home'); await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Boa noite, Ana.');
  await expect(page.getByRole('heading', { name: 'Filosofia e pensamento crítico' })).toBeVisible();
  await page.getByRole('link', { name: 'Minha jornada' }).click();
  await expect(page.getByRole('button', { name: /História da arte/ })).toHaveCount(0); // terça já passou
  await page.getByRole('button', { name: 'Seguinte' }).click();
  await expect(page.locator('.linhas li')).toHaveCount(7);
});
test('tarefa: criar, concluir, editar, repetir, reagendar e excluir', async ({ page }) => {
  await entrar(page); await ir(page, 'jornada/dia/2027-01-06');
  await page.getByRole('button', { name: 'Nova atividade', exact: true }).click();
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(folha(page).getByText('Dê um nome à atividade.')).toBeVisible();
  await folha(page).getByLabel('Atividade').fill('Ler Drummond');
  await folha(page).getByLabel('Repetição').selectOption('diaria');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('checkbox', { name: 'Concluir Ler Drummond' }).click();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Concluir Ler Drummond' })).toBeChecked();
  await page.getByRole('button', { name: 'Seguinte' }).click();
  await page.getByRole('button', { name: /^Ler Drummond/ }).click();
  await folha(page).getByLabel('Atividade').fill('Ler Cecília');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('button', { name: /^Ler Cecília/ })).toBeVisible();
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page.getByRole('button', { name: /^Ler Drummond/ })).toBeVisible();
  await page.getByRole('button', { name: 'Seguinte' }).click();
  await page.getByRole('button', { name: /^Ler Cecília/ }).click();
  await folha(page).getByRole('button', { name: 'Reagendar' }).click();
  await folha(page).getByLabel('Novo dia').fill('2027-01-08');
  await folha(page).getByRole('button', { name: 'Reagendar' }).click();
  await expect(page.getByRole('button', { name: /^Ler Cecília/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Seguinte' }).click();
  await expect(page.getByRole('button', { name: /^Ler Cecília/ })).toHaveCount(2);
  await page.getByRole('button', { name: /^Ler Cecília/ }).first().click();
  await folha(page).getByRole('button', { name: 'Excluir' }).click();
  await folha(page).getByRole('button', { name: /^(Excluir|Deste dia em diante)$/ }).click();
  await expect(page.getByRole('button', { name: /^Ler Cecília/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('button', { name: /^Ler Cecília/ })).toHaveCount(2);
});
test('concentração: retoma após recarregar, conclui a atividade e guarda respostas', async ({ page }) => {
  await entrar(page); await ir(page, 'home');
  await page.getByRole('button', { name: 'Começar minha descoberta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sócrates' })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await page.clock.fastForward('12:00'); await page.reload();
  await expect(page.getByRole('timer')).toHaveText(/^12:/);
  await page.getByRole('button', { name: 'Concluir' }).click();
  await page.getByLabel('O que você aprendeu?').fill('Perguntar é um método.');
  await expect(page.getByLabel('Minutos dedicados')).toHaveValue('12');
  await page.getByRole('button', { name: 'Guardar e concluir' }).click();
  await expect(page.getByText('já foi feito')).toBeVisible();
  await ir(page, 'acervo'); await expect(page.getByText('Perguntar é um método.')).toBeVisible();
  await ir(page, 'menosfeed'); await expect(page.getByText(/12 min com o que escolheu/)).toBeVisible();
});
test('acervo: anotação com imagem, tags, coleção, pesquisa, filtro e exclusão', async ({ page }) => {
  await entrar(page); await ir(page, 'acervo/nova');
  await folha(page).getByLabel('Título').fill('Noite no museu');
  await folha(page).getByLabel('Texto').fill('A luz de Rembrandt');
  await folha(page).getByLabel('Categoria').selectOption('Obra de arte');
  await folha(page).getByLabel('Tags').fill('Luz, museu');
  await folha(page).getByLabel('Artistas favoritos').check(); await folha(page).getByLabel('Favorito', { exact: true }).check();
  await folha(page).getByLabel('Imagem').setInputFiles('menos-feed/public/icone-192.png');
  await expect(folha(page).getByAltText('Imagem da anotação')).toBeVisible();
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.caderno img')).toBeVisible();
  await page.reload(); await expect(page.locator('.caderno img')).toBeVisible();
  await page.getByLabel('Pesquisar no acervo').fill('REMBRANDT'); await expect(page.locator('.caderno li')).toHaveCount(1);
  await page.getByLabel('Pesquisar no acervo').fill('nada'); await expect(page.getByText('Nenhuma anotação corresponde')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await page.getByRole('button', { name: /Artistas favoritos 1|Artistas favoritos1/ }).click(); await expect(page.locator('.caderno li')).toHaveCount(1);
  await page.locator('.caderno a').click(); await folha(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Seu caderno está em branco')).toBeVisible();
});
test('modo offline registra a experiência e marca o primeiro museu', async ({ page }) => {
  await entrar(page); await ir(page, 'menosfeed');
  await page.getByRole('button', { name: 'Sair da tela. Viver o momento.' }).click();
  await page.clock.fastForward('45:00');
  await page.getByRole('button', { name: 'Voltei' }).click();
  await page.getByLabel('O que ficou desse tempo?').fill('Uma tarde boa.'); await page.getByLabel(/Visitei um museu/).check();
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();
  await expect(page.locator('.marcos .sim', { hasText: 'Primeiro museu visitado' })).toBeVisible();
  await expect(page.getByText(/45 min com o que escolheu/)).toBeVisible();
});
test('discordar de um filósofo exige os cinco passos e vai para o acervo', async ({ page }) => {
  await entrar(page); await ir(page, 'tese/t-kant');
  await expect(page.getByRole('button', { name: 'Guardar minha posição' })).toBeDisabled();
  for (const c of await page.getByRole('textbox').all()) await c.fill('Resposta');
  await page.getByRole('button', { name: 'Guardar minha posição' }).click();
  await expect(folha(page).getByLabel('Categoria')).toHaveValue('Questionamento');
});
test('mês: trocar tema, acrescentar assunto e escrever revisão', async ({ page }) => {
  await entrar(page); await ir(page, 'mes/1');
  await page.getByRole('button', { name: 'Trocar os temas deste mês' }).click();
  await folha(page).getByLabel('Artista').selectOption('monet'); await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.programa a', { hasText: 'Claude Monet' })).toBeVisible();
  await page.getByLabel('Acrescentar um assunto').fill('Ópera'); await page.getByRole('button', { name: 'Acrescentar', exact: true }).click();
  await page.getByLabel(/O que ficou, o que surpreendeu/).fill('Foi um bom mês.'); await page.getByRole('checkbox', { name: 'Concluir: Assunto seu' }).click();
  await page.reload();
  await expect(page.getByLabel(/O que ficou, o que surpreendeu/)).toHaveValue('Foi um bom mês.');
  await expect(page.getByRole('checkbox', { name: 'Concluir: Assunto seu' })).toBeChecked();
});
test('backup restaura em outro aparelho e recusa arquivo estranho', async ({ page, browser }) => {
  await entrar(page); await ir(page, 'ajustes');
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar backup' }).click()]);
  const buffer = readFileSync(await d.path());
  const outro = await browser.newPage({ locale: 'pt-BR' }); await outro.goto(`http://localhost:4173${B}`);
  await outro.getByRole('link', { name: 'Restaure um backup' }).click();
  await outro.getByTestId('arquivo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"meu-2027"}') });
  await expect(outro.getByRole('alert')).toContainText('não é um backup');
  await outro.getByTestId('arquivo').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer });
  await outro.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(outro.getByRole('heading', { level: 1 })).toContainText('Ana'); await outro.close();
});
test('ajustes: descanso, horário e calendário exportado', async ({ page }) => {
  await entrar(page); await ir(page, 'ajustes');
  await page.getByLabel('Horário de Quinta').fill('07:15'); await page.getByRole('checkbox', { name: 'Sábado' }).click();
  await ir(page, 'jornada/semana/2027-01-13');
  await expect(page.locator('.linhas li')).toHaveCount(6); await expect(page.getByText('07:15, 20 min')).toBeVisible();
  await ir(page, 'ajustes');
  const [d] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); [...document.querySelectorAll('button')].find((b) => b.textContent === 'Exportar para o calendário')!.click(); })]);
  const ics = readFileSync(await d.path(), 'utf8'); expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(6); expect(ics).toContain('T071500'); expect(ics).toContain('TRIGGER:-PT10M');
});
test('funciona sem internet e não conversa com o service worker do outro aplicativo', async ({ page, context }) => {
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto(B); await expect(page).toHaveTitle(/Menos Feed/);
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500); await page.reload();
  await context.setOffline(true); await page.reload();
  await expect(page.getByRole('button', { name: 'Começar' })).toBeVisible();
  await page.goto('/'); await expect(page).toHaveTitle(/Meu 2027/);
});
const ROTAS = ['home', 'jornada', 'jornada/mes/2027-01-06', 'mes/1', 'explorar', 'explorar/arte', 'explorar/artistas', 'explorar/filosofia', 'explorar/moda', 'verbete/arendt', 'verbete/leonardo', 'filme/metropolis', 'desfile/n13', 'tese/t-kant', 'acervo', 'menosfeed', 'ajustes'];
for (const largura of [320, 390, 820, 1280]) test(`sem rolagem lateral, erros ou alvos pequenos em ${largura} px`, async ({ page }) => {
  const erros: string[] = []; page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); }); page.on('pageerror', (e) => erros.push(e.message));
  await page.setViewportSize({ width: largura, height: 800 }); await entrar(page);
  for (const r of ROTAS) {
    await ir(page, r); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0);
    const pequenos = await page.evaluate(() => [...document.querySelectorAll('main button, nav a, main select, main input:not([type=checkbox]):not([hidden])')].filter((b) => { const c = b.getBoundingClientRect(); return c.width > 0 && c.height < 43.5; }).map((b) => b.outerHTML.slice(0, 80)));
    expect(pequenos, r).toEqual([]);
  }
  expect(erros).toEqual([]);
});
