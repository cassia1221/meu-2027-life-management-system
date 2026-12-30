import type { Dia } from '../../../src/nucleo/datas';
import type { Area } from '../conteudo/base';

export type AreaAgenda = Area | 'revisao' | 'offline' | 'livre';
export type Intensidade = 'leve' | 'moderada' | 'intensa';
export type Perfil = {
  nome: string; interesses: Area[]; objetivos: string[]; intensidade: Intensidade; hora: string;
  lembretes: boolean; inicio: Dia;
};
export type Repeticao = 'nenhuma' | 'diaria' | 'semanal' | 'mensal';
/** Uma tarefa repetida é um registro só. `feitas` e `puladas` guardam os dias de cada ocorrência. */
export type Tarefa = {
  id: string; titulo: string; data: Dia; hora: string; min: number; area: AreaAgenda; nota: string;
  rep: Repeticao; ate?: Dia; feitas: Dia[]; puladas: Dia[]; item?: string; plano?: boolean;
};
export type Atividade = 'redes' | 'leitura' | 'pesquisa' | 'estudo' | 'presencial' | 'familia' | 'descanso';
export type Sessao = { id: string; dia: Dia; min: number; atividade: Atividade; nota: string; item?: string };
export type Estudo = { id: string; dia: Dia };
export type Categoria = 'Frase' | 'Ideia' | 'Reflexão' | 'Obra de arte' | 'Fotografia' | 'Livro' | 'Filme' | 'Artista' | 'Filósofo' | 'Arquitetura' | 'Cores' | 'Descoberta' | 'Experiência' | 'Questionamento';
export type Nota = {
  id: string; titulo: string; texto: string; categoria: Categoria; tags: string[]; dia: Dia; fonte: string;
  favorito: boolean; colecoes: string[]; imagem?: string; item?: string; museu?: boolean;
};
export type Colecao = { id: string; nome: string };
export type MesPessoal = { id: string; troca: Partial<Record<'artista' | 'movimento' | 'filosofo' | 'filme' | 'desfile' | 'experiencia' | 'tema', string>>; extras: string[]; feitos: string[]; reflexao: string; revisao: string };
export type Desafio = { id: string; i: number; feito: boolean };

export type Mapa = {
  perfil: Perfil; tarefa: Tarefa; sessao: Sessao; estudo: Estudo; nota: Nota; colecao: Colecao;
  mes: MesPessoal; desafio: Desafio; imagem: { id: string; url: string };
};
export type Tipo = keyof Mapa;
/** `x` marca exclusão: é preciso conservar a marca para que a sincronização não ressuscite o registro. */
export type Registro = { k: string; v: unknown; t: number; x?: 1 };
export type Estado = Record<string, Registro>;

export const ATIVIDADES: Record<Atividade, string> = {
  redes: 'Redes sociais', leitura: 'Leitura', pesquisa: 'Pesquisas', estudo: 'Estudos culturais',
  presencial: 'Experiências presenciais', familia: 'Família', descanso: 'Descanso',
};
export const CATEGORIAS: Categoria[] = ['Frase', 'Ideia', 'Reflexão', 'Obra de arte', 'Fotografia', 'Livro', 'Filme', 'Artista', 'Filósofo', 'Arquitetura', 'Cores', 'Descoberta', 'Experiência', 'Questionamento'];
export const MINUTOS: Record<Intensidade, number> = { leve: 10, moderada: 20, intensa: 30 };

const VAZIO: never[] = [];
/** Lista os registros vivos de um tipo. O resultado é guardado por estado, que é imutável. */
const cache = new WeakMap<Estado, Map<string, unknown[]>>();
export function todos<T extends Tipo>(e: Estado, tipo: T): Mapa[T][] {
  let m = cache.get(e);
  if (!m) {
    m = new Map();
    for (const r of Object.values(e)) {
      if (r.x) continue;
      const t = r.k.slice(0, r.k.indexOf(':'));
      if (!m.has(t)) m.set(t, []);
      m.get(t)!.push(r.v);
    }
    cache.set(e, m);
  }
  return (m.get(tipo) as Mapa[T][]) ?? VAZIO;
}
export function um<T extends Tipo>(e: Estado, tipo: T, id: string): Mapa[T] | undefined {
  const k = `${tipo}:${id}`;
  const r = Object.hasOwn(e, k) ? e[k] : undefined;
  return r && !r.x ? (r.v as Mapa[T]) : undefined;
}
export const perfil = (e: Estado) => um(e, 'perfil', 'eu');
export const novoId = () => crypto.randomUUID();
