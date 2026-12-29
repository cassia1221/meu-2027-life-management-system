import { expect, it } from 'vitest';
import { bloqueioAncora, bloqueioHabito, avisoDiaCheio } from '../src/nucleo/acoes';
import { ler, montar } from '../src/nucleo/backup';
import type { Dados } from '../src/nucleo/tipos';

const arq = (dados: unknown, x = {}) => JSON.stringify({ app: 'meu-2027', versao: 1, em: '2027-01-01T00:00:00Z', dados, ...x });
const erro = (t: string) => { const r = ler(t); return r.ok ? null : r.erro; };

it('ida e volta mantém tudo, inclusive campos desconhecidos', () => {
  const dados = { goals: { v: [{ id: 'a', titulo: 'A', tipo: 'etapas', trims: [{ q: 1, texto: 'e', feito: false, z: 1 }], novo: [1] }], t: 5, origem: 'x' }, futuro: { v: 3, t: 9 } };
  const r = ler(arq(dados, { aparelho: 'x' }));
  if (!r.ok) throw new Error(r.erro);
  const volta = JSON.parse(JSON.stringify(montar(r.dados, r.extras)));
  expect(volta.dados).toEqual(dados);
  expect(volta.aparelho).toBe('x');
});
it('recusa arquivos inválidos', () => {
  expect(erro('{"app":')).toMatch(/legível/);
  expect(erro('{"app":"outro"}')).toMatch(/não é um backup/);
  expect(erro(arq({}, { versao: 2 }))).toMatch(/mais nova/);
  expect(erro(arq({ goals: { v: {}, t: 1 } }))).toMatch(/metas/);
  expect(erro(arq({ goals: { v: [] } }))).toMatch(/incompleto/);
  expect(erro(arq({ tasks: { v: [{ id: 'a', texto: 'x', data: '2027-02-30' }], t: 1 } }))).toMatch(/data inválida/);
  expect(erro(arq({ habits: { v: [{ id: 'a', nome: 'x' }, { id: 'a', nome: 'y' }], t: 1 } }))).toMatch(/repete/);
  expect(erro(arq({ 'hab-2027-01': { v: { a: 3 }, t: 1 } }))).toMatch(/marcações/);
});
it('limites: quarta âncora e sétimo hábito bloqueiam, quarta tarefa avisa', () => {
  const l = (n: number, x: object) => Array.from({ length: n }, (_, i) => ({ id: String(i), ...x }));
  const d = { goals: { v: l(3, { ancora: true, status: 'ativa' }), t: 1 }, habits: { v: l(6, { off: '' }), t: 1 }, tasks: { v: l(3, { data: '2027-01-04', feito: false }), t: 1 } } as Dados;
  expect(bloqueioAncora(d, { id: 'n', ancora: true, status: 'ativa' })).toMatch(/3 metas/);
  expect(bloqueioAncora(d, { id: '0', ancora: true, status: 'ativa' })).toBeNull();
  expect(bloqueioAncora(d, { id: 'n', ancora: true, status: 'pausada' })).toBeNull();
  expect(bloqueioHabito(d, { id: 'n', off: '' })).toMatch(/6 hábitos/);
  expect(bloqueioHabito(d, { id: 'n', off: '1' })).toBeNull();
  expect(avisoDiaCheio(d, { id: 'n', data: '2027-01-04', evento: '' })).toMatch(/3 tarefas/);
});
