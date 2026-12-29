import { mudar, ler } from './loja';
import { avisar } from './avisos';
import { hojeLocal, mesDe, segundaDe } from './datas';
import {
  MAX_ANCORAS, MAX_HABITOS, MAX_TAREFAS_DIA, cfg, habitos, ligado, metas, numero, tarefas,
  type Cfg, type Dados, type Habito, type ItemRotina, type Meta, type Semana, type Situacao, type Tarefa, type VersaoHabito,
} from './tipos';

export const novoId = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
type ComId = { id: string };
const salvarItem = <T extends ComId>(k: string, item: T) =>
  mudar<T[]>(k, [], (l) => (l.some((x) => x.id === item.id) ? l.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [...l, item]));
const alterar = <T extends ComId>(k: string, id: string, fn: (x: T) => T) =>
  mudar<T[]>(k, [], (l) => l.map((x) => (x.id === id ? fn(x) : x)));
function excluir<T extends ComId>(k: string, id: string, texto: string) {
  const lista = (ler()[k]?.v as T[]) ?? [];
  const i = lista.findIndex((x) => x.id === id);
  if (i < 0) return;
  const item = lista[i];
  mudar<T[]>(k, [], (l) => l.filter((x) => x.id !== id));
  avisar(texto, () => mudar<T[]>(k, [], (l) => (l.some((x) => x.id === id) ? l : [...l.slice(0, i), item, ...l.slice(i)])));
}

/* Limites. Devolvem a explicação quando bloqueiam. */
export function bloqueioAncora(d: Dados, m: Pick<Meta, 'id' | 'ancora' | 'status'>): string | null {
  if (!m.ancora || m.status !== 'ativa') return null;
  const outras = metas(d).filter((x) => x.id !== m.id && x.ancora && x.status === 'ativa').length;
  return outras >= MAX_ANCORAS ? `Já há ${MAX_ANCORAS} metas-âncora ativas. Para abrir espaço, pause uma delas ou retire a marca de âncora.` : null;
}
export function bloqueioHabito(d: Dados, h: Pick<Habito, 'id' | 'off'>): string | null {
  if (ligado(h.off)) return null;
  const outros = habitos(d).filter((x) => x.id !== h.id && !ligado(x.off)).length;
  return outros >= MAX_HABITOS ? `Já há ${MAX_HABITOS} hábitos ativos. Coloque um deles em espera antes de ativar outro.` : null;
}
export function avisoDiaCheio(d: Dados, t: Pick<Tarefa, 'id' | 'data' | 'evento'>): string | null {
  if (!t.data || ligado(t.evento)) return null;
  const n = tarefas(d).filter((x) => x.id !== t.id && x.data === t.data && !ligado(x.evento) && !x.feito).length;
  return n >= MAX_TAREFAS_DIA ? `Este dia já tem ${n} tarefas abertas. O limite sugerido é ${MAX_TAREFAS_DIA}.` : null;
}

/* Metas */
export function salvarMeta(m: Meta): string | null {
  const b = bloqueioAncora(ler(), m);
  if (!b) salvarItem('goals', m);
  return b;
}
export const mudarMeta = (id: string, p: Partial<Meta>) => alterar<Meta>('goals', id, (m) => ({ ...m, ...p }));
export function mudarSituacao(m: Meta, status: Situacao): string | null {
  const b = bloqueioAncora(ler(), { ...m, status });
  if (!b) mudarMeta(m.id, { status });
  return b;
}
export const somarNaMeta = (id: string, n: number) =>
  alterar<Meta>('goals', id, (m) => ({ ...m, atual: Math.max(0, numero(m.atual) + n) }));
export const alternarEtapa = (id: string, q: number) =>
  alterar<Meta>('goals', id, (m) => ({ ...m, trims: m.trims.map((t) => (t.q === q ? { ...t, feito: !t.feito } : t)) }));
export const excluirMeta = (id: string) => excluir<Meta>('goals', id, 'Meta excluída.');
export const salvarVisao = (pilar: string, texto: string) =>
  mudar<Cfg>('cfg', {}, (c) => ({ ...c, visao: { ...cfg({ cfg: { v: c, t: 0 } }).visao, [pilar]: texto } }));

/* Hábitos */
export function salvarHabito(h: Habito): string | null {
  const d = ler();
  const b = bloqueioHabito(d, h);
  if (b) return b;
  const antes = habitos(d).find((x) => x.id === h.id);
  const de = segundaDe(hojeLocal());
  const versao: VersaoHabito = { de, alvo: h.alvo, min: h.min, off: h.off };
  let hist = antes?.hist;
  if (!antes) hist = [versao];
  else if (antes.alvo !== h.alvo || antes.min !== h.min || ligado(antes.off) !== ligado(h.off)) {
    const base = antes.hist?.length ? antes.hist : [{ de: '', alvo: antes.alvo, min: antes.min, off: antes.off }];
    hist = [...base.filter((v) => v.de !== de), versao];
  }
  salvarItem('habits', hist ? { ...h, hist } : h);
  return null;
}
export const excluirHabito = (id: string) => excluir<Habito>('habits', id, 'Hábito excluído.');
export const alternarDia = (id: string, dia: string) =>
  mudar<Record<string, number[]>>(`hab-${mesDe(dia)}`, {}, (v) => {
    const n = Number(dia.slice(8));
    const dias = Object.hasOwn(v, id) ? v[id] : [];
    return { ...v, [id]: dias.includes(n) ? dias.filter((x) => x !== n) : [...dias, n].sort((a, b) => a - b) };
  });

/* Tarefas e rotina */
export const salvarTarefa = (t: Tarefa) => salvarItem('tasks', t);
export const alternarTarefa = (id: string) =>
  alterar<Tarefa>('tasks', id, ({ em: _em, ...t }) => (t.feito ? { ...t, feito: false } : { ...t, feito: true, em: Date.now() }));
export const excluirTarefa = (id: string) => excluir<Tarefa>('tasks', id, 'Item excluído.');
export function moverTarefa(t: Tarefa, data: string, texto: string) {
  alterar<Tarefa>('tasks', t.id, (x) => ({ ...x, data }));
  avisar(texto, () => alterar<Tarefa>('tasks', t.id, (x) => ({ ...x, data: t.data })));
}
export const salvarRotina = (r: ItemRotina) => salvarItem('routine', r);
export const excluirRotina = (id: string) => excluir<ItemRotina>('routine', id, 'Horário excluído.');

/* Semana */
export const mudarSemana = (segunda: string, p: Semana) => mudar<Semana>(`week-${segunda}`, {}, (s) => ({ ...s, ...p }));
