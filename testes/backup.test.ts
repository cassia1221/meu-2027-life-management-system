import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { ler, montar, resumo } from '../src/nucleo/backup';

const arq = (dados: unknown, x = {}) => JSON.stringify({ app: 'meu-2027', versao: 1, em: '2027-01-01T00:00:00Z', dados, ...x });
const erro = (t: string) => { const r = ler(t); return r.ok ? '' : r.erro; };
const g = { id: 'a', titulo: 'A', pilar: 'lazer', status: 'ativa', tipo: 'etapas', trims: [{ q: 1, texto: 'e', feito: false, z: 1 }], novo: [1] };

it('ida e volta preserva tudo, inclusive o que não reconhece', () => {
  const dados = { goals: { v: [g], t: 5, origem: 'x' }, futuro: { v: 3, t: 9 }, carreira: { v: { contatos: [], outro: 1 }, t: 1 }, glow: { v: { a: 1 }, t: 2 } };
  const r = ler(arq(dados, { aparelho: 'x' }));
  if (!r.ok) throw new Error(r.erro);
  expect(JSON.parse(JSON.stringify(montar(r.dados, r.extras)))).toMatchObject({ dados, aparelho: 'x' });
});
it('aceita arquivo sem as chaves novas', () => expect(erro(arq({}))).toBe(''));
it('recusa arquivos inválidos com explicação', () => {
  const casos: [string, RegExp][] = [
    ['{"app":', /legível/], ['{"app":"outro"}', /não é um backup/], [arq({}, { versao: 2 }), /mais nova/], [arq({ goals: { v: {}, t: 1 } }), /metas/], [arq({ goals: { v: [] } }), /incompleto/],
    [arq({ goals: { v: [{ ...g, status: 'x' }], t: 1 } }), /status/], [arq({ tasks: { v: [{ id: 'a', texto: 'x', data: '2027-02-30' }], t: 1 } }), /"data"/],
    [arq({ habits: { v: [{ id: 'a', nome: 'x' }, { id: 'a', nome: 'y' }], t: 1 } }), /repete/], [arq({ 'hab-2027-01': { v: { a: 3 }, t: 1 } }), /formato/],
    [arq({ carreira: { v: { contatos: [{ id: 'a' }] }, t: 1 } }), /gabinete/], [arq({ 'week-2027-01-04': { v: { foco: 3 }, t: 1 } }), /formato/],
  ];
  for (const [t, r] of casos) expect(erro(t)).toMatch(r);
});
const REAL = 'dados/dados-iniciais.json';
it.skipIf(!existsSync(REAL))('o arquivo inicial é aceito e resumido', () => {
  const r = ler(readFileSync(REAL, 'utf8'));
  if (!r.ok) throw new Error(r.erro);
  expect(resumo(r.dados).slice(0, 2)).toEqual(['9 metas: 6 ativas, 3 âncoras, 3 pausadas', '2 hábitos ativos e 4 em espera']);
});
