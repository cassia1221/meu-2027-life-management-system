import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import type { Estado, Mapa, Registro, Tipo } from './tipos';

class Banco extends Dexie {
  registros!: Table<Registro, string>;
  constructor() { super('glow-up'); this.version(1).stores({ registros: 'k' }); }
}
const banco = new Banco();
const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('glow-up');
let estado: Estado = {};
const ouvintes = new Set<() => void>();
const publicar = (novo: Estado) => { estado = novo; ouvintes.forEach((f) => f()); };
const recarregar = async () => publicar(Object.fromEntries((await banco.registros.toArray()).map((r) => [r.k, r])));

export async function iniciar() {
  await recarregar();
  if (canal) canal.onmessage = () => void recarregar();
}
export const ler = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ler);

let fila: Promise<unknown> = Promise.resolve();
/** As gravações entram em fila, para que a última alteração seja sempre a que fica. */
function gravar(acao: () => Promise<unknown>): Promise<boolean> {
  const r = fila.then(acao).then(
    () => { canal?.postMessage(1); return true; },
    // O que a tela mostra volta a ser o que está de fato guardado.
    async () => { avisar('Não foi possível salvar no aparelho. Verifique o espaço livre.'); await recarregar().catch(() => undefined); return false; },
  );
  fila = r;
  return r;
}
let pediu = false;
export function salvarVarios(rs: Registro[]) {
  publicar({ ...estado, ...Object.fromEntries(rs.map((r) => [r.k, r])) });
  if (!pediu) { pediu = true; void navigator.storage?.persist?.().catch(() => false); }
  return gravar(() => banco.registros.bulkPut(rs));
}
export const salvar = <T extends Tipo>(tipo: T, v: Mapa[T]) => salvarVarios([{ k: `${tipo}:${v.id}`, v }]);

/** Exclui e devolve a função que desfaz. */
export function excluir(tipo: Tipo, id: string): () => void {
  const k = `${tipo}:${id}`, antes = estado[k];
  if (!antes) return () => {};
  const { [k]: _, ...resto } = estado;
  publicar(resto);
  void gravar(() => banco.registros.delete(k));
  return () => void salvarVarios([antes]);
}
export function substituirTudo(rs: Registro[]) {
  publicar(Object.fromEntries(rs.map((r) => [r.k, r])));
  return gravar(() => banco.transaction('rw', banco.registros, async () => { await banco.registros.clear(); await banco.registros.bulkPut(rs); }));
}
