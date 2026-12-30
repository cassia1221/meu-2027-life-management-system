import { describe, expect, it } from 'vitest';
import * as c from '../src/nucleo/calculos';
import { SEMANAS, segundaDe, somarDias, deDate } from '../src/nucleo/datas';
import { numero, type Dados, type Meta } from '../src/nucleo/tipos';

const S1 = '2027-01-04', S3 = '2027-01-18', S4 = '2027-01-25', S5 = '2027-02-01';
const e = (o: Record<string, unknown>): Dados => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 1 }]));
const hab = (id: string, alvo: number, min: number, x = {}) => ({ id, nome: id, pilar: 'lazer', alvo, min, off: '', ...x });
const dois = [hab('a', 5, 3), hab('b', 4, 2), hab('z', 1, 1, { off: '1' })];
const tar = (id: string, data: string, feito = false, evento = '') => ({ id, texto: id, data, feito, evento, pilar: 'lazer' });
const meta = (x: Partial<Meta>): Meta => ({ id: 'm', titulo: 'M', pilar: 'lazer', ancora: false, tipo: 'numero', alvo: 100, atual: 0, fonte: '', unidade: '', indicador: '', proxima: 'x', acomp: '', inicio: '2027-01-01', prazo: '2027-12-31', status: 'ativa', trims: [], ...x });
const ids = (d: Dados, hoje: string) => c.correcoes(d, hoje).map((x) => x.id);

describe('datas', () => {
  it('tem 53 semanas de segunda a domingo', () => {
    expect(SEMANAS).toHaveLength(53);
    expect([SEMANAS[0], SEMANAS[52]]).toEqual(['2026-12-28', '2027-12-27']);
    expect(segundaDe('2027-01-10')).toBe(S1);
    expect(segundaDe('2027-01-04')).toBe(S1);
  });
  it('usa o dia local tarde da noite', () => {
    expect(deDate(new Date(2027, 0, 31, 23, 50))).toBe('2027-01-31');
    expect(somarDias('2027-02-28', 1)).toBe('2027-03-01');
  });
  it('lê números no formato brasileiro', () => {
    expect([numero('1.250,50'), numero('R$ 3.600'), numero('12.5'), numero('x'), numero('2,5')]).toEqual([1250.5, 3600, 12.5, 0, 2.5]);
  });
});

describe('execução da semana', () => {
  const marcas = { a: [4, 5, 6], b: [4, 5] };
  it('semana mínima com o piso cumprido vale 100%', () => {
    const d = e({ habits: dois, 'hab-2027-01': marcas, [`week-${S1}`]: { modo: 'minima' } });
    expect(c.execucaoSemana(d, S1)).toBe(1);
  });
  it('semana mínima ignora tarefas em aberto', () => {
    const d = e({ habits: dois, 'hab-2027-01': marcas, [`week-${S1}`]: { modo: 'minima' }, tasks: [tar('t', S1)] });
    expect(c.execucaoSemana(d, S1)).toBe(1);
  });
  it('semana mínima só com tarefa concluída fica vazia, sem derrubar a consistência', () => {
    const d = e({ habits: dois, [`week-${S1}`]: { modo: 'minima' }, tasks: [tar('t', S1, true)] });
    expect(c.execucaoSemana(d, S1)).toBeNull();
    expect(c.consistencia(d, '2027-01-11')).toBeNull();
    expect(ids(d, S3)).not.toContain('semRegistro');
  });
  it('semana normal usa o alvo e pesa 70/30 com tarefas', () => {
    const so = e({ habits: dois, 'hab-2027-01': marcas });
    expect(c.execucaoSemana(so, S1)).toBeCloseTo((3 / 5 + 2 / 4) / 2);
    const com = e({ habits: dois, 'hab-2027-01': marcas, tasks: [tar('t', S1, true), tar('u', S1), tar('v', S1, false, '1')] });
    expect(c.execucaoSemana(com, S1)).toBeCloseTo(0.7 * 0.55 + 0.3 * 0.5);
  });
  it('limita cada hábito a 100%', () => {
    expect(c.execucaoSemana(e({ habits: [hab('a', 1, 1)], 'hab-2027-01': { a: [4, 5, 6] } }), S1)).toBe(1);
  });
  it('sem registro devolve vazio, e não zero', () => {
    expect(c.execucaoSemana(e({ habits: dois, tasks: [tar('t', S1)] }), S1)).toBeNull();
  });
  it('soma marcas de semana que atravessa dois meses', () => {
    expect(c.diasFeitos(e({ 'hab-2026-12': { a: [31] }, 'hab-2027-01': { a: [1, 2] } }), 'a', '2026-12-28')).toBe(3);
  });
  it('ativar um hábito depois não altera semanas passadas', () => {
    const b = hab('b', 4, 2, { hist: [{ de: '', alvo: 4, min: 2, off: '1' }, { de: S3, alvo: 4, min: 2, off: '' }] });
    const d = e({ habits: [hab('a', 3, 1), b], 'hab-2027-01': { a: [4, 5, 6, 18, 19, 20] } });
    expect(c.execucaoSemana(d, S1)).toBe(1);
    expect(c.execucaoSemana(d, S3)).toBe(0.5);
  });
});

describe('consistência', () => {
  it('semana vazia não altera o resultado', () => {
    const base = { habits: [hab('a', 2, 1)] };
    const cheio = c.consistencia(e({ ...base, 'hab-2027-01': { a: [4, 5, 11] } }), '2027-01-18');
    expect(cheio).toBe(0.75);
    expect(c.consistencia(e({ ...base, 'hab-2027-01': { a: [4, 5, 11] } }), '2027-01-25')).toBe(cheio);
  });
  it('usa só as quatro últimas encerradas e ignora a atual', () => {
    const d = e({ habits: [hab('a', 2, 1)], 'hab-2026-12': { a: [28] }, 'hab-2027-01': { a: [4, 5, 11, 12, 18, 19, 25, 26] }, 'hab-2027-02': { a: [1] } });
    expect(c.consistencia(d, S5)).toBe(1);
  });
  it('sem semanas encerradas não há valor', () => expect(c.consistencia({}, '2026-12-29')).toBeNull());
});

describe('metas', () => {
  it('progresso por número, com teto de 100% e alvo zero', () => {
    expect(c.progresso({}, meta({ atual: 25 }))).toBe(0.25);
    expect(c.progresso({}, meta({ atual: 250 }))).toBe(1);
    expect(c.progresso({}, meta({ alvo: 0 }))).toBe(0);
  });
  it('lê reserva, horas, questões e revisões', () => {
    const d = e({
      cfg: { reservaIni: 100 }, 'fin-2027-01': { reserva: 500 }, 'fin-2027-02': { reserva: '250,50' },
      study: [{ data: '2027-01-02', min: 90, q: 10 }, { data: '2026-12-30', min: 60, q: 5 }],
      'revm-2027-01': { a: 'ok' }, 'revm-2027-02': { a: ' ' },
    });
    const v = (fonte: Meta['fonte']) => c.valorAtual(d, meta({ fonte }));
    expect([v('reserva'), v('horas'), v('questoes'), v('revisoes')]).toEqual([850.5, 1.5, 10, 1]);
  });
  it('etapas: progresso e ponto esperado por trimestre encerrado', () => {
    const m = meta({ tipo: 'etapas', trims: [1, 2, 3, 4].map((q) => ({ q, texto: 'e', feito: q === 1 })) });
    expect(c.progresso({}, m)).toBe(0.25);
    expect(c.pontoEsperado(m, '2027-03-31')).toBe(0);
    expect(c.pontoEsperado(m, '2027-07-01')).toBe(0.5);
  });
  it('ponto esperado numérico segue o tempo', () => {
    const m = meta({ inicio: '2027-01-01', prazo: '2027-01-11' });
    expect([c.pontoEsperado(m, '2026-12-29'), c.pontoEsperado(m, '2027-01-06'), c.pontoEsperado(m, '2027-02-01')]).toEqual([0, 0.5, 1]);
  });
});

it('atrasados: tarefa, etapa e meta; compromisso e meta pausada ficam fora', () => {
  const trims = [{ q: 1, texto: 'e', feito: false }];
  const d = e({
    tasks: [tar('t', S1), tar('ok', S1, true), tar('ev', S1, false, '1'), tar('hoje', '2027-04-01'), tar('sem', '')],
    goals: [meta({ id: 'g', prazo: '2027-03-01', trims }), meta({ id: 'p', status: 'pausada', trims })],
  });
  expect(c.atrasados(d, '2027-04-01').map((x) => x.tipo)).toEqual(['tarefa', 'meta', 'etapa']);
});

describe('precisa ser corrigido', () => {
  it('meta sem próxima ação', () => expect(ids(e({ goals: [meta({ proxima: ' ' })] }), S1)).toContain('prox-m'));
  it('ritmo só depois de 12% do período e abaixo de 60% do esperado', () => {
    const d = (atual: number) => e({ goals: [meta({ atual })] });
    expect(ids(d(0), '2027-02-10')).not.toContain('ritmo-m');
    expect(ids(d(0), '2027-02-20')).toContain('ritmo-m');
    expect(ids(d(31), '2027-07-02')).not.toContain('ritmo-m');
    expect(ids(d(29), '2027-07-02')).toContain('ritmo-m');
  });
  it('duas semanas sem registro', () => {
    const d = e({ habits: dois, 'hab-2027-01': { a: [4] } });
    expect(ids(d, S3)).not.toContain('semRegistro');
    expect(ids(d, S4)).toContain('semRegistro');
  });
  it('hábito abaixo do piso nas três últimas semanas com registro', () => {
    const d = e({ habits: dois, 'hab-2027-01': { a: [4, 5, 6, 11, 12, 13, 25, 26, 27], b: [4, 11, 25] } });
    const r = ids(d, S5);
    expect(r).toContain('piso-b');
    expect(r).not.toContain('piso-a');
  });
  it('fatura acima do teto do trimestre ou do próprio mês', () => {
    const cfg = { tetos: { '1': 1000 } };
    expect(ids(e({ cfg, 'fin-2027-01': { cartao: 1100 } }), S1)).toContain('teto-2027-01');
    expect(ids(e({ cfg, 'fin-2027-01': { cartao: 1100, teto: 1200 } }), S1)).not.toContain('teto-2027-01');
  });
  it('mais de três tarefas hoje', () => {
    const n = (k: number) => e({ tasks: Array.from({ length: k }, (_, i) => tar('t' + i, S1)) });
    expect(ids(n(3), S1)).not.toContain('cheio');
    expect(ids(n(4), S1)).toContain('cheio');
  });
  it('revisão do mês anterior', () => {
    expect(ids({}, S1)).not.toContain('revisao');
    expect(ids({}, S5)).toContain('revisao');
    expect(ids(e({ 'revm-2027-01': { a: 'feito' } }), S5)).not.toContain('revisao');
  });
  it('humor baixo exige 7 registros e 5 baixos', () => {
    const dias = (hs: number[]) => e({ 'sau-2027-01': Object.fromEntries(hs.map((humor, i) => [String(20 - i).padStart(2, '0'), { humor }])) });
    expect(ids(dias([1, 2, 1, 2, 1, 4]), '2027-01-20')).not.toContain('humor');
    expect(ids(dias([1, 2, 1, 2, 1, 4, 4]), '2027-01-20')).toContain('humor');
    expect(ids(dias([1, 2, 1, 2, 3, 4, 4]), '2027-01-20')).not.toContain('humor');
  });
});

describe('finanças', () => {
  const cfg = { reservaIni: 100, tetos: { '1': 3500 } };
  it('caso de aceitação: saídas, sobra e excesso do cartão', () => {
    const d = e({ cfg, 'fin-2027-01': { renda: 8500, fixos: 2000, cartao: 3600, outros: 1000, reserva: 500 } });
    expect(c.resumoMes(d, '2027-01')).toMatchObject({ saidas: 6600, sobra: 1400, folga: -100, teto: 3500 });
    expect([c.reservaAte(d, '2027-01'), c.reservaAte(d, '2027-06')]).toEqual([600, 600]);
  });
  it('mês sem lançamento, ou só com nota, fica vazio', () => {
    expect(c.resumoMes(e({ cfg, 'fin-2027-01': { nota: 'x', teto: 1 } }), '2027-01')).toBeNull();
    expect(c.resumoMes(e({ cfg, 'fin-2027-01': { renda: 10 } }), '2027-01')?.folga).toBeNull();
  });
  it('fila: 48 horas até 500 e 7 dias acima', () => {
    const h = 3600000, x = (valor: unknown) => ({ texto: 'x', valor, t: 0 });
    expect([c.podeComprar(x(500), 48 * h - 1), c.podeComprar(x(500), 48 * h)]).toEqual([false, true]);
    expect([c.podeComprar(x('500,01'), 7 * 24 * h - 1), c.podeComprar(x('500,01'), 7 * 24 * h)]).toEqual([false, true]);
    expect(c.valorDesistido([{ ...x(10), res: 'Desisti' }, { ...x(20), res: 'Comprei' }, x(5)])).toBe(10);
  });
});
it('estudos: horas da semana e disciplina mais fraca primeiro', () => {
  const s = (data: string, d: string, q: number, a: number) => ({ data, min: 45, d, q, a });
  const d = e({ study: [s('2027-01-04', 'Alfa', 10, 9), s('2027-01-10', 'beta', 10, 3), s('2027-01-11', 'Beta ', 10, 5), s('2027-01-12', 'Gama', 0, 0)] });
  expect(c.horasDaSemana(d, S1)).toBe(1.5);
  expect(c.acertoPorDisciplina(d).map((x) => [x.nome, x.taxa])).toEqual([['beta', 0.4], ['Alfa', 0.9]]);
});
