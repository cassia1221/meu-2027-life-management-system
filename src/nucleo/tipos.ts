import type { Dia } from './datas';

/* Formato dos dados. É o mesmo do arquivo de backup: uma chave por assunto, com { v: valor, t: milissegundos }. */
export type Entrada = { v: unknown; t: number; [extra: string]: unknown };
export type Dados = Record<string, Entrada>;

export type Marca = '' | '1' | boolean | undefined;
export const ligado = (m: unknown) => m === '1' || m === true || m === 1;

export type Situacao = 'ativa' | 'pausada' | 'abandonada';
export type Etapa = { q: number; texto: string; feito: boolean };
export type Fonte = '' | 'reserva' | 'horas' | 'questoes' | 'revisoes';
export type Meta = {
  id: string; titulo: string; pilar: string; ancora: boolean; status: Situacao; tipo: 'numero' | 'etapas';
  alvo: number; atual: number; fonte: Fonte; unidade: string; indicador: string; proxima: string; acomp: string;
  inicio: Dia; prazo: Dia; trims: Etapa[];
};
/** `hist` guarda alvo, piso e situação a partir de cada segunda-feira: mudar um hábito não altera semanas passadas. */
export type VersaoHabito = { de: Dia; alvo: number; min: number; off: Marca };
export type Habito = { id: string; nome: string; pilar: string; alvo: number; min: number; off: Marca; hist?: VersaoHabito[] };
export type Tarefa = { id: string; texto: string; data: string; pilar: string; feito: boolean; evento: Marca; em?: number };
export type ItemRotina = { id: string; h: string; texto: string; min: Marca };
export type Semana = { foco?: string; modo?: string; fiz?: string; travou?: string; proxima?: string; semExtra?: string };
/* Backups antigos podem trazer estes itens sem `id`; por isso a posição na lista é a referência. */
export type Compra = { id?: string; texto: string; valor: number; t: number; res?: string };
export type Sessao = { id?: string; data: string; min: number; d?: string; tema?: string; q?: number; a?: number };
export type Consulta = { id: string; texto: string; data: string; feito: boolean };
export type Cfg = { estudoSem?: number; reservaIni?: number; tetos?: Record<string, number>; visao?: Record<string, string> };

export const SITUACOES = [
  ['a fazer', 'A fazer'], ['feita', 'Feita'], ['vaga aberta', 'Vaga aberta'], ['entrevista', 'Entrevista'], ['proposta', 'Proposta'], ['encerrada', 'Encerrada'],
] as const;
export type SituacaoContato = (typeof SITUACOES)[number][0];
export type Contato = { id: string; data: string; gabinete: string; situacao: SituacaoContato };
export type Proposta = { id: string; data: string; gabinete: string; liquido: number };
export type Contrato = { id: string; data: string; descricao: string; liquido: number };
/** `caminho` e `inicio` registram a decisão tomada. */
export type Carreira = {
  fimResidencia?: Dia; blocoDia?: string; blocoHora?: string; contatos?: Contato[]; propostas?: Proposta[];
  preparo?: string[]; contratos?: Contrato[]; caminho?: '' | 'A' | 'B'; inicio?: string;
};
export const PREPARO = [
  ['inventario', 'Inventário fictício completo'], ['oab', 'Situação na OAB'], ['custos', 'Custos de abertura'],
  ['honorarios', 'Honorários'], ['roteiro', 'Roteiro de documentos com modelos'],
] as const;

export const PILARES = [
  ['saude', 'Saúde física e mental'], ['familia', 'Família e relacionamento'], ['carreira', 'Carreira jurídica'], ['concurso', 'Concursos e estudo'],
  ['financas', 'Finanças e patrimônio'], ['renda', 'Novas fontes de renda'], ['pessoal', 'Desenvolvimento pessoal'], ['lazer', 'Lazer e espiritualidade'],
] as const;
export const nomePilar = (id: string) => PILARES.find((p) => p[0] === id)?.[1] ?? 'Sem pilar';

export const LIMITE = { metas: 6, ancoras: 3, habitos: 6, tarefas: 3 };
export const PISO_RENDA = 10000;
export const ALVO_CONTRATOS = 30000;
export const ALVO_CONVERSAS = 3;

/* Leitura */
export function valor<T>(d: Dados, chave: string, padrao: T): T {
  const e = Object.hasOwn(d, chave) ? d[chave] : undefined;
  return e?.v == null ? padrao : (e.v as T);
}
export const metas = (d: Dados) => valor<Meta[]>(d, 'goals', []);
export const habitos = (d: Dados) => valor<Habito[]>(d, 'habits', []);
export const tarefas = (d: Dados) => valor<Tarefa[]>(d, 'tasks', []);
export const rotina = (d: Dados) => valor<ItemRotina[]>(d, 'routine', []);
export const cfg = (d: Dados) => valor<Cfg>(d, 'cfg', {});
export const semanaDe = (d: Dados, segunda: Dia) => valor<Semana>(d, `week-${segunda}`, {});
export const ehMinima = (d: Dados, segunda: Dia) => semanaDe(d, segunda).modo === 'minima';
export const sessoes = (d: Dados) => valor<Sessao[]>(d, 'study', []);
export const compras = (d: Dados) => valor<Compra[]>(d, 'wish', []);
export const consultas = (d: Dados) => valor<Consulta[]>(d, 'consult', []);
export const carreira = (d: Dados) => valor<Carreira>(d, 'carreira', {});

/* Números */
/** Aceita número ou texto no formato brasileiro ("1.250,50"). */
export function numero(x: unknown): number {
  if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
  if (typeof x !== 'string') return 0;
  let s = x.replace(/[^\d,.-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}
const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const emReais = (n: number) => real.format(n).replace(/\s/g, '\u00a0');
export const emNumero = (n: number) => decimal.format(n);
export const emPct = (f: number) => `${Math.round(f * 100)}%`;
export const plural = (n: number, um: string, varios: string) => `${emNumero(n)} ${n === 1 ? um : varios}`;
