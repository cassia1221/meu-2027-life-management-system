import { avisar } from './avisos';
import { conflitoHabito, conflitoMeta } from './calculos';
import { hojeLocal, mesDe, segundaDe, type Dia } from './datas';
import { ler, mudar } from './loja';
import { habitos, ligado, metas, numero, type Carreira, type Cfg, type Compra, type Consulta, type Sessao, type Habito, type ItemRotina, type Meta, type Semana, type Tarefa, type VersaoHabito } from './tipos';

export const novoId = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
type ComId = { id: string };
const juntar = <T extends ComId>(l: T[], x: T) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...y, ...x } : y)) : [...l, x]);
const recolocar = <T extends ComId>(l: T[], x: T, i: number) => (l.some((y) => y.id === x.id) ? l : [...l.slice(0, i), x, ...l.slice(i)]);
const salvar = <T extends ComId>(k: string, x: T) => mudar<T[]>(k, [], (l) => juntar(l, x));
const alterar = <T extends ComId>(k: string, id: string, p: Partial<T>) => mudar<T[]>(k, [], (l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));
function excluir<T extends ComId>(k: string, id: string, texto: string, aoVoltar: (x: T) => T = (x) => x) {
  const l = (ler()[k]?.v as T[]) ?? [], i = l.findIndex((x) => x.id === id);
  if (i < 0) return;
  mudar<T[]>(k, [], (a) => a.filter((x) => x.id !== id));
  avisar(texto, () => mudar<T[]>(k, [], (a) => recolocar(a, aoVoltar(l[i]), i)));
}

/* Metas. A tela consulta conflitoMeta antes; aqui a regra é garantida de novo. */
export function salvarMeta(m: Meta): boolean {
  if (conflitoMeta(ler(), m)) return false;
  salvar('goals', m);
  return true;
}
export const mudarMeta = (id: string, p: Partial<Meta>) => alterar<Meta>('goals', id, p);
export const pausarMeta = (id: string) => mudarMeta(id, { status: 'pausada' });
export const somarNaMeta = (m: Meta, n: number) => mudarMeta(m.id, { atual: Math.max(0, numero(m.atual) + n) });
export const alternarEtapa = (m: Meta, q: number) => mudarMeta(m.id, { trims: m.trims.map((t) => (t.q === q ? { ...t, feito: !t.feito } : t)) });
export const excluirMeta = (id: string) => excluir<Meta>('goals', id, 'Meta excluída.', (m) => (conflitoMeta(ler(), m) ? { ...m, status: 'pausada' } : m));
export const salvarVisao = (pilar: string, texto: string) => mudar<Cfg>('cfg', {}, (c) => ({ ...c, visao: { ...c.visao, [pilar]: texto } }));
/** A ação concluída vira tarefa feita, e a meta fica à espera da próxima. */
export function concluirProxima(m: Meta) {
  const antes = m.proxima, id = novoId('t');
  salvar<Tarefa>('tasks', { id, texto: antes.trim(), data: hojeLocal(), pilar: m.pilar, feito: true, evento: '', em: Date.now() });
  mudarMeta(m.id, { proxima: '' });
  avisar('Ação concluída.', () => {
    mudar<Tarefa[]>('tasks', [], (l) => l.filter((t) => t.id !== id));
    mudarMeta(m.id, { proxima: antes });
  });
}

/* Hábitos */
export function salvarHabito(h: Habito): boolean {
  if (conflitoHabito(ler(), h)) return false;
  const antes = habitos(ler()).find((x) => x.id === h.id);
  const agora: VersaoHabito = { de: segundaDe(hojeLocal()), alvo: h.alvo, min: h.min, off: h.off };
  const mudou = !antes || antes.alvo !== h.alvo || antes.min !== h.min || ligado(antes.off) !== ligado(h.off);
  if (!mudou) { salvar('habits', h); return true; }
  const base = antes?.hist ?? (antes ? [{ de: '', alvo: antes.alvo, min: antes.min, off: antes.off }] : []);
  salvar('habits', { ...h, hist: [...base.filter((v) => v.de !== agora.de), agora] });
  return true;
}
export const excluirHabito = (id: string) => excluir<Habito>('habits', id, 'Hábito excluído.', (h) => (conflitoHabito(ler(), h) ? { ...h, off: '1' } : h));
export const alternarDia = (id: string, dia: Dia) => mudar<Record<string, number[]>>(`hab-${mesDe(dia)}`, {}, (v) => {
  const n = Number(dia.slice(8)), l = Object.hasOwn(v, id) ? v[id] : [];
  return { ...v, [id]: l.includes(n) ? l.filter((x) => x !== n) : [...l, n].sort((a, b) => a - b) };
});

/* Tarefas, rotina e semana */
export const salvarTarefa = (t: Tarefa) => salvar('tasks', t);
export const alternarTarefa = (t: Tarefa) => mudar<Tarefa[]>('tasks', [], (l) => l.map((x) => {
  if (x.id !== t.id) return x;
  const { em: _em, ...resto } = x;
  return x.feito ? { ...resto, feito: false } : { ...resto, feito: true, em: Date.now() };
}));
export function moverTarefa(t: Tarefa, data: Dia) {
  alterar<Tarefa>('tasks', t.id, { data });
  avisar('Data alterada.', () => alterar<Tarefa>('tasks', t.id, { data: t.data }));
}
export const excluirTarefa = (id: string) => excluir<Tarefa>('tasks', id, 'Item excluído.');
export const salvarRotina = (r: ItemRotina) => salvar('routine', r);
export const excluirRotina = (id: string) => excluir<ItemRotina>('routine', id, 'Horário excluído.');
export const mudarSemana = (segunda: Dia, p: Semana) => mudar<Semana>(`week-${segunda}`, {}, (s) => ({ ...s, ...p }));

/* Finanças: campo apagado sai do registro, e o que não reconhecemos permanece. */
export const mudarMes = (mes: string, campo: string, v: number | string | null) =>
  mudar<Record<string, unknown>>(`fin-${mes}`, {}, ({ [campo]: _antes, ...resto }) => (v === null || v === '' ? resto : { ...resto, [campo]: v }));

/* Compras e sessões: a posição na lista é a referência. */
const naPosicao = <T>(k: string, i: number | null, x: T) => mudar<T[]>(k, [], (l) => (i === null ? [...l, x] : l.map((y, j) => (j === i ? { ...y, ...x } : y))));
function tirarPosicao<T>(k: string, i: number, texto: string) {
  const x = ((ler()[k]?.v as T[]) ?? [])[i];
  if (x === undefined) return;
  mudar<T[]>(k, [], (l) => l.filter((_, j) => j !== i));
  avisar(texto, () => mudar<T[]>(k, [], (l) => [...l.slice(0, i), x, ...l.slice(i)]));
}
export const salvarCompra = (i: number | null, c: Compra) => naPosicao('wish', i, c);
export const excluirCompra = (i: number) => tirarPosicao<Compra>('wish', i, 'Compra excluída.');
export const reabrirCompra = (i: number) => mudar<Compra[]>('wish', [], (l) => l.map((c, j) => { if (j !== i) return c; const { res: _r, ...resto } = c; return resto; }));
export function decidirCompra(i: number, res: 'Desisti' | 'Comprei') {
  mudar<Compra[]>('wish', [], (l) => l.map((c, j) => (j === i ? { ...c, res } : c)));
  avisar(res === 'Desisti' ? 'Desistência registrada.' : 'Compra registrada.', () => reabrirCompra(i));
}
export const salvarSessao = (i: number | null, s: Sessao) => naPosicao('study', i, s);
export const excluirSessao = (i: number) => tirarPosicao<Sessao>('study', i, 'Sessão excluída.');
export const mudarConcurso = (campo: string, v: string) => mudar<Record<string, unknown>>('exam', {}, (x) => ({ ...x, [campo]: v }));

/* Saúde */
export const mudarSaude = (dia: Dia, campo: string, v: string | number | null) =>
  mudar<Record<string, Record<string, unknown>>>(`sau-${mesDe(dia)}`, {}, (m) => {
    const { [dia.slice(8)]: atual, ...outros } = m, { [campo]: _antes, ...resto } = atual ?? {};
    const novo = v === null ? resto : { ...resto, [campo]: v };
    return Object.keys(novo).length ? { ...outros, [dia.slice(8)]: novo } : outros;
  });
export const salvarConsulta = (c: Consulta) => salvar('consult', c);
export const excluirConsulta = (id: string) => excluir<Consulta>('consult', id, 'Item excluído.');

/* Decisão de carreira */
export const mudarCarreira = (p: Partial<Carreira>) => mudar<Carreira>('carreira', {}, (c) => ({ ...c, ...p }));
type ListaCarreira = 'contatos' | 'propostas' | 'contratos';
export const salvarNaCarreira = <T extends ComId>(k: ListaCarreira, x: T) =>
  mudar<Carreira>('carreira', {}, (c) => ({ ...c, [k]: juntar((c[k] ?? []) as unknown as T[], x) }));
export function excluirDaCarreira(k: ListaCarreira, id: string) {
  const l = ((ler().carreira?.v as Carreira)?.[k] ?? []) as ComId[], i = l.findIndex((x) => x.id === id);
  if (i < 0) return;
  mudar<Carreira>('carreira', {}, (c) => ({ ...c, [k]: ((c[k] ?? []) as ComId[]).filter((x) => x.id !== id) }));
  avisar('Registro excluído.', () => mudar<Carreira>('carreira', {}, (c) => ({ ...c, [k]: recolocar((c[k] ?? []) as ComId[], l[i], i) })));
}
export const alternarPreparo = (id: string) => mudar<Carreira>('carreira', {}, (c) => {
  const l = c.preparo ?? [];
  return { ...c, preparo: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] };
});
export const metaAtual = (id: string) => metas(ler()).find((m) => m.id === id);
