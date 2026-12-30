import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { avisar } from './avisos';
import type { Dados, Entrada } from './tipos';

/* Mesmo banco da versão anterior: quem já usava o aplicativo encontra os dados no lugar. */
class Banco extends Dexie {
  itens!: Table<{ k: string; e: Entrada }, string>;
  interno!: Table<{ k: string; v: unknown }, string>;
  constructor() { super('meu-2027'); this.version(1).stores({ itens: 'k', interno: 'k' }); }
}
const banco = new Banco();
const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('meu-2027');

function estado<T>(inicial: T) {
  let atual = inicial;
  const ouvintes = new Set<() => void>();
  const ler = () => atual;
  return { ler, definir: (x: T) => { atual = x; ouvintes.forEach((f) => f()); }, usar: () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ler) };
}
const dados = estado<Dados>({});
let extras: Record<string, unknown> = {};
export const ler = dados.ler, useDados = dados.usar, lerExtras = () => extras;

async function carregar() {
  const [itens, ex] = await Promise.all([banco.itens.toArray(), banco.interno.get('extras')]);
  extras = (ex?.v as typeof extras) ?? {};
  dados.definir(Object.fromEntries(itens.map((i) => [i.k, i.e])));
}
export async function iniciar() {
  await carregar();
  if (canal) canal.onmessage = () => void carregar();
}

let fila: Promise<unknown> = Promise.resolve();
function gravar(op: () => Promise<unknown>): Promise<boolean> {
  const r = fila.then(op).then(() => { canal?.postMessage(1); return true; }, () => { avisar('Não foi possível salvar. Verifique o espaço livre no aparelho.'); return false; });
  fila = r;
  return r;
}
/** Altera uma chave e grava na hora, preservando campos desconhecidos ao lado de `v` e `t`. */
export function mudar<T>(k: string, padrao: T, fn: (v: T) => T) {
  const antes = Object.hasOwn(ler(), k) ? ler()[k] : undefined;
  const e: Entrada = { ...antes, v: fn((antes?.v as T) ?? padrao), t: Date.now() };
  dados.definir({ ...ler(), [k]: e });
  void gravar(() => banco.itens.put({ k, e }));
  void pedirPersistencia();
}
export async function substituirTudo(novos: Dados, ex: Record<string, unknown>): Promise<boolean> {
  const ok = await gravar(() => banco.transaction('rw', banco.itens, banco.interno, async () => {
    await Promise.all([banco.itens.clear(), banco.interno.clear()]);
    await banco.itens.bulkPut(Object.entries(novos).map(([k, e]) => ({ k, e })));
    await banco.interno.put({ k: 'extras', v: ex });
  }));
  if (ok) { extras = ex; dados.definir(novos); void pedirPersistencia(); }
  return ok;
}

export type Persistencia = 'sim' | 'nao' | '';
const persistencia = estado<Persistencia>('');
export const usePersistencia = persistencia.usar;
let pedida = false;
export async function pedirPersistencia(denovo = false) {
  if (pedida && !denovo) return;
  pedida = true;
  try {
    const s = navigator.storage;
    persistencia.definir((await s.persisted()) || (await s.persist()) ? 'sim' : 'nao');
  } catch { persistencia.definir('nao'); }
}
