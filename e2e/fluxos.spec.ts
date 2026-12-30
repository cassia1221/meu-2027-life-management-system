import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { preview } from 'vite';

const REAL = 'dados/dados-iniciais.json';
const QUARTA = '2027-01-06T21:30:00-03:00'; // à noite, já é dia 7 em UTC
const SEXTA = '2027-01-08T09:00:00-03:00';
const meta = (i: number, x = {}) => ({ id: `g${i}`, titulo: `Meta de teste ${i}`, pilar: 'lazer', ancora: i <= 3, tipo: 'numero', alvo: 10, atual: 0, fonte: '', unidade: 'vezes', indicador: '', proxima: `Passo ${i}`, acomp: '', inicio: '2027-01-01', prazo: '2027-12-31', status: 'ativa', trims: [{ q: 1, texto: `Etapa ${i}`, feito: false }], ...x });
const habito = (id: string, alvo: number, min: number, off = '') => ({ id, nome: `Hábito ${id}`, pilar: 'lazer', alvo, min, off });
const base = {
  goals: { t: 1, v: [meta(1, { pilar: 'carreira' }), ...[2, 3, 4, 5, 6].map((i) => meta(i)), meta(7, { pilar: 'pessoal', status: 'pausada' })] },
  habits: { t: 1, v: [habito('a', 5, 2), habito('b', 3, 1), habito('c', 1, 1, '1')] },
  tasks: { t: 1, v: [{ id: 't1', texto: 'Tarefa vencida', data: '2027-01-05', pilar: 'lazer', feito: false, evento: '' }] },
  desconhecida: { v: { x: 1 }, t: 2, extra: true },
};
const arquivo = (dados: unknown, em = '2027-01-01T12:00:00Z') => ({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'meu-2027', versao: 1, em, dados, origem: 'teste' })) });
const hora = (p: Page, t: string) => p.clock.setFixedTime(new Date(t));
async function restaurar(p: Page, dados: unknown = base, agora = QUARTA, url = '') {
  await hora(p, agora);
  await p.goto(`${url}/#/mais`);
  await p.getByTestId('arquivo').setInputFiles(arquivo(dados));
  await p.getByRole('button', { name: /^(Restaurar|Substituir e restaurar)$/ }).click();
  await expect(p.getByRole('heading', { name: 'Hoje' })).toBeVisible();
}
async function exportar(p: Page) {
  await p.goto('/#/mais');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar backup', exact: true }).click()]);
  return JSON.parse(readFileSync(await dl.path(), 'utf8'));
}
const folha = (p: Page) => p.getByRole('dialog').last();

test('começa vazio, sem dados de exemplo', async ({ page }) => {
  await hora(page, QUARTA);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Quarta, 6 de janeiro' })).toBeVisible();
  await expect(page.getByText('Restaure o seu backup ou crie a primeira meta')).toBeVisible();
});

test('hábito marcado permanece depois de fechar e abrir sem servidor', async ({ context }) => {
  const s = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' });
  const url = `http://127.0.0.1:${(s.httpServer.address() as { port: number }).port}`;
  let p = await context.newPage();
  await restaurar(p, base, QUARTA, url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
  await p.goto(url + '/?2');
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.getByRole('checkbox', { name: 'Hábito a' }).click();
  await expect(p.getByRole('checkbox', { name: 'Hábito a' })).toBeChecked();
  await p.close();
  await s.close();
  await expect(fetch(url)).rejects.toThrow();
  p = await context.newPage();
  await hora(p, QUARTA);
  await p.goto(url + '/');
  await expect(p.getByRole('checkbox', { name: 'Hábito a' })).toBeChecked();
});

test('semana mínima com o piso cumprido mostra 100%', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/agenda/semana');
  await page.getByRole('button', { name: 'Semana mínima' }).click();
  await page.goto('/#/habitos');
  const a = page.getByRole('region', { name: 'Hábito a' }), b = page.getByRole('region', { name: 'Hábito b' });
  await a.getByRole('checkbox', { name: /^Segunda/ }).click();
  await a.getByRole('checkbox', { name: /^Terça/ }).click();
  await b.getByRole('checkbox', { name: /^Quarta/ }).click();
  await expect(page.getByText('100%')).toBeVisible();
  await expect(a.getByRole('checkbox', { name: /^Quinta/ })).toBeDisabled();
});

test('exportar, apagar e restaurar devolve dados idênticos', async ({ page }) => {
  await restaurar(page);
  const antes = await exportar(page);
  expect(antes).toMatchObject({ dados: base, origem: 'teste' });
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await folha(page).getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(page.getByText('Nada foi apagado')).toBeVisible();
  await folha(page).getByLabel(/Digite APAGAR/).fill('apagar');
  await folha(page).getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(page.getByText('Não há dados neste aparelho.')).toBeVisible();
  await restaurar(page, antes.dados);
  expect((await exportar(page)).dados).toEqual(base);
});

test('arquivo inválido não altera nada, e arquivo antigo gera aviso', async ({ page }) => {
  await restaurar(page);
  await page.getByRole('checkbox', { name: 'Hábito a' }).click();
  const antes = await exportar(page);
  await page.getByTestId('arquivo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":') });
  await expect(page.getByRole('alert')).toContainText('Nada foi alterado');
  await page.getByTestId('arquivo').setInputFiles(arquivo(base));
  await expect(folha(page).getByRole('alert')).toContainText('mais antigo');
  await expect(folha(page).getByText('01/01/2027, 09:00')).toBeVisible();
  await folha(page).getByRole('button', { name: 'Fechar' }).click();
  expect((await exportar(page)).dados).toEqual(antes.dados);
});

test('sétima meta e quarta âncora perguntam qual será pausada', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/metas/g7');
  await page.getByRole('button', { name: 'Ativa', exact: true }).click();
  await expect(folha(page)).toContainText('Já há 6 metas ativas');
  await folha(page).getByRole('button', { name: 'Meta de teste 5' }).click();
  await expect(page.getByRole('button', { name: 'Ativa', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/#/metas/nova');
  await folha(page).getByLabel('Meta', { exact: true }).fill('Quarta âncora');
  await folha(page).getByRole('button', { name: 'Âncora' }).click();
  await folha(page).getByLabel('Etapa do 1º trimestre').fill('Uma etapa');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(folha(page)).toContainText('Já há 3 âncoras ativas');
  await folha(page).getByRole('button', { name: 'Meta de teste 2' }).click();
  await expect(page.getByRole('link', { name: /Quarta âncora/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const v = (await exportar(page)).dados.goals.v as { status: string; ancora: boolean; id: string }[];
  expect(v.filter((m) => m.status === 'ativa')).toHaveLength(6);
  expect(v.filter((m) => m.status === 'ativa' && m.ancora)).toHaveLength(3);
  expect(v.filter((m) => m.status === 'pausada').map((m) => m.id).sort()).toEqual(['g2', 'g5']);
});

test('sétimo hábito pergunta qual fica em espera', async ({ page }) => {
  await restaurar(page, { ...base, habits: { t: 1, v: [...'uvwxyz'].map((x) => habito(x, 3, 1)).concat(habito('k', 1, 1, '1')) } });
  await page.goto('/#/habitos');
  await page.getByRole('button', { name: 'Ativar: Hábito k' }).click();
  await expect(folha(page)).toContainText('Já há 6 hábitos ativos');
  await folha(page).getByRole('button', { name: 'Hábito v' }).click();
  await expect(page.getByRole('region', { name: 'Hábito k' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ativar: Hábito v' })).toBeVisible();
  await expect(page.getByText('6 de 6 ativos')).toBeVisible();
});

test('Painel: pilar só com metas pausadas aparece em pausa', async ({ page }) => {
  await restaurar(page);
  await page.getByRole('button', { name: /^Onde estou/ }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Desenvolvimento pessoal' })).toHaveText('Desenvolvimento pessoalem pausa');
  await expect(page.getByRole('listitem').filter({ hasText: 'Lazer e espiritualidade' })).toContainText('0%');
});

test('tarefas: criar, avisar o limite, trazer para hoje, excluir e desfazer', async ({ page }) => {
  await restaurar(page);
  for (const n of [1, 2, 3, 4]) {
    await page.getByRole('button', { name: 'Incluir', exact: true }).click();
    await folha(page).getByLabel('O que será feito').fill(`Nova ${n}`);
    await folha(page).getByRole('button', { name: 'Salvar' }).click();
  }
  await expect(page.getByText('Este dia passou de 3 tarefas')).toBeVisible();
  await page.getByRole('button', { name: /^Atrasado/ }).click();
  await page.getByRole('button', { name: 'Trazer para hoje: Tarefa vencida' }).click();
  await expect(page.getByText('Nada atrasado.')).toBeVisible();
  await page.goto('/#/agenda/tarefas');
  await page.getByLabel('Buscar').fill('nova 2');
  await page.getByRole('button', { name: 'Editar: Nova 2' }).click();
  await folha(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Nada encontrado.')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('button', { name: 'Editar: Nova 2' })).toBeVisible();
});

test('sexta-feira: bloco de carreira e revisão no Painel; nos demais dias, não', async ({ page }) => {
  await restaurar(page);
  await expect(page.getByText('60 minutos de carreira')).toHaveCount(0);
  await expect(page.getByText('Revisão semanal')).toHaveCount(0);
  await hora(page, SEXTA);
  await page.reload();
  await expect(page.getByText('Próxima ação, 60 minutos de carreira às 08:30')).toBeVisible();
  await page.getByRole('button', { name: 'Marcar como feita' }).click();
  await folha(page).getByLabel('Próxima ação').fill('Passo seguinte');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('link', { name: /Bloco de carreira/ })).toContainText('Feito');
  await page.getByRole('link', { name: /Revisão semanal/ }).click();
  await page.getByLabel('O que fiz').fill('Fiz isto');
  await page.getByLabel('Qual é a próxima ação').fill('Outro passo');
  await page.getByRole('button', { name: 'Usar na meta de carreira' }).click();
  await page.getByRole('button', { name: 'Sim', exact: true }).click();
  await page.goto('/#/carreira');
  await expect(page.getByRole('region', { name: 'Paz' })).toContainText('1 de 1');
  const d = (await exportar(page)).dados;
  expect(d['week-2027-01-04'].v).toEqual({ fiz: 'Fiz isto', proxima: 'Outro passo' });
  expect(d['week-2026-12-28'].v).toEqual({ semExtra: 'sim' });
  expect(d.goals.v[0].proxima).toBe('Outro passo');
});

test('decisão de carreira: conversa, proposta, preparo e desfazer', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/metas');
  await page.getByRole('link', { name: /Meta de teste 1/ }).click();
  await expect(page.getByRole('heading', { name: 'Decisão de carreira' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Ponto de virada' })).toContainText('175 dias');
  await page.getByRole('button', { name: 'Registrar conversa ou candidatura' }).click();
  await folha(page).getByLabel('Gabinete').fill('A. B.');
  await folha(page).getByLabel('Situação').selectOption('feita');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('region', { name: 'Plano A, assessoria' })).toContainText('1 de 3');
  const p = page.getByRole('region', { name: 'Propostas' });
  await p.getByRole('button', { name: 'Incluir' }).click();
  await folha(page).getByLabel('Valor líquido').fill('8.000,00');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(p).toContainText(/R\$\s2\.000,00 abaixo do seu piso/);
  await expect(p).not.toContainText(/aceit|recus|recomend/i);
  await page.getByRole('checkbox', { name: 'Honorários' }).click();
  await p.getByRole('button', { name: /8\.000,00/ }).click();
  await folha(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(p).toContainText('Nenhuma proposta recebida.');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(p).toContainText(/8\.000,00/);
  expect((await exportar(page)).dados.carreira.v.preparo).toEqual(['honorarios']);
});

test('contratos só aparecem em 01/10/2027, e o intervalo sem renda em 31/08', async ({ page }) => {
  await restaurar(page, { ...base, cfg: { v: { reservaIni: 6000 }, t: 1 }, 'fin-2027-08': { v: { fixos: 4000 }, t: 1 } }, '2027-08-30T12:00:00-03:00');
  const abrir = async (dia: string) => { await hora(page, `${dia}T12:00:00-03:00`); await page.goto('/#/carreira'); await page.reload(); await expect(page.getByRole('heading', { name: 'Paz' })).toBeVisible(); };
  await abrir('2027-08-30');
  await expect(page.getByText('a reserva cobre')).toHaveCount(0);
  await abrir('2027-08-31');
  await expect(page.getByText('a reserva cobre 1,5 meses de despesas')).toBeVisible();
  await abrir('2027-09-30');
  for (const r of ['painel', 'metas', 'metas/g1', 'agenda/semana', 'habitos', 'mais', 'carreira']) { await page.goto(`/#/${r}`); await expect(page.getByText(/contrato/i)).toHaveCount(0); }
  await abrir('2027-10-01');
  await expect(page.getByRole('heading', { name: 'Contratos' })).toBeVisible();
});

test('finanças: caso de aceitação, gráfico e tabela', async ({ page }) => {
  await restaurar(page, { ...base, cfg: { v: { tetos: { 1: 3500 } }, t: 1 } });
  await page.goto('/#/financas');
  const r = page.getByLabel('Resumo do mês');
  await expect(r).toContainText('Sem registro');
  for (const [nome, v] of [['Renda líquida', '8.500,00'], ['Financiamentos e fixos', '2000'], ['Fatura do cartão', '3600'], ['Outros gastos', '1.000'], ['Valor guardado', '500']]) await page.getByLabel(nome).fill(v);
  await page.getByLabel('Nota do mês').fill('Uma nota');
  await expect(page.getByLabel('Valor guardado')).toHaveValue('500,00');
  for (const t of [/Saídas\s*R\$\s6\.600,00/, /Sobra\s*R\$\s1\.400,00/, /Cartão acima do teto\s*R\$\s100,00/, /Reserva acumulada\s*R\$\s500,00/]) await expect(r).toContainText(t);
  await page.getByRole('button', { name: 'Ver em tabela' }).click();
  await expect(page.getByRole('row', { name: /jan/ })).toContainText('6.600,00');
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(r).toContainText('Sem registro');
  await expect(page.getByLabel('Renda líquida')).toHaveValue('');
  await page.goto('/#/painel');
  await page.getByRole('button', { name: /^Precisa ser corrigido/ }).click();
  await expect(page.getByText(/100,00 acima do teto/)).toBeVisible();
  const f = (await exportar(page)).dados['fin-2027-01'].v;
  expect(f).toEqual({ renda: 8500, fixos: 2000, cartao: 3600, outros: 1000, reserva: 500, nota: 'Uma nota' });
  await page.goto('/#/financas/2027-01');
  await page.getByLabel('Valor guardado').fill('');
  expect((await exportar(page)).dados['fin-2027-01'].v.reserva).toBeUndefined();
});

test('fila de compras: Comprei só depois do prazo; Desisti sempre', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/financas');
  const f = page.getByRole('region', { name: 'Fila de compras' });
  for (const [nome, v] of [['Barato', '500'], ['Caro', '500,01']]) {
    await f.getByRole('button', { name: 'Incluir' }).click();
    await folha(page).getByLabel('Item').fill(nome);
    await folha(page).getByLabel('Valor total').fill(v);
    await folha(page).getByRole('button', { name: 'Salvar' }).click();
  }
  await expect(f.getByRole('button', { name: /^Desisti/ })).toHaveCount(2);
  await expect(f.getByRole('button', { name: /^Comprei/ })).toHaveCount(0);
  await hora(page, '2027-01-08T21:31:00-03:00');
  await page.reload();
  await expect(f.getByRole('button', { name: 'Comprei: Barato' })).toBeVisible();
  await expect(f.getByRole('button', { name: 'Comprei: Caro' })).toHaveCount(0);
  await f.getByRole('button', { name: 'Desisti: Caro' }).click();
  await expect(f).toContainText(/500,01 em compras das quais você desistiu/);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(f.getByRole('button', { name: 'Desisti: Caro' })).toBeVisible();
});

test('estudos: registrar, conferir acertos e excluir com desfazer', async ({ page }) => {
  await restaurar(page, { ...base, cfg: { v: { estudoSem: 3 }, t: 1 } });
  await page.goto('/#/estudos');
  await page.getByRole('button', { name: 'Registrar sessão' }).click();
  await folha(page).getByLabel('Minutos').fill('90');
  await folha(page).getByLabel('Disciplina').fill('Direito Civil');
  await folha(page).getByLabel('Questões').fill('10');
  await folha(page).getByLabel('Acertos').fill('11');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(folha(page).getByRole('alert')).toContainText('não podem passar');
  await folha(page).getByLabel('Acertos').fill('7');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  const r = page.getByLabel('Resumo dos estudos');
  await expect(r).toContainText('1,5 de 3 h');
  await expect(r).toContainText('70%');
  await page.getByRole('button', { name: /Direito Civil/ }).click();
  await folha(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Nenhuma sessão registrada.')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await page.getByLabel('Prova objetiva').fill('2027-05-16');
  await page.goto('/#/agenda/mes/2027-05-16');
  await expect(page.getByText('Prova objetiva')).toBeVisible();
  expect((await exportar(page)).dados.study.v[0]).toMatchObject({ data: '2027-01-06', min: 90, d: 'Direito Civil', q: 10, a: 7 });
});

test('saúde: registrar, limpar e nada de números do corpo', async ({ page }) => {
  await restaurar(page);
  await page.goto('/#/saude');
  await page.getByRole('group', { name: 'Humor' }).getByRole('button', { name: '4' }).click();
  await page.getByRole('button', { name: 'Houve', exact: true }).click();
  await page.getByRole('button', { name: 'Bom' }).click();
  await expect(page.getByText(/peso|caloria|medida|dieta|jejum/i)).toHaveCount(0);
  expect((await exportar(page)).dados['sau-2027-01'].v).toEqual({ '06': { humor: 4, mov: 'sim', sono: 'bom' } });
  await page.goto('/#/saude');
  for (const [g, b] of [['Humor', '4'], ['Movimento', 'Houve'], ['Sono', 'Bom']]) await page.getByRole('group', { name: g }).getByRole('button', { name: b, exact: true }).click();
  await page.getByRole('button', { name: 'Incluir' }).click();
  await folha(page).getByLabel('Consulta ou exame').fill('Exame de rotina');
  await folha(page).getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('checkbox', { name: 'Exame de rotina' }).click();
  const d = (await exportar(page)).dados;
  expect(d['sau-2027-01'].v).toEqual({});
  expect(d.consult.v[0]).toMatchObject({ texto: 'Exame de rotina', feito: true });
});

const TELAS = ['financas', 'estudos', 'saude', 'painel', 'metas', 'metas/g1', 'carreira', 'agenda/semana', 'agenda/mes', 'agenda/tarefas', 'agenda/rotina', 'revisao/2027-01-04', 'habitos', 'mais', 'metas/nova'];
for (const largura of [360, 390]) for (const cor of ['light', 'dark'] as const)
  test(`sem rolagem lateral, toque de 44 px e letra de 13 px em ${largura} px, ${cor}`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 780 });
    await page.emulateMedia({ colorScheme: cor });
    await restaurar(page, existsSync(REAL) ? JSON.parse(readFileSync(REAL, 'utf8')).dados : base, SEXTA);
    for (const r of TELAS) {
      await page.goto(`/#/${r}`);
      await page.waitForTimeout(50);
      await page.evaluate(() => document.querySelectorAll<HTMLElement>('main .dobra > button[aria-expanded=false]').forEach((b) => b.click()));
      await page.waitForTimeout(30);
      expect(await page.evaluate(() => {
        const texto = (e: Element) => (e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 30);
        return {
          sobra: document.documentElement.scrollWidth - innerWidth,
          pequenos: [...document.querySelectorAll('button, a:not(p a), input:not([type=file]), select, textarea')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 43.5 || b.width < 43.5); }).map(texto),
          campos: [...document.querySelectorAll('input, select, textarea')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map(texto),
          letras: [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(texto),
        };
      }), r).toEqual({ sobra: 0, pequenos: [], campos: [], letras: [] });
    }
  });

test('no computador, menu lateral @largo', async ({ page }) => {
  await restaurar(page);
  const nav = (await page.getByRole('navigation').boundingBox())!;
  expect([nav.x, nav.height]).toEqual([0, 800]);
});


test('arquivo inicial: 9 metas, 3 âncoras, 3 pausadas, 2 hábitos ativos e 4 em espera', async ({ page }) => {
  test.skip(!existsSync(REAL), 'O arquivo pessoal não fica no repositório.');
  const real = JSON.parse(readFileSync(REAL, 'utf8'));
  await restaurar(page, real.dados);
  await page.goto('/#/metas');
  await expect(page.locator('a.meta')).toHaveCount(3);
  await expect(page.getByRole('region', { name: 'Em manutenção' }).getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: /Metas em pausa/ }).click();
  await expect(page.locator('.recolhidas li')).toHaveCount(3);
  await page.goto('/#/habitos');
  await expect(page.locator('.habito')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Ativar:/ })).toHaveCount(4);
  expect((await exportar(page)).dados).toEqual(real.dados);
});
