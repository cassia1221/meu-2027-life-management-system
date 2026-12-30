import type { Area, Fonte, Verbete } from './base';
import { ARTE } from './arte';
import { ARTISTAS } from './artistas';
import { DESFILES, FILMES } from './cinema';
import { CURIOSIDADES } from './curiosidades';
import { FILOSOFIA } from './filosofia';
import { MODA } from './moda';
import { PSICOLOGIA } from './psicologia';

export type { Area, Fonte, Verbete };
export const VERBETES: Verbete[] = [...PSICOLOGIA, ...FILOSOFIA, ...ARTE, ...ARTISTAS, ...MODA, ...CURIOSIDADES];

export const AREAS: Record<Area, { nome: string; curto: string; frase: string }> = {
  psicologia: { nome: 'Psicologia e comportamento', curto: 'Psicologia', frase: 'O que nos move, com o cuidado de separar teoria, hipótese e evidência.' },
  filosofia: { nome: 'Filosofia', curto: 'Filosofia', frase: 'Vinte e cinco séculos de boas perguntas, com as críticas incluídas.' },
  arte: { nome: 'História da arte', curto: 'História da arte', frase: 'Uma linha do tempo das cavernas ao presente.' },
  artistas: { nome: 'Artistas', curto: 'Artistas', frase: 'Vidas, obras e o que ficou delas.' },
  moda: { nome: 'Moda, design e estética', curto: 'Moda e design', frase: 'Roupas, cadeiras, cores e edifícios como ideias.' },
  cinema: { nome: 'Cinema e direção de arte', curto: 'Cinema', frase: 'Filmes para ver com os olhos de quem os desenhou.' },
  curiosidades: { nome: 'Cultura geral e curiosidades', curto: 'Curiosidades', frase: 'Catorze portas para assuntos que você ainda não procurou.' },
};

/** Tudo o que pode ser estudado, sob um formato mínimo comum. Filmes e desfiles levam prefixo. */
export type Item = { id: string; titulo: string; sub: string; area: Area; rota: string; min: number; ligacoes: string[] };
const palavras = (v: Verbete) => [v.sub, ...v.partes.flatMap((p) => p.t), ...v.perguntas].join(' ').split(/\s+/).length;
/** Leitura atenta, a 180 palavras por minuto, e um minuto para cada pergunta. */
export const minutos = (v: Verbete) => Math.max(3, Math.round(palavras(v) / 180) + v.perguntas.length);

export const ITENS: Item[] = [
  ...VERBETES.map((v) => ({ id: v.id, titulo: v.titulo, sub: v.sub, area: v.area, rota: `/verbete/${v.id}`, min: minutos(v), ligacoes: v.ligacoes })),
  ...FILMES.map((f) => ({ id: `cinema:${f.id}`, titulo: f.titulo, sub: `${f.direcao}, ${f.ano}`, area: 'cinema' as const, rota: `/filme/${f.id}`, min: f.min, ligacoes: f.ligacoes })),
  ...DESFILES.map((d) => ({ id: `desfile:${d.id}`, titulo: `${d.casa}: ${d.titulo}`, sub: d.data, area: 'moda' as const, rota: `/desfile/${d.id}`, min: 20, ligacoes: d.ligacoes })),
];
const mapaItens = new Map(ITENS.map((i) => [i.id, i]));
const mapaVerbetes = new Map(VERBETES.map((v) => [v.id, v]));
export const item = (id: string) => mapaItens.get(id);
export const verbete = (id: string) => mapaVerbetes.get(id);
export const daArea = (a: Area) => VERBETES.filter((v) => v.area === a);

export const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function buscar(termo: string): Item[] {
  const t = semAcento(termo.trim());
  if (t.length < 2) return [];
  const nota = (i: Item) => {
    if (semAcento(i.titulo).startsWith(t)) return 3;
    if (semAcento(i.titulo).includes(t)) return 2;
    const v = verbete(i.id);
    return semAcento(i.sub + ' ' + (v ? v.partes.flatMap((p) => p.t).join(' ') : '')).includes(t) ? 1 : 0;
  };
  return ITENS.map((i) => [i, nota(i)] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 24).map((x) => x[0]);
}
