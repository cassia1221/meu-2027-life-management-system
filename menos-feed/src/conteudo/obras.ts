import dados from './obras.json';
/** Obras em domínio público, com ficha e página de origem. Gerado por menos-feed/scripts/obras.mjs. */
export type Obra = { id: string; titulo: string; autor: string; ano: string; acervo: string; licenca: string; url: string; w: number; h: number; itens: string[] };
export const OBRAS = dados as Obra[];
export const obrasDe = (item: string) => OBRAS.filter((o) => o.itens.includes(item));
/** Obras por área, para capas e galerias. */
export const obra = (id: string) => OBRAS.find((o) => o.id === id);
