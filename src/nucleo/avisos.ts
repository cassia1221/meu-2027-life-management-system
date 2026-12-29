import { useSyncExternalStore } from 'react';
export type Aviso = { n: number; texto: string; desfazer?: () => void };
let atual: Aviso | null = null;
let n = 0;
let relogio: ReturnType<typeof setTimeout>;
const ouvintes = new Set<() => void>();
const definir = (a: Aviso | null) => { atual = a; ouvintes.forEach((f) => f()); };
export function avisar(texto: string, desfazer?: () => void) {
  clearTimeout(relogio);
  definir({ n: ++n, texto, desfazer });
  relogio = setTimeout(() => definir(null), desfazer ? 8000 : 5000);
}
export const fecharAviso = () => { clearTimeout(relogio); definir(null); };
export const useAviso = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual);
