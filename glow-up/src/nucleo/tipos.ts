import type { Dia } from '../../../src/nucleo/datas';

export type Origem = 'observado' | 'declarado' | 'hipotese' | 'orientacao';
export const ORIGENS: Record<Origem, string> = { observado: 'Observado nas fotos', declarado: 'Declarado por você', hipotese: 'Hipótese a validar', orientacao: 'Direcionamento' };
export const MOMENTOS = ['Manhã', 'Noite', 'Semana'] as const;
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const OCASIOES = ['Gabinete', 'Audiência ou reunião', 'Casual sofisticado', 'Jantar', 'Evento', 'Viagem', 'Fim de semana'] as const;
export const PECAS = ['Blusa', 'Camisa', 'Calça', 'Saia', 'Vestido', 'Blazer', 'Casaco', 'Sapato', 'Bolsa', 'Acessório'] as const;
export const DIMENSOES = ['Imagem', 'Cabelo', 'Maquiagem', 'Pele', 'Guarda-roupa', 'Corpo', 'Comunicação', 'Hábitos', 'Finanças', 'Repertório'] as const;
export const TEMAS_FOTO = ['Rosto', 'Cabelo', 'Maquiagem', 'Look', 'Corpo'] as const;

export type Mapa = {
  /** `cuidado`: gestação, tentativa ou amamentação. Vazio enquanto não for respondido. */
  perfil: { id: string; nome: string; cuidado: string };
  secao: { id: string; area: string; titulo: string; ordem: number; itens: { t: Origem; x: string }[] };
  foto: { id: string; url: string; tema: string; dia: Dia; nota: string };
  peca: { id: string; nome: string; categoria: string; cor: string; tecido: string; marca: string; tamanho: string; preco: number; ocasioes: string[]; foto: string; obs: string };
  look: { id: string; nome: string; pecas: string[]; ocasiao: string; obs: string; dias: Dia[] };
  produto: { id: string; linha: string; nome: string; marca: string; funcao: string; ativos: string[]; composicao: string; periodo: string; frequencia: string; preco: number; aberto: string; meses: number; avaliacao: string; obs: string };
  coloracao: { id: string; dia: Dia; marca: string; numeracao: string; oxidante: string; profissional: string; semanas: number; resultado: string; foto: string };
  tecido: { id: string; r: string };
  cor: { id: string; v: string };
  rosto: { id: string; testa: number; macas: number; mandibula: number; comprimento: number };
  treino: { id: string; dia: Dia; tipo: string; min: number; km: number; obs: string };
  medida: { id: string; dia: Dia; cintura: number; quadril: number; braco: number; coxa: number; obs: string };
  item: { id: string; titulo: string; momento: string; minimo: boolean; hora: string; dias: string[]; ordem: number };
  dia: { id: string; feitos: string[] };
  lido: { id: string; dia: Dia };
  favorito: { id: string };
  nota: { id: string; texto: string };
  passos: { id: string; feitos: string[] };
  pratica: { id: string; dia: Dia; exercicio: string; situacao: string; fiz: string; proxima: string };
  repertorio: { id: string; dia: Dia; titulo: string; tema: string; aprendi: string; surpreendeu: string; aprofundar: string; aplicar: string };
  mes: { id: string; sentir: string; construindo: string; abandonando: string; bem: string; ajustar: string };
  evolucao: { id: string; dia: Dia; dimensao: string; texto: string; foto: string };
  meta: { id: string; titulo: string; dimensao: string; prazo: string; porque: string; passos: string; feitos: string[]; concluida: boolean };
};
export type Tipo = keyof Mapa;
export type Registro = { k: string; v: unknown };
export type Estado = Record<string, Registro>;

const VAZIO: never[] = [];
const cache = new WeakMap<Estado, Map<string, unknown[]>>();
export function todos<T extends Tipo>(e: Estado, tipo: T): Mapa[T][] {
  let m = cache.get(e);
  if (!m) {
    m = new Map();
    for (const r of Object.values(e)) {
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
  return Object.hasOwn(e, k) ? (e[k].v as Mapa[T]) : undefined;
}
export const novoId = () => crypto.randomUUID();
export const porDia = <T extends { dia: string }>(l: T[]) => [...l].sort((a, b) => b.dia.localeCompare(a.dia));

export const ITENS_PADRAO: Mapa['item'][] = [
  ['pele-manha', 'Limpar, hidratar e aplicar o protetor', 'Manhã', true], ['pele-noite', 'Remover tudo, limpar e hidratar', 'Noite', true], ['look', 'Separar o look de amanhã', 'Noite', true],
  ['cabelo', 'Finalizar o cabelo', 'Manhã', false], ['maquiagem', 'Maquiagem de trabalho', 'Manhã', false], ['olhos', 'Cuidado da região dos olhos', 'Noite', false],
  ['tratamento', 'Tratamento capilar, se o fio pedir', 'Semana', false, 'Sábado'], ['roupas', 'Planejar os looks da semana', 'Semana', false, 'Domingo'], ['produtos', 'Revisar produtos e validades', 'Semana', false, 'Domingo'], ['leitura', 'Ler um guia ou capítulo', 'Semana', false, 'Quarta'],
].map(([id, titulo, momento, minimo, d], ordem) => ({ id, titulo, momento, minimo, hora: '', dias: d ? [d] : [], ordem }) as Mapa['item']);
