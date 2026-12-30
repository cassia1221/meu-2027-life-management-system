import { diaValido } from './datas';
import { habitos, ligado, metas, rotina, sessoes, tarefas, type Dados } from './tipos';

export const APP = 'meu-2027';
export const VERSAO = 1;
/** `extras` são campos do arquivo que este aplicativo não reconhece e devolve intactos. */
export type Extras = Record<string, unknown>;
export type Backup = { app: string; versao: number; em: string; dados: Dados; [extra: string]: unknown };

export const montar = (dados: Dados, extras: Extras = {}): Backup =>
  ({ ...extras, app: APP, versao: VERSAO, em: new Date().toISOString(), dados });

const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const LISTAS: Record<string, string> = {
  goals: 'metas', habits: 'hábitos', tasks: 'tarefas', routine: 'rotina', consult: 'consultas',
  wish: 'compras', study: 'estudos', wins: 'conquistas',
};
const COM_ID = new Set(['goals', 'habits', 'tasks', 'routine', 'consult']);
const TEXTOS: Record<string, string[]> = {
  goals: ['titulo'], habits: ['nome'], tasks: ['texto'], routine: ['texto', 'h'], consult: ['texto'],
};
const OPCIONAIS_TEXTO = ['proxima', 'indicador', 'acomp', 'pilar', 'unidade', 'status'];

export type Leitura = { ok: true; dados: Dados; extras: Extras; em: string } | { ok: false; erro: string };

function conferir(chave: string, v: unknown): string | null {
  const nome = LISTAS[chave];
  if (nome) {
    if (!Array.isArray(v)) return `A lista de ${nome} não está no formato esperado.`;
    const ids = new Set<string>();
    for (const [i, x] of v.entries()) {
      const onde = `O item ${i + 1} de ${nome}`;
      if (!obj(x)) return `${onde} não está no formato esperado.`;
      if (COM_ID.has(chave)) {
        if (typeof x.id !== 'string' || !x.id) return `${onde} está sem identificação.`;
        if (ids.has(x.id)) return `${onde} repete a identificação de outro.`;
        ids.add(x.id);
      }
      for (const c of TEXTOS[chave] ?? []) if (typeof x[c] !== 'string') return `${onde} está sem o campo "${c}".`;
      for (const c of OPCIONAIS_TEXTO) if (x[c] != null && typeof x[c] !== 'string') return `${onde} tem um valor inválido em "${c}".`;
      for (const c of ['data', 'inicio', 'prazo']) if (x[c] != null && x[c] !== '' && !diaValido(x[c])) return `${onde} tem uma data inválida.`;
      if (chave === 'study' && !diaValido(x.data)) return `${onde} está sem data.`;
      if (chave === 'wish' && (typeof x.texto !== 'string' || typeof x.t !== 'number')) return `${onde} está incompleto.`;
      if (chave === 'goals') {
        if (x.tipo !== 'numero' && x.tipo !== 'etapas') return `${onde} está sem o tipo de acompanhamento.`;
        if (x.trims != null && (!Array.isArray(x.trims) || !x.trims.every((t) => obj(t) && [1, 2, 3, 4].includes(t.q as number) && typeof t.texto === 'string')))
          return `${onde} tem etapas em formato inválido.`;
      }
      if (chave === 'habits' && x.hist != null && (!Array.isArray(x.hist) || !x.hist.every((h) => obj(h) && typeof h.de === 'string')))
        return `${onde} tem um histórico inválido.`;
    }
    return null;
  }
  if (/^(cfg|exam|rev-ano|revt-[1-4])$/.test(chave) || /^(week-\d{4}-\d{2}-\d{2}|(hab|fin|sau|revm)-\d{4}-\d{2})$/.test(chave)) {
    if (!obj(v)) return `O registro "${chave}" não está no formato esperado.`;
    if (chave.startsWith('hab-') && !Object.values(v).every((x) => Array.isArray(x))) return `O registro "${chave}" tem marcações inválidas.`;
    if (chave.startsWith('sau-') && !Object.values(v).every(obj)) return `O registro "${chave}" tem dias inválidos.`;
  }
  return null; // chaves desconhecidas são preservadas sem conferência
}

export function ler(texto: string): Leitura {
  let x: unknown;
  try { x = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { return { ok: false, erro: 'O arquivo não é um backup legível. Ele pode estar incompleto.' }; }
  if (!obj(x) || x.app !== APP) return { ok: false, erro: 'Este arquivo não é um backup do Meu 2027.' };
  if (typeof x.versao !== 'number') return { ok: false, erro: 'O arquivo não informa a versão do backup.' };
  if (x.versao > VERSAO) return { ok: false, erro: 'O backup foi feito em uma versão mais nova. Atualize o aplicativo e tente de novo.' };
  if (!obj(x.dados)) return { ok: false, erro: 'O arquivo não contém os dados.' };
  for (const [k, e] of Object.entries(x.dados)) {
    if (!obj(e) || !('v' in e) || typeof e.t !== 'number') return { ok: false, erro: `O registro "${k}" está incompleto.` };
    const erro = conferir(k, e.v);
    if (erro) return { ok: false, erro };
  }
  const { app: _a, versao: _v, em, dados, ...extras } = x;
  return { ok: true, dados: dados as Dados, extras, em: typeof em === 'string' ? em : '' };
}

export function resumo(d: Dados): string[] {
  const m = metas(d), h = habitos(d);
  const espera = h.filter((x) => ligado(x.off)).length;
  const pl = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  return [
    `${pl(m.length, 'meta', 'metas')}, ${pl(m.filter((x) => x.ancora).length, 'âncora', 'âncoras')}`,
    `${pl(h.length - espera, 'hábito ativo', 'hábitos ativos')} e ${espera} em espera`,
    pl(tarefas(d).length, 'tarefa', 'tarefas'),
    pl(rotina(d).length, 'horário na rotina', 'horários na rotina'),
    pl(sessoes(d).length, 'sessão de estudo', 'sessões de estudo'),
    pl(Object.keys(d).filter((k) => /^(hab|fin|sau|dia)-/.test(k)).length, 'mês com registros', 'meses com registros'),
  ];
}
