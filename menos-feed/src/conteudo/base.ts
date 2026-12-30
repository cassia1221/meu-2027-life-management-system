/** Estrutura do conteúdo editorial. Todo verbete tem fonte, e cada parte declara a sua natureza. */
export type Area = 'psicologia' | 'filosofia' | 'arte' | 'artistas' | 'moda' | 'cinema' | 'curiosidades';
export type Natureza = 'fato' | 'interpretacao' | 'critica' | 'curiosidade' | '';
export type Fonte = readonly [nome: string, url: string];
export type Parte = { r: string; n: Natureza; t: string | string[] };
export type Verbete = {
  id: string; area: Area; trilha: string; titulo: string; sub: string; periodo?: string;
  partes: Parte[]; perguntas: string[]; fontes: Fonte[]; ligacoes: string[];
  /** Só em psicologia: situação do tema diante da pesquisa atual. */
  evidencia?: { grau: 'historica' | 'debatida' | 'sustentada'; nota: string };
};

export const NATUREZA: Record<Exclude<Natureza, ''>, string> = {
  fato: 'Fato histórico', interpretacao: 'Interpretação', critica: 'Crítica', curiosidade: 'Curiosidade',
};
export const EVIDENCIA = {
  historica: 'Teoria histórica', debatida: 'Hipótese em debate', sustentada: 'Apoiada por evidências atuais',
} as const;

const p = (r: string, n: Natureza, t: string | string[]): Parte => ({ r, n, t });

/* Fontes: um atalho por instituição, para que nome e endereço sejam sempre coerentes. */
export const sep = (slug: string, nome: string): Fonte => [`Stanford Encyclopedia of Philosophy, ${nome}`, `https://plato.stanford.edu/entries/${slug}/`];
export const iep = (slug: string, nome: string): Fonte => [`Internet Encyclopedia of Philosophy, ${nome}`, `https://iep.utm.edu/${slug}/`];
export const brit = (caminho: string, nome: string): Fonte => [`Encyclopaedia Britannica, ${nome}`, `https://www.britannica.com/${caminho}`];
export const tate = (slug: string, nome: string): Fonte => [`Tate, ${nome}`, `https://www.tate.org.uk/art/art-terms/${slug[0]}/${slug}`];
export const itau = (nome: string): Fonte => [`Enciclopédia Itaú Cultural, ${nome}`, 'https://enciclopedia.itaucultural.org.br/'];

type Comum = { id: string; titulo: string; sub: string; perguntas: string[]; fontes: Fonte[]; ligacoes: string[] };

export function psi(x: Comum & { trilha: string; evidencia: NonNullable<Verbete['evidencia']>; intro: string; conceitos: string[]; exemplo: string; curiosidade: string }): Verbete {
  const { intro, conceitos, exemplo, curiosidade, ...resto } = x;
  return { ...resto, area: 'psicologia', partes: [p('Introdução', '', intro), p('Conceitos centrais', 'interpretacao', conceitos), p('No cotidiano', '', exemplo), p('Curiosidade', 'curiosidade', curiosidade)] };
}
export function filo(x: Comum & { trilha: string; periodo: string; intro: string; ideias: string[]; contexto: string; obras: string[]; influencia: string; criticas: string; hoje: string; curiosidade: string }): Verbete {
  const { intro, ideias, contexto, obras, influencia, criticas, hoje, curiosidade, ...resto } = x;
  return { ...resto, area: 'filosofia', partes: [p('Quem foi', '', intro), p('Principais ideias', 'interpretacao', ideias), p('Contexto histórico', 'fato', contexto), p('Obras importantes', 'fato', obras), p('Influência cultural', 'interpretacao', influencia), p('Críticas', 'critica', criticas), p('Para pensar hoje', 'interpretacao', hoje), p('Curiosidade', 'curiosidade', curiosidade)] };
}
export function mov(x: Comum & { periodo: string; intro: string; contexto: string; marcas: string[]; artistas: string; obras: string[]; influencias: string; comparacao: string; curiosidade: string }): Verbete {
  const { intro, contexto, marcas, artistas, obras, influencias, comparacao, curiosidade, ...resto } = x;
  return { ...resto, area: 'arte', trilha: 'Linha do tempo', partes: [p('O essencial', '', intro), p('Contexto político e social', 'fato', contexto), p('Características', 'interpretacao', marcas), p('Artistas importantes', 'fato', artistas), p('Obras representativas', 'fato', obras), p('Influências', 'interpretacao', influencias), p('Em comparação', 'interpretacao', comparacao), p('Curiosidade', 'curiosidade', curiosidade)] };
}
export function artista(x: Comum & { trilha: string; periodo: string; bio: string; formacao: string; contexto: string; obras: string[]; marcas: string[]; influencias: string; curiosidade: string; legado: string }): Verbete {
  const { bio, formacao, contexto, obras, marcas, influencias, curiosidade, legado, ...resto } = x;
  return { ...resto, area: 'artistas', partes: [p('Biografia', 'fato', bio), p('Infância e formação', 'fato', formacao), p('Contexto histórico', 'fato', contexto), p('Principais obras', 'fato', obras), p('Características artísticas', 'interpretacao', marcas), p('Influências', 'interpretacao', influencias), p('Curiosidade', 'curiosidade', curiosidade), p('Legado', 'interpretacao', legado)] };
}
export function moda(x: Comum & { trilha: string; periodo?: string; intro: string; contexto: string; marcas: string[]; nomes: string; leitura: string; curiosidade: string }): Verbete {
  const { intro, contexto, marcas, nomes, leitura, curiosidade, ...resto } = x;
  return { ...resto, area: 'moda', partes: [p('O essencial', '', intro), p('Contexto histórico', 'fato', contexto), p('O que observar', 'interpretacao', marcas), p('Nomes e obras', 'fato', nomes), p('Leitura cultural', 'interpretacao', leitura), p('Curiosidade', 'curiosidade', curiosidade)] };
}
export function curio(x: Comum & { trilha: string; partes: Parte[] }): Verbete {
  return { ...x, area: 'curiosidades' };
}
