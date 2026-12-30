import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

const AGORA = '2027-01-06T21:30:00-03:00'; // quarta à noite, já dia 7 em UTC
const dados = {
  goals: { t: 1, v: [1, 2, 3].map((i) => ({ id: `g${i}`, titulo: `Meta de teste ${i}`, pilar: 'lazer', ancora: true, tipo: 'numero', alvo: 10, atual: 0, fonte: '', unidade: 'vezes', indicador: '', proxima: `Passo ${i}`, acomp: '', inicio: '2027-01-01', prazo: '2027-12-31', status: 'ativa', trims: [{ q: 1, texto: `Etapa ${i}`, feito: false }] })) },
  habits: { t: 1, v: [['ha', 5, 2], ['hb', 3, 1]].map(([id, alvo, min]) => ({ id, nome: `Hábito ${id}`, pilar: 'lazer', alvo, min, off: '' })).concat([{ id: 'hc', nome: 'Hábito hc', pilar: 'lazer', alvo: 1, min: 1, off: '1' }] as never) },
  tasks: { t: 1, v: [{ id: 't1', texto: 'Tarefa vencida', data: '2027-01-05', pilar: 'lazer', feito: false, evento: '' }] },
  desconhecida: { v: { x: 1 }, t: 2, extra: true },
};
const arquivo = (d: unknown = dados) => ({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'meu-2027', versao: 1, em: '2027-01-01T12:00:00Z', dados: d, origem: 'teste' })) });
async function abrir(p: Page, rota = '') { await p.clock.setFixedTime(new Date(AGORA)); await p.goto('/' + rota); }
async function restaurar(p: Page, d?: unknown) {
  await abrir(p, '#/mais');
  await p.getByTestId('arquivo').setInputFiles(arquivo(d));
  await p.getByRole('button', { name: /^(Restaurar|Substituir e restaurar)$/ }).click();
  await expect(p.getByRole('heading', { name: 'Quarta, 6 de janeiro' })).toBeVisible();
}
async function exportar(p: Page) {
  await p.goto('/#/mais');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar backup' }).click()]);
  return JSON.parse(readFileSync(await dl.path(), 'utf8'));
}

test('começa vazio, sem dados de exemplo', async ({ page }) => {
  await abrir(page);
  await expect(page.getByText('Comece pelo seu arquivo')).toBeVisible();
});

test('hábito marcado permanece após fechar e abrir sem internet', async ({ page, context }) => {
  await restaurar(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.getByRole('checkbox', { name: /Hábito ha/ }).click();
  await expect(page.getByRole('checkbox', { name: /Hábito ha/ })).toBeChecked();
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0);
  await page.close();
  await context.setOffline(true);
  const p2 = await context.newPage();
  await abrir(p2);
  await expect(p2.getByRole('checkbox', { name: /Hábito ha/ })).toBeChecked();
});

test('semana mínima com o piso cumprido mostra 100%', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/agenda/semana');
  await page.getByRole('button', { name: 'Mínima' }).click();
  await page.goto('/#/habitos');
  const a = page.getByRole('region', { name: 'Hábito ha' }), b = page.getByRole('region', { name: 'Hábito hb' });
  await a.getByRole('checkbox', { name: /Segunda/ }).click();
  await a.getByRole('checkbox', { name: /Terça/ }).click();
  await b.getByRole('checkbox', { name: /Quarta/ }).click();
  await expect(page.getByText('Execução: 100%.')).toBeVisible();
  await expect(a.getByRole('checkbox', { name: /Quinta/ })).toBeDisabled();
});

test('exportar, apagar e restaurar devolve dados idênticos', async ({ page }) => {
  await restaurar(page);
  const antes = await exportar(page);
  expect(antes.dados).toEqual(dados);
  expect(antes.origem).toBe('teste');
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  const folha = page.getByRole('dialog');
  await folha.getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(folha.getByText('Digite a palavra APAGAR.')).toBeVisible();
  await folha.getByLabel(/Digite APAGAR/).fill('apagar');
  await folha.getByRole('button', { name: 'Apagar tudo' }).click();
  await page.goto('/#/painel');
  await expect(page.getByText('Comece pelo seu arquivo')).toBeVisible();
  await restaurar(page, antes.dados);
  expect((await exportar(page)).dados).toEqual(antes.dados);
});

test('arquivo inválido não altera nada', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/mais');
  await page.getByTestId('arquivo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":') });
  await expect(page.getByRole('alert')).toContainText('Nada foi alterado');
  expect((await exportar(page)).dados).toEqual(dados);
});

test('quarta âncora é bloqueada; pausar uma libera a vaga', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/metas/nova');
  const f = page.getByRole('dialog');
  await f.getByLabel('Meta', { exact: true }).fill('Meta nova');
  await f.getByLabel('Etapa do 2º trimestre').fill('Entrega');
  await f.getByRole('checkbox', { name: /Meta-âncora/ }).click();
  await f.getByRole('button', { name: 'Salvar' }).click();
  await expect(f.getByText(/Já há 3 metas-âncora/)).toBeVisible();
  await f.getByRole('button', { name: 'Fechar' }).click();
  await expect(f.getByText('Há alterações não salvas.')).toBeVisible();
  await f.getByRole('button', { name: 'Descartar' }).click();
  await page.goto('/#/metas/g1');
  await page.getByRole('button', { name: 'Pausada' }).click();
  await page.goto('/#/metas/nova');
  await f.getByLabel('Meta', { exact: true }).fill('Meta nova');
  await f.getByLabel('Etapa do 2º trimestre').fill('Entrega');
  await f.getByRole('checkbox', { name: /Meta-âncora/ }).click();
  await f.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Meta nova')).toBeVisible();
  await page.goto('/#/metas/g1');
  await page.getByRole('button', { name: 'Ativa', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Já há 3 metas-âncora');
});

test('sétimo hábito ativo é bloqueado', async ({ page }) => {
  const seis = Array.from({ length: 7 }, (_, i) => ({ id: `h${i}`, nome: `Item ${i}`, pilar: 'lazer', alvo: 1, min: 1, off: i === 6 ? '1' : '' }));
  await restaurar(page, { habits: { v: seis, t: 1 } });
  await page.goto('/#/habitos');
  await page.getByRole('button', { name: 'Ativar: Item 6' }).click();
  await expect(page.getByRole('alert')).toContainText('Já há 6 hábitos ativos');
});

test('tarefas: criar, trazer para hoje, avisar limite, excluir e desfazer', async ({ page }) => {
  await restaurar(page);
  await page.getByRole('button', { name: 'Trazer para hoje: Tarefa vencida' }).click();
  await expect(page.getByText('Nada atrasado.')).toBeVisible();
  for (const n of [2, 3, 4]) {
    await page.getByRole('button', { name: 'Nova tarefa para hoje' }).click();
    const f = page.getByRole('dialog');
    await f.getByLabel('O que fazer').fill(`Tarefa ${n}`);
    if (n === 4) await expect(f.getByRole('status')).toContainText('já tem 3 tarefas');
    await f.getByRole('button', { name: 'Salvar' }).click();
    await expect(f).toBeHidden();
  }
  await expect(page.getByText('4 tarefas abertas hoje.')).toBeVisible();
  await page.getByRole('button', { name: /^Tarefa 4/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Tarefa 4')).toBeHidden();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByText('Tarefa 4')).toBeVisible();
  await page.goto('/#/agenda/tarefas');
  await page.getByRole('searchbox').fill('VENCIDA');
  await expect(page.locator('main .linha')).toHaveCount(1);
});

test('próxima ação e valor da meta são salvos na hora', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/metas/g2');
  await page.getByLabel('Um passo concreto e curto').fill('Ligar às nove');
  await page.getByRole('button', { name: 'Somar 1' }).click();
  await expect(page.locator('.grande')).toContainText('10%');
  await page.reload();
  await expect(page.getByLabel('Um passo concreto e curto')).toHaveValue('Ligar às nove');
  await expect(page.getByLabel('Valor atual')).toHaveValue('1');
});

test('finanças: caso de aceitação e reserva refletida na meta', async ({ page }) => {
  await restaurar(page, { cfg: { t: 1, v: { reservaIni: 0, tetos: { '1': 3500 } } }, goals: { t: 1, v: [{ ...dados.goals.v[0], fonte: 'reserva', alvo: 1000, unidade: 'reais' }] } });
  await page.goto('/#/financas/2027-01');
  for (const [c, v] of [['Renda líquida', '8.500,00'], ['Financiamentos e fixos', '2000'], ['Fatura do cartão', '3.600'], ['Outros gastos', '1000'], ['Valor guardado', '500']]) await page.getByLabel(c).fill(v);
  const r = page.getByLabel('Resumo do mês');
  await expect(r).toContainText('Saídas' + 'R$\u00a06.600,00');
  await expect(r).toContainText('Sobra' + 'R$\u00a01.400,00');
  await expect(r).toContainText('Cartão acima do teto' + 'R$\u00a0100,00');
  await page.reload();
  await expect(page.getByLabel('Renda líquida')).toHaveValue('8.500');
  await page.goto('/#/metas/g1');
  await expect(page.locator('.grande')).toContainText('50%');
  await page.goto('/#/painel');
  await expect(page.getByText(/acima do teto em/)).toBeVisible();
});

test('fila: Comprei só aparece depois do prazo', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/financas');
  for (const [t, v] of [['Item barato', '500'], ['Item caro', '500,01']]) {
    await page.getByRole('button', { name: 'Nova compra na fila' }).click();
    const f = page.getByRole('dialog');
    await f.getByLabel('O que comprar').fill(t);
    await f.getByLabel('Valor').fill(v);
    await f.getByRole('button', { name: 'Salvar' }).click();
    await expect(f).toBeHidden();
  }
  await expect(page.getByRole('button', { name: /^Comprei/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Desisti/ })).toHaveCount(2);
  await page.clock.setFixedTime(new Date(Date.parse(AGORA) + 49 * 3600000));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Comprei: Item barato' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Comprei: Item caro' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Desisti: Item caro' }).click();
  await expect(page.getByText(/Desistências somam/)).toContainText('500,01');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('button', { name: 'Desisti: Item caro' })).toBeVisible();
});

test('estudos e saúde: registrar, validar e limpar', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/estudos');
  await page.getByRole('button', { name: 'Registrar sessão' }).click();
  const f = page.getByRole('dialog');
  await f.getByRole('button', { name: '1 h', exact: true }).click();
  await f.getByLabel('Disciplina').fill('Alfa');
  await f.getByLabel('Questões').fill('10');
  await f.getByLabel('Acertos').fill('12');
  await f.getByRole('button', { name: 'Salvar' }).click();
  await expect(f.getByText('Os acertos não podem passar das questões.')).toBeVisible();
  await f.getByLabel('Acertos').fill('7');
  await f.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByLabel('Resumo dos estudos')).toContainText('70%');
  await page.goto('/#/saude');
  await page.getByRole('button', { name: 'Humor: 4' }).click();
  await page.getByRole('checkbox', { name: 'Houve movimento' }).click();
  let b = await exportar(page);
  expect(b.dados['sau-2027-01'].v).toEqual({ '06': { humor: 4, mov: '1' } });
  await page.goto('/#/saude');
  await page.getByRole('button', { name: 'Humor: 4' }).click();
  await page.getByRole('checkbox', { name: 'Houve movimento' }).click();
  b = await exportar(page);
  expect(b.dados['sau-2027-01'].v).toEqual({});
});

for (const largura of [360, 390]) for (const cor of ['light', 'dark'] as const)
  test(`sem rolagem lateral e com toque de 44 px em ${largura} px, ${cor}`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 780 });
    await page.emulateMedia({ colorScheme: cor });
    await restaurar(page);
    for (const r of ['painel', 'metas', 'metas/g1', 'agenda/semana', 'agenda/mes', 'agenda/tarefas', 'agenda/rotina', 'habitos', 'financas', 'estudos', 'saude', 'mais', 'metas/nova']) {
      await page.goto('/#/' + r);
      await page.waitForTimeout(60);
      const x = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - innerWidth,
        pequenos: [...document.querySelectorAll<HTMLElement>('main button, main a, nav a, main input, dialog input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 43.5 || b.width < 43.5); }).map((e) => `${e.className}|${(e.getAttribute('aria-label') ?? e.textContent)?.slice(0, 30)}|${e.getBoundingClientRect().width.toFixed()}x${e.getBoundingClientRect().height.toFixed()}`),
        letra: [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).length,
      }));
      expect(x, r).toEqual({ sobra: 0, pequenos: [], letra: 0 });
    }
  });

test('abre no computador com menu lateral @largo', async ({ page }) => {
  await restaurar(page);
  const nav = (await page.getByRole('navigation').boundingBox())!;
  expect(nav.x).toBe(0);
  expect(nav.height).toBeGreaterThan(700);
});

const REAL = 'dados/dados-iniciais.json';
test('arquivo inicial: 8 metas, 3 âncoras, 2 hábitos ativos e 4 em espera', async ({ page }) => {
  test.skip(!existsSync(REAL), 'O arquivo pessoal não fica no repositório.');
  const real = JSON.parse(readFileSync(REAL, 'utf8'));
  await restaurar(page, real.dados);
  await page.goto('/#/metas');
  await expect(page.locator('.linha-meta')).toHaveCount(8);
  await expect(page.getByText('Âncora', { exact: true })).toHaveCount(3);
  await page.goto('/#/habitos');
  await expect(page.locator('.habito')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Ativar:/ })).toHaveCount(4);
  expect((await exportar(page)).dados).toEqual(real.dados);
});
