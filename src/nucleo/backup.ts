import { diaValido } from './datas';
import { habitos, ligado, metas, plural, rotina, tarefas, type Dados } from './tipos';

/* Formato oficial: { app, versao, em, dados }. O que não for reconhecido volta intacto no próximo backup. */
export const APP = 'meu-2027', VERSAO = 1;
export const montar = (dados: Dados, extras: Record<string, unknown> = {}) => ({ ...extras, app: APP, versao: VERSAO, em: new Date().toISOString(), dados });
export type Leitura = { ok: true; dados: Dados; extras: Record<string, unknown>; em: number } | { ok: false; erro: string };

type Obj = Record<string, unknown>;
const obj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const opcional = (tipo: 'string' | 'number') => (x: unknown) => x == null || typeof x === tipo;
const texto = (x: unknown) => typeof x === 'string';
const data = (x: unknown) => x == null || x === '' || diaValido(x);
const quantia = (x: unknown) => x == null || typeof x === 'number' || typeof x === 'string';

type Regras = Record<string, (x: unknown) => boolean>;
const LISTAS: Record<string, [nome: string, regras: Regras, semId?: boolean]> = {
  goals: ['metas', {
    titulo: texto, pilar: texto, status: (x) => ['ativa', 'pausada', 'abandonada'].includes(x as string), tipo: (x) => x === 'numero' || x === 'etapas', inicio: data, prazo: data,
    proxima: opcional('string'), indicador: opcional('string'), acomp: opcional('string'), unidade: opcional('string'), alvo: quantia, atual: quantia,
    trims: (x) => x == null || (Array.isArray(x) && x.every((t) => obj(t) && [1, 2, 3, 4].includes(t.q as number) && texto(t.texto))),
  }],
  habits: ['hábitos', { nome: texto, alvo: quantia, min: quantia, hist: (x) => x == null || (Array.isArray(x) && x.every((v) => obj(v) && texto(v.de))) }],
  tasks: ['tarefas', { texto, data, pilar: opcional('string'), em: opcional('number') }],
  routine: ['rotina', { texto, h: texto }],
  consult: ['consultas', { texto, data }],
  wish: ['compras', { texto, valor: quantia, t: (x) => typeof x === 'number' }, true],
  study: ['estudos', { data: (x) => diaValido(x), min: quantia }, true],
  wins: ['conquistas', { texto, data }, true],
};
const CARREIRA: Record<string, Regras> = {
  contatos: { id: texto, gabinete: texto, data, situacao: texto }, propostas: { id: texto, gabinete: opcional('string'), data, liquido: quantia },
  contratos: { id: texto, descricao: opcional('string'), data, liquido: quantia },
};
function conferirLista(v: unknown, nome: string, regras: Regras, comId: boolean): string | null {
  if (!Array.isArray(v)) return `A lista de ${nome} não está no formato esperado.`;
  const ids = new Set<unknown>();
  for (const [i, x] of v.entries()) {
    const onde = `O item ${i + 1} de ${nome}`;
    if (!obj(x)) return `${onde} não está no formato esperado.`;
    if (comId && (typeof x.id !== 'string' || !x.id)) return `${onde} está sem identificação.`;
    if (comId && ids.has(x.id)) return `${onde} repete a identificação de outro.`;
    ids.add(x.id);
    for (const [c, f] of Object.entries(regras)) if (!f(x[c])) return `${onde} tem um valor inválido no campo "${c}".`;
  }
  return null;
}
function conferir(k: string, v: unknown): string | null {
  const l = Object.hasOwn(LISTAS, k) ? LISTAS[k] : null;
  if (l) return conferirLista(v, l[0], l[1], !l[2]);
  const invalido = `O registro "${k}" não está no formato esperado.`;
  if (/^dia-\d{4}-\d{2}$/.test(k)) return Array.isArray(v) ? null : invalido;
  if (!/^(cfg|exam|carreira|rev-ano|revt-[1-4]|week-\d{4}-\d{2}-\d{2}|(hab|fin|sau|revm)-\d{4}-\d{2})$/.test(k)) return null;
  if (!obj(v)) return invalido;
  if (k.startsWith('hab-') && !Object.values(v).every(Array.isArray)) return invalido;
  if (k.startsWith('sau-') && !Object.values(v).every(obj)) return invalido;
  if (k.startsWith('week-') && !['foco', 'modo', 'fiz', 'travou', 'proxima', 'semExtra'].every((c) => opcional('string')(v[c]))) return invalido;
  if (k === 'cfg' && ![v.visao, v.tetos].every((x) => x == null || obj(x))) return invalido;
  if (k === 'cfg' && obj(v.visao) && !Object.values(v.visao).every(opcional('string'))) return invalido;
  if (k === 'carreira') {
    if (!data(v.fimResidencia) || !data(v.inicio) || !opcional('string')(v.blocoDia) || !opcional('string')(v.blocoHora) || !(v.preparo == null || Array.isArray(v.preparo))) return invalido;
    for (const [c, r] of Object.entries(CARREIRA)) { const e = v[c] == null ? null : conferirLista(v[c], c, r, true); if (e) return e; }
  }
  return null;
}
export function ler(conteudo: string): Leitura {
  const erro = (e: string): Leitura => ({ ok: false, erro: e });
  let x: unknown;
  try { x = JSON.parse(conteudo.replace(/^\uFEFF/, '')); } catch { return erro('O arquivo não é legível. Ele pode estar incompleto.'); }
  if (!obj(x) || x.app !== APP) return erro('Este arquivo não é um backup do Meu 2027.');
  if (typeof x.versao !== 'number') return erro('O arquivo não informa a versão.');
  if (x.versao > VERSAO) return erro('O backup foi feito em uma versão mais nova. Atualize o aplicativo primeiro.');
  if (!obj(x.dados)) return erro('O arquivo não contém os dados.');
  for (const [k, e] of Object.entries(x.dados)) {
    if (!obj(e) || !('v' in e) || typeof e.t !== 'number') return erro(`O registro "${k}" está incompleto.`);
    const r = e.v == null ? null : conferir(k, e.v);
    if (r) return erro(r);
  }
  const { app: _a, versao: _v, em, dados, ...extras } = x;
  return { ok: true, dados: dados as Dados, extras, em: typeof em === 'string' ? Date.parse(em) || 0 : 0 };
}
/** Momento da última alteração nos dados deste aparelho. */
export const ultimaMudanca = (d: Dados) => Object.values(d).reduce((m, e) => Math.max(m, e.t), 0);

export function resumo(d: Dados): string[] {
  const m = metas(d), h = habitos(d), n = (s: string) => m.filter((x) => x.status === s);
  const espera = h.filter((x) => ligado(x.off)).length;
  return [
    `${plural(m.length, 'meta', 'metas')}: ${plural(n('ativa').length, 'ativa', 'ativas')}, ${plural(n('ativa').filter((x) => x.ancora).length, 'âncora', 'âncoras')}, ${plural(n('pausada').length, 'pausada', 'pausadas')}`,
    `${plural(h.length - espera, 'hábito ativo', 'hábitos ativos')} e ${espera} em espera`,
    plural(tarefas(d).length, 'tarefa', 'tarefas'), plural(rotina(d).length, 'horário na rotina', 'horários na rotina'),
  ];
}
