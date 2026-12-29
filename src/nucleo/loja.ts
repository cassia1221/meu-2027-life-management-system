import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import type { Dados, Entrada } from './tipos';
import type { Extras } from './backup';
import { avisar } from './avisos';

class Banco extends Dexie {
  itens!: Table<{ k: string; e: Entrada }, string>;
  interno!: Table<{ k: string; v: unknown }, string>;
  constructor() {
    super('meu-2027');
    this.version(1).stores({ itens: 'k', interno: 'k' });
  }
}
const banco = new Banco();
const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('meu-2027');

let dados: Dados = {};
let extras: Extras = {};
const ouvintes = new Set<() => void>();
const publicar = () => ouvintes.forEach((f) => f());

async function recarregar() {
  const [itens, ex] = await Promise.all([banco.itens.toArray(), banco.interno.get('extras')]);
  dados = Object.fromEntries(itens.map((i) => [i.k, i.e]));
  extras = (ex?.v as Extras) ?? {};
  publicar();
}
export async function iniciar() {
  await recarregar();
  if (canal) canal.onmessage = () => void recarregar();
}

let fila: Promise<unknown> = Promise.resolve();
function gravar(op: () => Promise<unknown>): Promise<boolean> {
  const r = fila.then(op).then(
    () => { canal?.postMessage(1); return true; },
    () => { avisar('Não foi possível salvar no aparelho. Verifique o espaço livre.'); return false; },
  );
  fila = r;
  return r;
}

export const ler = () => dados;
export const lerExtras = () => extras;
export const useDados = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ler);

/** Atualiza uma chave preservando campos desconhecidos ao lado de `v` e `t`. */
export function mudar<T>(k: string, padrao: T, fn: (v: T) => T) {
  const antes = dados[k];
  const e: Entrada = { ...antes, v: fn((antes?.v as T) ?? padrao), t: Date.now() };
  dados = { ...dados, [k]: e };
  publicar();
  void gravar(() => banco.itens.put({ k, e }));
  void pedirPersistencia();
}
export async function substituirTudo(novos: Dados, ex: Extras): Promise<boolean> {
  const ok = await gravar(() => banco.transaction('rw', banco.itens, banco.interno, async () => {
    await banco.itens.clear();
    await banco.interno.clear();
    await banco.itens.bulkPut(Object.entries(novos).map(([k, e]) => ({ k, e })));
    await banco.interno.put({ k: 'extras', v: ex });
  }));
  if (ok) { dados = novos; extras = ex; publicar(); void pedirPersistencia(); }
  return ok;
}

/* Armazenamento persistente */
export type Persistencia = 'sim' | 'nao' | 'desconhecida';
let persistencia: Persistencia = 'desconhecida';
let pedido = false;
const ouvintesP = new Set<() => void>();
const definirP = (p: Persistencia) => { persistencia = p; ouvintesP.forEach((f) => f()); };
export const usePersistencia = () => useSyncExternalStore((f) => { ouvintesP.add(f); return () => ouvintesP.delete(f); }, () => persistencia);
export async function pedirPersistencia(forcar = false) {
  if (pedido && !forcar) return;
  pedido = true;
  try {
    const s = navigator.storage;
    if (!s?.persist) return definirP('nao');
    definirP((await s.persisted()) || (await s.persist()) ? 'sim' : 'nao');
  } catch { definirP('nao'); }
}
