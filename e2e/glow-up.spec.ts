import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const B = '/glow-up/', FOTO = 'glow-up/public/icone-192.png';
async function entrar(p: Page) {
  await p.clock.install({ time: new Date('2027-01-06T08:00:00-03:00') });
  await p.goto(B);
  await p.getByLabel(/Como quer ser chamada/).fill('Ana');
  await p.getByRole('button', { name: 'Começar' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Bom dia, Ana.');
}
const ir = async (p: Page, r: string) => { await p.evaluate((x) => { location.hash = '#/' + x; }, r); };
const folha = (p: Page) => p.getByRole('dialog');
async function peca(p: Page, nome: string, cat: string) {
  await p.getByRole('button', { name: 'Cadastrar peça' }).click();
  await folha(p).getByLabel('Nome').fill(nome); await folha(p).getByLabel('Categoria').selectOption(cat); await folha(p).getByRole('checkbox', { name: 'Gabinete', exact: true }).check();
  await folha(p).getByRole('button', { name: 'Salvar' }).click(); await expect(folha(p)).toHaveCount(0);
}

test('rotina mínima tem três itens, marca e persiste', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('.marcas li')).toHaveCount(3);
  await page.getByRole('checkbox', { name: /aplicar o protetor/ }).check();
  await page.getByRole('button', { name: /Hoje cabe mais/ }).click(); await expect(page.locator('.marcas li')).toHaveCount(7);
  await page.reload(); await expect(page.getByRole('checkbox', { name: /aplicar o protetor/ })).toBeChecked();
  await ir(page, 'a/rotina/itens'); await page.getByRole('button', { name: /^Limpar, hidratar/ }).click();
  await folha(page).getByLabel('Horário do lembrete').fill('07:00'); await folha(page).getByRole('button', { name: 'Salvar' }).click();
});
test('guarda-roupa alimenta sugestões, montador e o look de hoje', async ({ page }) => {
  await entrar(page); await ir(page, 'a/estilo/vestir'); await expect(page.getByText(/Ainda não há combinação/)).toBeVisible();
  await ir(page, 'a/estilo/guarda-roupa');
  await page.getByRole('button', { name: 'Cadastrar peça' }).click(); await folha(page).getByRole('button', { name: 'Salvar' }).click(); await expect(folha(page).getByRole('alert')).toHaveText('Preencha: Nome.');
  await folha(page).locator('input[type=file]').setInputFiles(FOTO); await expect(folha(page).getByAltText('Foto escolhida')).toBeVisible();
  await folha(page).getByLabel('Nome').fill('Camisa creme'); await folha(page).getByLabel('Categoria').selectOption('Camisa'); await folha(page).getByRole('checkbox', { name: 'Gabinete', exact: true }).check(); await folha(page).getByLabel('Preço').fill('1.250,90'); await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText(/R\$\s1\.250,90 registrados/)).toBeVisible();
  await peca(page, 'Calça marrom', 'Calça'); await peca(page, 'Scarpin', 'Sapato');
  await ir(page, 'a/estilo/vestir'); await expect(page.locator('.look')).toHaveCount(1); await page.getByText('Por que funciona').click(); await expect(page.locator('.look .pontos li').first()).toBeVisible();
  await page.getByRole('button', { name: 'Guardar este look' }).click();
  await ir(page, 'a/estilo/looks'); await page.getByRole('button', { name: 'Camisa creme' }).click(); await expect(page.locator('.mesa-look .composicao li')).toHaveCount(1);
  await page.getByRole('group', { name: /^Dias de/ }).getByRole('button').first().click(); await ir(page, 'hoje'); await expect(page.getByRole('heading', { name: 'O look de hoje' })).toBeVisible();
});
test('produtos entram na ordem, com alerta de retinoide e de validade', async ({ page }) => {
  await entrar(page); await ir(page, 'a/pele/produtos');
  for (const [n, f, q, a] of [['Creme', 'Hidratante', 'Noite', ''], ['Sérum', 'Tratamento', 'Noite', 'Retinol']]) {
    await page.getByRole('button', { name: 'Cadastrar produto' }).click(); await folha(page).getByLabel('Nome').fill(n); await folha(page).getByLabel('Função').selectOption(f); await folha(page).getByLabel('Quando usa').selectOption(q); if (a) await folha(page).getByRole('checkbox', { name: a, exact: true }).check();
    await folha(page).getByLabel('Data de abertura').fill('2026-06-01'); await folha(page).getByLabel(/Meses de validade/).fill('6'); await folha(page).getByRole('button', { name: 'Salvar' }).click();
  }
  await expect(page.getByText('Venceu em 01/12/2026').first()).toBeVisible();
  await page.getByRole('link', { name: 'Ver na ordem de uso' }).click(); await expect(page.locator('.passos strong')).toHaveText(['Sérum', 'Creme']); await expect(page.getByText(/Responda nos Ajustes/)).toBeVisible();
  await ir(page, 'ajustes'); await page.getByRole('button', { name: 'Sim', exact: true }).click(); await ir(page, 'a/pele/ordem'); await expect(page.getByText(/Suspenda Sérum/)).toBeVisible();
});
test('guia: salva, anota, conclui e abre o passo a passo com cronômetro', async ({ page }) => {
  await entrar(page); await ir(page, 'guia/office-glow'); await page.getByRole('button', { name: 'Salvar' }).click(); await page.getByLabel('Minhas anotações').fill('Usar menos base'); await page.getByRole('button', { name: 'Marcar como estudado' }).click();
  await ir(page, 'salvos'); await expect(page.getByText('Usar menos base')).toBeVisible();
  await ir(page, 'passo/office-glow'); await page.getByRole('button', { name: 'Iniciar tempo' }).click(); await page.clock.runFor(3000); await expect(page.getByRole('timer')).toHaveText(/1:5[67]/); await page.getByRole('button', { name: 'Pausar' }).click(); await page.clock.runFor(3000); await expect(page.getByRole('timer')).toHaveText(/1:5[67]/);
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Próximo' }).click(); await page.getByRole('button', { name: 'Concluir' }).click(); await expect(page).toHaveURL(/guia\/office-glow/);
});
test('cores, rosto e tratamento respondem ao que foi informado', async ({ page }) => {
  await entrar(page); await ir(page, 'a/cores/tecidos'); for (const li of await page.locator('.pares li').all()) await li.getByRole('button').first().click(); await expect(page.getByText('Outono Profundo', { exact: true })).toBeVisible();
  await ir(page, 'a/cores/paletas'); await page.getByRole('button', { name: 'Espresso', exact: true }).click(); await page.getByRole('button', { name: 'Favorece' }).click(); await expect(page.getByRole('heading', { name: 'Confirmadas por você' })).toBeVisible();
  await ir(page, 'a/cores/espelho'); await page.locator('input[type=file]').setInputFiles(FOTO); await expect(page.locator('.espelho figure')).toHaveCount(2);
  await ir(page, 'a/visagismo/medidas'); for (const [n, v] of [['Testa', '12'], ['Maçãs', '13'], ['Mandíbula', '11'], ['Comprimento', '18']]) await page.getByLabel(new RegExp(`^${n}`)).fill(v); await expect(page.getByRole('heading', { name: 'Oval' })).toBeVisible();
  await ir(page, 'a/cabelo/tratamento'); for (const o of ['Sim', 'Não', 'Macio', 'Não', 'Não']) { const g = page.locator('fieldset').nth(['Sim', 'Não', 'Macio', 'Não', 'Não'].indexOf(o) === 0 ? 0 : await page.locator('fieldset [aria-pressed=true]').count()); await g.getByRole('button', { name: o, exact: true }).click(); } await expect(page.getByRole('heading', { name: 'Dermatologista antes da máscara' })).toBeVisible();
});
test('dossiê: importa, edita e exporta PDF e backup; restaura', async ({ page }) => {
  const dossie = JSON.stringify({ app: 'glow-up', tipo: 'dossie', versao: 1, itens: [{ k: 'perfil:eu', v: { id: 'eu', nome: 'Bia', cuidado: '' } }, { k: 'secao:x', v: { id: 'x', area: 'cabelo', titulo: 'Cabelo', ordem: 1, itens: [{ t: 'hipotese', x: 'Fio fino, a confirmar.' }] } }] });
  const arq = (n: string, t: string) => ({ name: n, mimeType: 'application/json', buffer: Buffer.from(t) });
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await page.goto(B); await page.locator('input[type=file]').setInputFiles(arq('ruim.json', '{"app":"outro"}')); await expect(page.getByRole('alert')).toHaveText('Este arquivo não é do Glow Up.');
  await page.locator('input[type=file]').setInputFiles(arq('d.json', dossie)); await expect(page.getByRole('heading', { level: 1 })).toContainText('Bia');
  await ir(page, 'a/cabelo'); await expect(page.getByText('Fio fino, a confirmar.')).toBeVisible();
  await ir(page, 'dossie'); await page.getByRole('button', { name: 'Editar' }).click(); await folha(page).getByLabel('Texto do item 1').fill('Fio médio.'); await folha(page).getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByText('Fio médio.')).toBeVisible();
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar em PDF' }).click()]); expect(readFileSync((await pdf.path())!).subarray(0, 5).toString()).toBe('%PDF-');
  await ir(page, 'ajustes'); const [bk] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar backup' }).click()]); const t = readFileSync((await bk.path())!, 'utf8');
  await page.getByRole('button', { name: 'Apagar tudo deste aparelho' }).click(); await folha(page).getByRole('button', { name: 'Apagar tudo' }).click(); await expect(page.getByText('Ou comece sem ele')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(arq('b.json', t)); await expect(page.getByRole('heading', { level: 1 })).toContainText('Bia'); await ir(page, 'dossie'); await expect(page.getByText('Fio médio.')).toBeVisible();
});
test('assistente, diário, metas, treino, prática e álbum', async ({ page }) => {
  await entrar(page); await ir(page, 'assistente'); await page.getByLabel('Sua pergunta').fill('posso usar retinol grávida?'); await page.getByRole('button', { name: 'Perguntar' }).click(); await expect(page.getByText('Avaliação profissional.')).toBeVisible();
  await ir(page, 'a/diario/mes'); await page.getByLabel('O que fiz bem neste mês?').fill('Comecei.'); await page.getByLabel('Como quero me sentir?').focus(); await page.reload(); await expect(page.getByLabel('O que fiz bem neste mês?')).toHaveValue('Comecei.');
  await ir(page, 'a/diario/metas'); await page.getByRole('button', { name: 'Nova meta' }).click(); await folha(page).getByLabel(/Resultado observável/).fill('Ler'); await folha(page).getByLabel('Passos, um por linha').fill('Um\nDois'); await folha(page).getByRole('button', { name: 'Salvar' }).click(); await page.getByRole('checkbox', { name: 'Um' }).check(); await page.getByRole('button', { name: 'Concluir meta' }).click(); await expect(page.getByText('concluída')).toBeVisible();
  await ir(page, 'a/corpo/treinos'); await page.getByRole('button', { name: 'Registrar treino' }).click(); await folha(page).getByLabel('Tipo').selectOption('Corrida'); await folha(page).getByLabel('Minutos').fill('30'); await folha(page).getByLabel('Distância em km').fill('4,5'); await folha(page).getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByText(/6:40 por km/)).toBeVisible();
  await page.getByRole('button', { name: /Corrida, 4,5 km/ }).click(); await folha(page).getByRole('button', { name: 'Excluir' }).click(); await page.getByRole('button', { name: 'Desfazer' }).click(); await expect(page.getByText(/6:40 por km/)).toBeVisible();
  await ir(page, 'a/diario/fotos'); await page.getByRole('button', { name: 'Corpo' }).click(); await page.locator('input[type=file]').setInputFiles(FOTO); await expect(page.locator('.album.oculta li')).toHaveCount(1); await page.getByRole('button', { name: 'Mostrar fotos' }).click(); await expect(page.locator('.album.oculta')).toHaveCount(0);
});
test('todas as telas abrem sem erro, sem rolagem lateral e sem sair do endereço', async ({ page }) => {
  const erros: string[] = [], fora: string[] = []; page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); }); page.on('pageerror', (x) => erros.push(x.message)); page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) fora.push(r.url()); });
  await entrar(page); await ir(page, 'areas');
  const links = async () => page.locator('main a[href^="#/"]').evaluateAll((l) => l.map((a) => a.getAttribute('href')!.slice(2)));
  const visto = new Set<string>(['hoje', 'assistente', 'salvos', 'ajustes', 'dossie']), fila = [...visto, 'areas'];
  while (fila.length) { const r = fila.pop()!; await ir(page, r); await page.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), r).toBe(true); expect(await page.getByText(/não abriu|não encontrada/).count(), r).toBe(0); for (const l of await links()) if (!visto.has(l) && !/mes\/\d/.test(l)) { visto.add(l); if (!l.startsWith('passo/')) fila.push(l); } }
  expect(visto.size).toBeGreaterThan(90); expect(erros).toEqual([]); expect(fora).toEqual([]);
});
test('no computador a navegação lista as áreas @largo', async ({ page }) => { await entrar(page); await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Hair Studio' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hair Studio'); });
test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  await page.goto(B); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
  await page.getByLabel(/Como quer ser chamada/).fill('Ana'); await page.getByRole('button', { name: 'Começar' }).click();
  await context.setOffline(true); await page.reload(); await expect(page.getByRole('heading', { level: 1 })).toContainText('Ana');
  await ir(page, 'guia/retinol'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
for (const largura of [320, 820]) test(`sem rolagem lateral nem alvos pequenos em ${largura} px`, async ({ page }) => {
  await page.setViewportSize({ width: largura, height: 700 }); await entrar(page);
  for (const r of ['hoje', 'areas', 'dossie', 'a/cabelo', 'guia/corretivo', 'guia/retinol', 'passo/office-glow', 'a/cores/tecidos', 'a/cores/paletas', 'a/estilo/vestir', 'a/estilo/looks', 'a/pele/ordem', 'a/rotina/itens', 'a/diario/mes', 'a/diario/fotos', 'assistente', 'ajustes']) {
    await ir(page, r); await page.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), r).toBe(true);
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, nav.principal > a, .botao, .linha, .ficha')].filter((x) => { const b = x.getBoundingClientRect(); return b.width && b.height < 43.5; }).map((x) => x.textContent)), r).toEqual([]);
  }
});
