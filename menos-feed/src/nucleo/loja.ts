import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import type { Estado, Mapa, Registro, Tipo } from './tipos';

class Banco extends Dexie {
  registros!: Table<Registro, string>;
  constructor() { super('menos-feed'); this.version(1).stores({ registros: 'k' }); }
}
const banco = new Banco();
const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('menos-feed');
let estado: Estado = {};
const ouvintes = new Set<() => void>();
const aoGravar = new Set<() => void>();
const publicar = () => ouvintes.forEach((f) => f());

async function recarregar() {
  estado = Object.fromEntries((await banco.registros.toArray()).map((r) => [r.k, r]));
  publicar();
}
export async function iniciar() {
  await concluirPendentes();
  await recarregar();
  if (canal) canal.onmessage = () => void recarregar();
}
export const ler = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ler);
/** Chamado depois de cada alteração feita pela pessoa; a sincronização se inscreve aqui. */
export const aoMudar = (f: () => void) => { aoGravar.add(f); return () => aoGravar.delete(f); };

/* Diário: a gravação no banco leva alguns milissegundos e se perde se o aplicativo fechar nesse intervalo.
   Cada alteração é anotada antes, de forma síncrona, e a anotação só sai depois de confirmada a gravação. */
const DIARIO = 'menos-feed:pendente:';
let serie = 0;
function anotar(rs: Registro[]): string | null {
  const chave = `${DIARIO}${Date.now()}-${Math.random().toString(36).slice(2)}-${serie++}`;
  try { localStorage.setItem(chave, JSON.stringify(rs)); return chave; } catch { return null; } // sem espaço: segue só o banco
}
const pendentes = () => { try { return Object.keys(localStorage).filter((c) => c.startsWith(DIARIO)); } catch { return []; } };
async function concluirPendentes() {
  const chaves = pendentes();
  if (!chaves.length) return;
  const novos = new Map<string, Registro>();
  for (const c of chaves) {
    try { for (const r of JSON.parse(localStorage.getItem(c) ?? '[]') as Registro[]) if (r.t > (novos.get(r.k)?.t ?? 0)) novos.set(r.k, r); } catch { /* anotação ilegível */ }
  }
  await banco.transaction('rw', banco.registros, async () => {
    const atuais = await banco.registros.bulkGet([...novos.keys()]);
    await banco.registros.bulkPut([...novos.values()].filter((r, i) => r.t > (atuais[i]?.t ?? 0)));
  });
  chaves.forEach((c) => localStorage.removeItem(c));
}

let fila: Promise<unknown> = Promise.resolve();
function gravar(rs: Registro[]) {
  const nota = anotar(rs);
  const r = fila.then(() => banco.registros.bulkPut(rs)).then(
    () => { if (nota) localStorage.removeItem(nota); canal?.postMessage(1); return true; },
    () => { avisar('Não foi possível salvar no aparelho. Verifique o espaço livre.'); return false; },
  );
  fila = r;
  return r;
}
let persistencia = false;
function pedirPersistencia() {
  if (persistencia) return;
  persistencia = true;
  void navigator.storage?.persist?.().catch(() => false);
}
/** Carimbo sempre crescente por registro, mesmo que o relógio do aparelho recue. */
const carimbo = (k: string) => Math.max(Date.now(), (estado[k]?.t ?? 0) + 1);

export function salvarVarios(itens: { tipo: Tipo; id: string; v: unknown }[]) {
  const rs = itens.map(({ tipo, id, v }) => { const k = `${tipo}:${id}`; return { k, v, t: carimbo(k) }; });
  estado = { ...estado, ...Object.fromEntries(rs.map((r) => [r.k, r])) };
  publicar();
  pedirPersistencia();
  const g = gravar(rs);
  aoGravar.forEach((f) => f());
  return g;
}
export const salvar = <T extends Tipo>(tipo: T, id: string, v: Mapa[T]) => salvarVarios([{ tipo, id, v }]);

/** Exclui e devolve a função que desfaz. */
export function excluir(tipo: Tipo, id: string): () => void {
  const k = `${tipo}:${id}`, antes = estado[k];
  if (!antes || antes.x) return () => {};
  const r: Registro = { k, v: null, t: carimbo(k), x: 1 };
  estado = { ...estado, [k]: r };
  publicar();
  void gravar([r]);
  aoGravar.forEach((f) => f());
  return () => void salvarVarios([{ tipo, id, v: antes.v }]);
}
/** Incorpora registros vindos de fora (sincronização), sem disparar nova sincronização. */
export function incorporar(rs: Registro[]) {
  if (!rs.length) return Promise.resolve(true);
  estado = { ...estado, ...Object.fromEntries(rs.map((r) => [r.k, r])) };
  publicar();
  return gravar(rs);
}
/** Restauração de backup: o que não está no arquivo é marcado como excluído. */
export function substituirTudo(novos: { k: string; v: unknown }[]) {
  const presentes = new Set(novos.map((n) => n.k));
  const rs: Registro[] = [
    ...novos.map((n) => ({ k: n.k, v: n.v, t: carimbo(n.k) })),
    ...Object.values(estado).filter((r) => !r.x && !presentes.has(r.k)).map((r) => ({ k: r.k, v: null, t: carimbo(r.k), x: 1 as const })),
  ];
  estado = { ...estado, ...Object.fromEntries(rs.map((r) => [r.k, r])) };
  publicar();
  const g = gravar(rs);
  aoGravar.forEach((f) => f());
  return g;
}
export async function apagarAparelho() {
  await fila;
  await banco.registros.clear();
  pendentes().forEach((c) => localStorage.removeItem(c));
  estado = {};
  publicar();
  canal?.postMessage(1);
}
