import { describe, expect, it } from 'vitest';
import { cai, editar, encerrar, ocorrencias, pendentes, planoInicial, proxima, reagendar } from '../../menos-feed/src/nucleo/agenda';
import { lerBackup, montar } from '../../menos-feed/src/nucleo/backup';
import { minutosDe, pausar, transcorrido, type Foco } from '../../menos-feed/src/nucleo/foco';
import { gerarIcs, linkGoogle } from '../../menos-feed/src/nucleo/ics';
import { conquistas, indicadores, tempoPorAtividade } from '../../menos-feed/src/nucleo/indicadores';
import { aleatoria, descobertaDoDia, mesPessoal, proximoDaArea, sugestoes } from '../../menos-feed/src/nucleo/recomendar';
import { mesclar } from '../../menos-feed/src/nucleo/sincronizar';
import { todos, type Estado, type Nota, type Tarefa } from '../../menos-feed/src/nucleo/tipos';
import { somarDias } from '../../src/nucleo/datas';

const T = (p: Partial<Tarefa> = {}): Tarefa => ({ id: 't', titulo: 'Estudo', data: '2027-01-04', hora: '20:30', min: 20, area: 'psicologia', nota: '', rep: 'semanal', feitas: [], puladas: [], ...p });
const N = (p: Partial<Nota>): Nota => ({ id: 'n', titulo: 'x', texto: '', categoria: 'Ideia', tags: [], dia: '2027-01-04', fonte: '', favorito: false, colecoes: [], ...p });
const E = (...r: [string, unknown][]): Estado => Object.fromEntries(r.map(([k, v]) => [k, { k, v, t: 1 }]));
let n = 0; const id = () => `novo${++n}`;

describe('agenda', () => {
  it('repete por semana, dia e mês, com fim e exceções', () => {
    expect(cai(T(), '2027-01-11')).toBe(true); expect(cai(T(), '2027-01-12')).toBe(false); expect(cai(T(), '2026-12-28')).toBe(false);
    expect(cai(T({ ate: '2027-01-10' }), '2027-01-11')).toBe(false); expect(cai(T({ puladas: ['2027-01-11'] }), '2027-01-11')).toBe(false);
    expect(cai(T({ rep: 'mensal', data: '2027-01-31' }), '2027-02-28')).toBe(true); expect(cai(T({ rep: 'mensal', data: '2027-01-31' }), '2027-03-31')).toBe(true); expect(cai(T({ rep: 'mensal', data: '2027-01-31' }), '2027-03-28')).toBe(false);
  });
  it('reagenda só a ocorrência escolhida', () => {
    const r = reagendar(T(), '2027-01-11', '2027-01-13', 'nova');
    expect(ocorrencias(r, '2027-01-10', '2027-01-20').map((o) => [o.tarefa.id, o.dia])).toEqual([['nova', '2027-01-13'], ['t', '2027-01-18']]);
  });
  it('editar a série não altera o passado', () => {
    const t = T({ feitas: ['2027-01-04'] }), r = editar(t, { ...t, hora: '07:00', data: '2027-01-18' }, '2027-01-18', 'nova');
    expect(ocorrencias(r, '2027-01-01', '2027-01-26').map((o) => [o.dia, o.tarefa.hora, o.feita])).toEqual([['2027-01-04', '20:30', true], ['2027-01-11', '20:30', false], ['2027-01-18', '07:00', false], ['2027-01-25', '07:00', false]]);
    expect(encerrar(t, '2027-01-18')?.ate).toBe('2027-01-17'); expect(encerrar(t, '2027-01-04')).toBeNull();
  });
  it('esquece pendências com mais de duas semanas e acha a próxima', () => {
    expect(pendentes([T()], '2027-02-10').map((o) => o.dia)).toEqual(['2027-02-01', '2027-02-08']);
    expect(proxima([T()], '2027-01-04', '21:00')?.dia).toBe('2027-01-11'); expect(proxima([T()], '2027-01-04', '10:00')?.dia).toBe('2027-01-04');
  });
  it('monta a semana pedida, respeita descanso e ritmo', () => {
    const g = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, ativo: dia !== 3, hora: '20:00' }));
    const p = planoInicial(g, [], 'moderada', '2027-01-04', id);
    expect(p.map((t) => [t.area, t.min])).toEqual([['revisao', 45], ['psicologia', 20], ['arte', 20], ['moda', 20], ['curiosidades', 15], ['cinema', 90]]);
    expect(p.find((t) => t.area === 'psicologia')!.data).toBe('2027-01-04'); expect(p[0].data).toBe('2027-01-10');
    expect(planoInicial(g, [], 'leve', '2027-01-04', id)[1].min).toBe(10);
  });
});
describe('recomendação', () => {
  const est = (...ids: string[]) => ids.map((i, k) => ({ id: i, dia: somarDias('2027-01-01', k) }));
  it('segue as ligações, explica o motivo e não repete o que já foi estudado', () => {
    const s = sugestoes(est('impressionismo'), []).map((x) => x.item.id);
    expect(s.length).toBe(4); expect(['monet', 'renoir', 'degas', 'pos-impressionismo', 'historia-da-fotografia', 'van-gogh']).toEqual(expect.arrayContaining(s));
    expect(sugestoes(est('impressionismo'), [])[0].motivo).toContain('Impressionismo');
    expect(sugestoes(est('impressionismo', 'monet'), []).some((x) => x.item.id === 'monet')).toBe(false);
    expect(sugestoes([], [])).toEqual([]);
  });
  it('a descoberta é estável no dia, varia entre dias e não muda ao ser estudada', () => {
    const d = descobertaDoDia('2027-03-10', [], []);
    expect(descobertaDoDia('2027-03-10', [{ id: d.id, dia: '2027-03-10' }], []).id).toBe(d.id);
    expect(new Set(Array.from({ length: 30 }, (_, i) => descobertaDoDia(somarDias('2027-03-01', i), [], []).id)).size).toBe(30);
  });
  it('prioriza o tema do mês e sorteia inéditas', () => {
    expect(proximoDaArea('filosofia', [], mesPessoal(1))!.id).toBe('socrates');
    expect(['leonardo', 'renascimento']).toContain(proximoDaArea('arte', [], mesPessoal(1))!.id);
    expect(proximoDaArea('cinema', [], mesPessoal(1))!.id).toBe('cinema:retrato-de-uma-jovem');
    expect(aleatoria([], 'freud', () => 0).id).not.toBe('freud');
    expect(mesPessoal(1, { id: '1', troca: { artista: 'monet' }, extras: [], feitos: [], reflexao: '', revisao: '' }).artista).toBe('monet');
  });
});
describe('indicadores', () => {
  it('conta experiências e reconhece cinco dias em sete', () => {
    const e = E(...[4, 5, 6, 8, 10].map((d): [string, unknown] => [`estudo:x${d}`, { id: `x${d}`, dia: `2027-01-${String(d).padStart(2, '0')}` }]),
      ['nota:a', N({ id: 'a', categoria: 'Experiência', museu: true, dia: '2027-01-06' })], ['sessao:s', { id: 's', dia: '2027-01-06', min: 90, atividade: 'leitura', nota: '' }], ['sessao:r', { id: 'r', dia: '2027-01-06', min: 40, atividade: 'redes', nota: '' }]);
    expect(indicadores(e)).toMatchObject({ dias: 5, horas: 1.5, experiencias: 1 });
    const c = Object.fromEntries(conquistas(e).map((x) => [x.id, x.dia]));
    expect(c).toMatchObject({ descoberta: '2027-01-04', semana: '2027-01-10', museu: '2027-01-06' }); expect(c.mes).toBeUndefined();
    expect(tempoPorAtividade(e, '2027-01-04', '2027-01-10').slice(0, 2).map((x) => x.min)).toEqual([40, 90]);
  });
  it('só redes sociais não contam como dia de curiosidade', () => expect(indicadores(E(['sessao:r', { id: 'r', dia: '2027-01-06', min: 40, atividade: 'redes', nota: '' }])).dias).toBe(0));
});
describe('calendário externo', () => {
  it('gera evento com repetição, exceção e alerta de 10 minutos', () => {
    const s = gerarIcs([T({ titulo: 'Arte, moda; e mais', puladas: ['2027-01-11'], ate: '2027-02-01', nota: 'linha 1\nlinha 2' })]);
    for (const x of ['DTSTART:20270104T203000', 'DURATION:PT20M', 'RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20270201T235900', 'EXDATE:20270111T203000', 'TRIGGER:-PT10M', 'SUMMARY:Arte\\, moda\\; e mais', 'DESCRIPTION:linha 1\\nlinha 2']) expect(s).toContain(x);
    expect(s.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(gerarIcs([T({ hora: '', rep: 'nenhuma' })])).toContain('DTSTART;VALUE=DATE:20270104');
    expect(gerarIcs([T({ rep: 'mensal', data: '2027-01-31' })])).toContain('BYMONTHDAY=28,29,30,31;BYSETPOS=-1');
    expect(gerarIcs([T({ titulo: 'ã'.repeat(100) })]).replace(/\r\n /g, '')).toContain('ã'.repeat(100));
  });
  it('o link do Google atravessa a meia-noite', () => expect(new URL(linkGoogle(T({ hora: '23:50' }), '2027-01-04')).searchParams.get('dates')).toBe('20270104T235000/20270105T001000'));
});
describe('backup e sincronização', () => {
  const e = E(['tarefa:t', T()], ['nota:n', N({})], ['perfil:eu', { nome: 'Teste', interesses: [], objetivos: [], intensidade: 'leve', hora: '20:00', lembretes: true, inicio: '2027-01-01' }]);
  it('ida e volta sem perda; excluídos ficam fora', () => {
    const r = lerBackup(JSON.stringify(montar({ ...e, 'nota:z': { k: 'nota:z', v: null, t: 2, x: 1 } })));
    expect(r.ok && r.itens.map((i) => i.k).sort()).toEqual(['nota:n', 'perfil:eu', 'tarefa:t']);
  });
  it('recusa arquivos inválidos', () => {
    const arq = (k: string, v: unknown) => JSON.stringify({ app: 'menos-feed-mais-vida', versao: 1, itens: [{ k, v }] });
    for (const x of ['{', '{}', arq('nota:n', {}), arq('estranho:1', { id: '1' }), arq('tarefa:outro', T()), arq('tarefa:t', T({ data: '2027-02-31' })), arq('imagem:i', { id: 'i', url: 'https://exemplo.com/x.png' }), arq('__proto__:n', N({}))]) expect(lerBackup(x).ok, x).toBe(false);
  });
  it('vale o registro mais recente, inclusive a exclusão', () => {
    const l: Estado = { a: { k: 'a', v: 1, t: 5 }, b: { k: 'b', v: null, t: 9, x: 1 }, c: { k: 'c', v: 1, t: 1 } };
    const r = mesclar(l, [{ k: 'a', v: 2, t: 7 }, { k: 'b', v: 1, t: 3 }, { k: 'd', v: 4, t: 1 }]);
    expect(r.baixar.map((x) => x.k)).toEqual(['a', 'd']); expect(r.enviar.map((x) => x.k)).toEqual(['b', 'c']);
    expect(todos({ 'nota:b': { k: 'nota:b', v: null, t: 9, x: 1 } }, 'nota')).toEqual([]);
  });
});
describe('concentração', () => {
  const f: Foco = { modo: 'estudo', min: 20, inicio: 1000, pausado: null, acumulado: 0, titulo: '' };
  it('desconta a pausa e limita o relógio esquecido', () => {
    const p = pausar(f, 61000); expect(transcorrido(p, 999999)).toBe(60000);
    expect(transcorrido(pausar(p, 100000), 160000)).toBe(120000);
    expect(minutosDe(f, 10 * 3600000)).toBe(40); expect(minutosDe(f, 2000)).toBe(1);
  });
});
