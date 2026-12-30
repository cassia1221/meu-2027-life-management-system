import { useSyncExternalStore } from 'react';

/** Sessão em andamento. Guarda instantes, e não contagem: fechar o aplicativo não perde o tempo. */
export type Foco = { modo: 'estudo' | 'offline'; min: number; inicio: number; pausado: number | null; acumulado: number; item?: string; titulo: string; tarefa?: string; dia?: string; i?: number };
const K = 'menos-feed-foco';
let foco: Foco | null = null;
try { foco = JSON.parse(localStorage.getItem(K) ?? 'null'); } catch { /* começa sem sessão */ }
const ouvintes = new Set<() => void>();
export function definirFoco(f: Foco | null) {
  foco = f;
  try { if (f) localStorage.setItem(K, JSON.stringify(f)); else localStorage.removeItem(K); } catch { /* segue em memória */ }
  ouvintes.forEach((x) => x());
}
export const lerFoco = () => foco;
export const useFoco = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, lerFoco);
export const comecar = (f: Omit<Foco, 'inicio' | 'pausado' | 'acumulado'>) => definirFoco({ ...f, inicio: Date.now(), pausado: null, acumulado: 0 });
/** Milissegundos transcorridos, descontadas as pausas. */
export const transcorrido = (f: Foco, agora = Date.now()) => Math.max(0, f.acumulado + (f.pausado ? 0 : agora - f.inicio));
export const pausar = (f: Foco, agora = Date.now()): Foco => f.pausado ? { ...f, inicio: agora, pausado: null } : { ...f, acumulado: transcorrido(f, agora), pausado: agora };
/** Tempo a registrar: esquecer o relógio ligado não infla o registro. */
export const minutosDe = (f: Foco, agora = Date.now()) => Math.min(Math.max(1, Math.round(transcorrido(f, agora) / 60000)), Math.max(f.min * 2, 30));
