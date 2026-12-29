export type Tema = 'auto' | 'claro' | 'escuro';
const K = 'meu-2027-tema';
export const lerTema = (): Tema => { try { const t = localStorage.getItem(K); return t === 'claro' || t === 'escuro' ? t : 'auto'; } catch { return 'auto'; } };
export function aplicarTema(t: Tema) {
  if (t === 'auto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  try { localStorage.setItem(K, t); } catch { /* preferência só visual */ }
}
