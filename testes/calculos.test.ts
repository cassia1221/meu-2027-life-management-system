import { describe, expect, it } from 'vitest';
import * as c from '../src/nucleo/calculos';
import { SEMANAS, somarDias } from '../src/nucleo/datas';
import { numero, type Dados, type Meta } from '../src/nucleo/tipos';

const D = (x: Record<string, unknown>): Dados => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { v, t: 1 }]));
const hab = (id: string, alvo: number, min: number, off: '' | '1' = '') => ({ id, nome: id, pilar: 'lazer', alvo, min, off });
const tar = (id: string, data: string, x = {}) => ({ id, texto: id, data, pilar: 'lazer', feito: false, evento: '', ...x });
const meta = (id: string, x: Partial<Meta> = {}): Meta => ({ id, titulo: id, pilar: 'lazer', ancora: false, status: 'ativa', tipo: 'numero', alvo: 100, atual: 0, fonte: '', unidade: '', indicador: '', proxima: 'passo', acomp: '', inicio: '2027-01-01', prazo: '2027-12-31', trims: [], ...x });
const regras = (d: Dados, hoje: string) => c.todasCorrecoes(d, hoje).map((x) => x.regra);
const S2 = '2027-01-04', S3 = '2027-01-11';

describe('semana', () => {
  const hs = [hab('a', 5, 3), hab('b', 5, 2)];
  it('são 53, a primeira em 28/12/2026', () => expect([SEMANAS.length, SEMANAS[0], SEMANAS[52]]).toEqual([53, '2026-12-28', '2027-12-27']));
  it('média dos hábitos, com teto de 100% em cada um', () => expect(c.execucao(D({ habits: [hab('a', 2, 1), hab('b', 4, 1)], 'hab-2027-01': { a: [4, 5, 6], b: [4, 5] } }), S2)).toBe(0.75));
  it('piso cumprido em semana mínima vale 100%, com ou sem tarefas', () => {
    const x = { habits: hs, 'hab-2027-01': { a: [4, 5, 6], b: [4, 5] }, [`week-${S2}`]: { modo: 'minima' } };
    expect(c.execucao(D(x), S2)).toBe(1);
    expect(c.execucao(D({ ...x, tasks: [tar('t', S2)] }), S2)).toBe(1);
  });
  it('em semana normal, hábitos 70% e tarefas 30%; compromissos ficam de fora', () => {
    const x = { habits: [hab('a', 2, 1)], 'hab-2027-01': { a: [4, 5] }, tasks: [tar('1', S2, { feito: true }), tar('2', S2), tar('3', S2, { evento: '1' })] };
    expect(c.execucao(D(x), S2)).toBeCloseTo(0.85);
  });
  it('semana sem registro é vazia e não altera a consistência', () => {
    const x = { habits: [hab('a', 2, 1)], 'hab-2027-01': { a: [4, 18, 19] } }; // semanas de 04 e 18; a de 11 fica vazia
    expect(c.execucao(D(x), S3)).toBeNull();
    expect(c.consistencia(D(x), '2027-01-25')).toBe(0.75);
    expect(c.consistencia(D({}), '2027-01-25')).toBeNull();
  });
  it('mudar o hábito não altera semanas passadas, e hábito em espera não conta', () => {
    const h = { ...hab('a', 5, 1), hist: [{ de: '', alvo: 1, min: 1, off: '' }, { de: S3, alvo: 5, min: 1, off: '' }] };
    expect(c.execucao(D({ habits: [h, hab('z', 1, 1, '1')], 'hab-2027-01': { a: [4, 11] } }), S2)).toBe(1);
    expect(c.execucao(D({ habits: [h], 'hab-2027-01': { a: [4, 11] } }), S3)).toBe(0.2);
  });
});

describe('metas', () => {
  it('valor vem sozinho da reserva, das horas, das questões e das revisões', () => {
    const d = D({ cfg: { reservaIni: 100 }, 'fin-2027-01': { reserva: 500 }, study: [{ data: '2027-01-04', min: 90, q: 10 }, { data: '2026-12-01', min: 600, q: 9 }], 'revm-2027-01': { a: 'x' } });
    expect((['reserva', 'horas', 'questoes', 'revisoes'] as const).map((fonte) => c.valorAtual(d, meta('m', { fonte })))).toEqual([600, 1.5, 10, 1]);
  });
  it('ponto esperado: tempo decorrido ou trimestres encerrados', () => {
    expect(c.pontoEsperado(meta('m', { inicio: '2027-01-01', prazo: '2027-01-11' }), '2027-01-06')).toBe(0.5);
    const e = meta('m', { tipo: 'etapas', trims: [1, 2, 3, 4].map((q) => ({ q, texto: 'e', feito: q === 1 })) });
    expect([c.pontoEsperado(e, '2027-03-31'), c.pontoEsperado(e, '2027-04-01'), c.progresso(D({}), e)]).toEqual([0, 0.25, 0.25]);
  });
  it('pilar só com metas pausadas fica em pausa, e meta pausada não atrasa nem alerta', () => {
    const d = D({ goals: [meta('p', { status: 'pausada', proxima: '', prazo: '2027-02-01', tipo: 'etapas', trims: [{ q: 1, texto: 'e', feito: false }] })] });
    expect(c.pilar(d, 'lazer', '2027-07-01')).toEqual({ tipo: 'pausa' });
    expect(c.pilar(d, 'saude', '2027-07-01')).toEqual({ tipo: 'vazio' });
    expect(c.atrasos(d, '2027-07-01')).toEqual([]);
    expect(regras(d, '2027-07-01')).not.toContain(5);
  });
  it('atrasos: tarefa vencida, etapa de trimestre encerrado e prazo vencido; compromisso não', () => {
    const d = D({ tasks: [tar('t', '2027-03-01'), tar('e', '2027-03-01', { evento: '1' }), tar('ok', '2027-03-01', { feito: true })], goals: [meta('m', { prazo: '2027-03-15', trims: [{ q: 1, texto: 'x', feito: false }] })] });
    expect(c.atrasos(d, '2027-04-01').map((a) => a.id)).toEqual(['t', 'p-m', 'm-1']);
  });
  it('limites: sétima meta, quarta âncora e sétimo hábito perguntam qual sai', () => {
    const l = (n: number, a: number) => Array.from({ length: n }, (_, i) => meta(`m${i}`, { ancora: i < a }));
    expect(c.conflitoMeta(D({ goals: l(6, 0) }), meta('n'))?.opcoes).toHaveLength(6);
    expect(c.conflitoMeta(D({ goals: l(4, 3) }), meta('n', { ancora: true }))?.opcoes).toHaveLength(3);
    expect(c.conflitoMeta(D({ goals: l(5, 2) }), meta('n', { ancora: true }))).toBeNull();
    expect(c.conflitoMeta(D({ goals: [...l(5, 0), meta('pronta', { atual: 100 })] }), meta('n'))).toBeNull();
    expect(c.conflitoMeta(D({ goals: l(6, 3) }), meta('n', { status: 'pausada', ancora: true }))).toBeNull();
    const hs = Array.from({ length: 6 }, (_, i) => hab(`h${i}`, 1, 1));
    expect(c.conflitoHabito(D({ habits: hs }), hab('n', 1, 1))?.opcoes).toHaveLength(6);
    expect(c.conflitoHabito(D({ habits: hs }), hab('n', 1, 1, '1'))).toBeNull();
  });
});

describe('carreira', () => {
  it('ação de carreira: tarefa do pilar concluída ou conversa realizada na semana', () => {
    const conversa = (situacao: string) => D({ carreira: { contatos: [{ id: 'c', data: '2027-01-06', gabinete: 'A. B.', situacao }] } });
    expect(c.acaoDeCarreira(conversa('feita'), S2)).toBe(true);
    expect(c.acaoDeCarreira(conversa('a fazer'), S2)).toBe(false);
    expect(c.acaoDeCarreira(conversa('feita'), S3)).toBe(false);
    expect(c.acaoDeCarreira(D({ tasks: [tar('t', '2027-01-05', { pilar: 'carreira', feito: true })] }), S2)).toBe(true);
    // Vale a semana em que a tarefa foi feita, não a data prevista.
    expect(c.acaoDeCarreira(D({ tasks: [tar('t', '2027-01-05', { pilar: 'carreira', feito: true, em: new Date(2027, 0, 12).getTime() })] }), S3)).toBe(true);
  });
  it('contratos só depois da residência', () => {
    const d = D({ carreira: { fimResidencia: '2027-09-30' } });
    expect([c.podeContratar(d, '2027-09-30'), c.podeContratar(d, '2027-10-01'), c.podeContratar(D({}), '2027-10-01')]).toEqual([false, true, true]);
    expect(c.podeContratar(D({ carreira: { fimResidencia: '2027-06-30' } }), '2027-07-01')).toBe(false);
  });
  it('bloco só na sexta-feira', () => expect(['2027-01-07', '2027-01-08', '2027-01-09'].map((x) => c.diaDoBloco(D({}), x))).toEqual([false, true, false]));
  it('paz: quatro últimas semanas respondidas', () => {
    const r = ['nao', 'sim', 'sim', undefined, 'nao', 'sim'];
    expect(c.paz(D(Object.fromEntries(r.map((semExtra, i) => [`week-${SEMANAS[i]}`, { semExtra }]))), '2027-03-01')).toEqual({ livres: 3, respondidas: 4 });
  });
  it('proposta comparada ao piso, e meses cobertos pela reserva', () => {
    expect(c.textoDiferenca(c.diferencaDoPiso(8000), 'do seu piso').replace(/\s/g, ' ')).toBe('R$ 2.000,00 abaixo do seu piso');
    const d = D({ cfg: { reservaIni: 3000 }, 'fin-2027-01': { fixos: 1000, cartao: 500, reserva: 1000 }, 'fin-2027-02': { fixos: 1000, outros: 1500 }, 'fin-2027-03': {} });
    expect(c.mesesCobertos(d)).toBe(2);
    expect(c.mesesCobertos(D({ cfg: { reservaIni: 3000 } }))).toBeNull();
  });
  it('próxima ação: bloco na sexta, tarefa do dia, depois âncora', () => {
    const goals = [meta('x'), meta('c', { pilar: 'carreira', ancora: true, proxima: 'ligar' })];
    expect(c.proximaAcao(D({ goals, tasks: [tar('t', '2027-01-08')] }), '2027-01-08')).toMatchObject({ tipo: 'bloco', texto: 'ligar' });
    expect(c.proximaAcao(D({ goals, tasks: [tar('t', '2027-01-07')] }), '2027-01-07')).toMatchObject({ tipo: 'tarefa' });
    expect(c.proximaAcao(D({ goals }), '2027-01-07')).toMatchObject({ tipo: 'meta', texto: 'ligar' });
    expect(c.proximaAcao(D({}), '2027-01-07')).toBeNull();
  });
});

describe('precisa ser corrigido', () => {
  const HOJE = '2027-01-18';
  it('1: duas semanas sem registro', () => {
    expect(regras(D({ habits: [hab('a', 1, 1)] }), HOJE)).toContain(1);
    expect(regras(D({ habits: [hab('a', 1, 1)], 'hab-2027-01': { a: [12] } }), HOJE)).not.toContain(1);
    expect(regras(D({}), HOJE)).toEqual([]);
  });
  it('2: humor baixo em 5 de ao menos 7 registros', () => {
    const h = (xs: number[]) => D({ 'sau-2027-01': Object.fromEntries(xs.map((humor, i) => [String(10 + i), { humor }])) });
    expect(regras(h([1, 2, 1, 2, 2, 4, 4]), HOJE)).toContain(2);
    expect(regras(h([1, 2, 1, 2, 4, 4, 4]), HOJE)).not.toContain(2);
    expect(regras(h([1, 1, 1, 1, 1, 1]), HOJE)).not.toContain(2);
  });
  it('3: estudo sem ação de carreira em duas semanas', () => {
    const study = [{ data: '2027-01-05', min: 30 }, { data: '2027-01-12', min: 30 }];
    expect(regras(D({ study }), HOJE)).toContain(3);
    expect(regras(D({ study, carreira: { contatos: [{ id: 'c', data: '2027-01-12', gabinete: 'A', situacao: 'feita' }] } }), HOJE)).not.toContain(3);
  });
  it('4: ponto de virada sem sinal de vaga', () => {
    const g = { goals: [meta('c', { pilar: 'carreira' })] }, com = (situacao: string) => D({ ...g, carreira: { contatos: [{ id: 'c', data: '2027-05-01', gabinete: 'A', situacao }] } });
    expect(regras(com('feita'), '2027-06-29')).not.toContain(4);
    expect(regras(com('feita'), '2027-06-30')).toContain(4);
    expect(regras(com('entrevista'), '2027-06-30')).not.toContain(4);
  });
  it('5 e 7: sem próxima ação e abaixo do ritmo', () => {
    expect(regras(D({ goals: [meta('m', { proxima: ' ', atual: 100 })] }), HOJE)).not.toContain(5);
    expect(regras(D({ goals: [meta('m', { proxima: ' ' })] }), HOJE)).toContain(5);
    expect(regras(D({ goals: [meta('m')] }), '2027-02-10')).not.toContain(7);
    expect(regras(D({ goals: [meta('m')] }), '2027-02-20')).toContain(7);
    expect(regras(D({ goals: [meta('m', { atual: 9 })] }), '2027-02-20')).not.toContain(7);
  });
  it('6: fatura acima do teto', () => {
    const f = (cartao: number) => D({ cfg: { tetos: { 1: 3500 } }, 'fin-2027-01': { cartao } });
    expect(c.todasCorrecoes(f(3600), HOJE)[0].fato.replace(/\s/g, ' ')).toBe('Fatura de janeiro de 2027 R$ 100,00 acima do teto');
    expect(regras(f(3500), HOJE)).not.toContain(6);
  });
  it('8: hábito abaixo do piso nas três últimas semanas com registro', () => {
    const d = (dias: number[]) => D({ habits: [hab('a', 5, 2), hab('b', 1, 1)], 'hab-2027-01': { a: dias, b: [4, 11, 18] } });
    expect(regras(d([4, 11, 18]), '2027-01-25')).toContain(8);
    expect(regras(d([4, 11, 18, 19]), '2027-01-25')).not.toContain(8);
  });
  it('9 e 10: dia cheio e revisão do mês anterior', () => {
    expect(regras(D({ tasks: [1, 2, 3, 4].map((i) => tar(`${i}`, HOJE)) }), HOJE)).toContain(9);
    expect(regras(D({ tasks: [tar('a', '')] }), '2027-02-01')).toContain(10);
    expect(regras(D({ tasks: [tar('a', '')], 'revm-2027-01': { a: 'ok' } }), '2027-02-01')).not.toContain(10);
  });
  it('mostra no máximo três, na ordem de importância', () => {
    const d = D({ goals: [1, 2, 3, 4].map((i) => meta(`m${i}`, { proxima: '' })), tasks: [1, 2, 3, 4].map((i) => tar(`${i}`, HOJE)) });
    expect(c.correcoes(d, HOJE).map((x) => x.regra)).toEqual([1, 5, 5]);
    for (let h = '2026-12-28'; h < '2028-01-05'; h = somarDias(h, 9)) { const r = regras(d, h); expect(r).toEqual([...r].sort((a, b) => a - b)); }
  });
});
describe('finanças, compras e estudos', () => {
  it('caso de aceitação de janeiro', () => {
    const d = D({ cfg: { tetos: { 1: 3500 } }, 'fin-2027-01': { renda: 8500, fixos: 2000, cartao: 3600, outros: 1000, reserva: 500 }, 'fin-2027-02': { nota: 'x', teto: 10 } });
    expect(c.mesFinanceiro(d, '2027-01')).toEqual({ renda: 8500, saidas: 6600, guardado: 500, sobra: 1400, folga: -100 });
    expect(c.mesFinanceiro(d, '2027-02')).toBeNull();
    expect([c.tetoDoMes(d, '2027-02'), c.tetoDoMes(d, '2027-03'), c.reservaAcumulada(d)]).toEqual([10, 3500, 500]);
  });
  it('espera de 48 horas até R$ 500,00 e de 7 dias acima disso', () => {
    expect([500, 500.01].map((valor) => c.liberaEm({ texto: 'x', valor, t: 0 }) / 3600000)).toEqual([48, 168]);
    expect(c.valorDesistido([{ texto: 'a', valor: 100, t: 0, res: 'Desisti' }, { texto: 'b', valor: 50, t: 0, res: 'Comprei' }, { texto: 'c', valor: 9, t: 0 }])).toBe(100);
  });
  it('horas da semana e do ano, e disciplina mais fraca primeiro', () => {
    const d = D({ study: [{ data: '2027-01-04', min: 30, d: 'Civil', q: 10, a: 9 }, { data: '2027-01-10', min: 60, d: 'Penal ', q: 10, a: 4 }, { data: '2027-01-11', min: 30, d: 'civil', q: 10, a: 7 }] });
    expect(c.horasDaSemana(d, S2)).toBe(1.5);
    expect(c.totalDeEstudos(d)).toEqual({ horas: 2, questoes: 30, acerto: 20 / 30 });
    expect(c.porDisciplina(d).map((x) => [x.nome, x.q, x.taxa])).toEqual([['Penal', 10, 0.4], ['Civil', 20, 0.8]]);
  });
});
it('números no formato brasileiro', () => expect(['1.250,50', '8.500', '3,5', '10.5', '', 'x', null].map(numero)).toEqual([1250.5, 8500, 3.5, 10.5, 0, 0, 0]));
