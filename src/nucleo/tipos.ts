export type Marca = '' | '1' | boolean | undefined;
export const ligado = (m: unknown) => m === '1' || m === true || m === 1;

export type Etapa = { q: number; texto: string; feito: boolean };
export type Situacao = 'ativa' | 'pausada' | 'abandonada';
export type Fonte = '' | 'reserva' | 'horas' | 'questoes' | 'revisoes';
export type Meta = {
  id: string; titulo: string; pilar: string; ancora: boolean; tipo: 'numero' | 'etapas';
  alvo: number; atual: number; fonte: Fonte; unidade: string; indicador: string; proxima: string;
  acomp: string; inicio: string; prazo: string; status: Situacao; trims: Etapa[];
};
/** `hist` guarda a configuração vigente a partir de cada segunda-feira, para que mudanças não alterem semanas passadas. */
export type VersaoHabito = { de: string; alvo: number; min: number; off: Marca };
export type Habito = { id: string; nome: string; pilar: string; alvo: number; min: number; off: Marca; hist?: VersaoHabito[] };
export type Tarefa = { id: string; texto: string; data: string; pilar: string; feito: boolean; evento: Marca; em?: number };
export type ItemRotina = { id: string; h: string; texto: string; min: Marca };
export type Modo = 'normal' | 'minima';
export type Semana = { foco?: string; modo?: Modo };
export type Cfg = { estudoSem?: number; reservaIni?: number; tetos?: Record<string, number>; visao?: Record<string, string> };

export type Compra = { id?: string; texto: string; valor: unknown; t: number; res?: string; resEm?: number };
export type Sessao = { id?: string; data: string; min: unknown; d?: string; tema?: string; q?: unknown; a?: unknown };
export type Consulta = { id: string; texto: string; data: string; feito: boolean };
export type RegistroSaude = { mov?: unknown; sono?: unknown; energia?: unknown; humor?: unknown };

export type Entrada = { v: unknown; t: number; [extra: string]: unknown };
export type Dados = Record<string, Entrada>;

export const PILARES: { id: string; nome: string }[] = [
  { id: 'saude', nome: 'Saúde física e mental' },
  { id: 'familia', nome: 'Família e relacionamento' },
  { id: 'carreira', nome: 'Carreira jurídica' },
  { id: 'concurso', nome: 'Concursos e estudo' },
  { id: 'financas', nome: 'Finanças e patrimônio' },
  { id: 'renda', nome: 'Novas fontes de renda' },
  { id: 'pessoal', nome: 'Desenvolvimento pessoal' },
  { id: 'lazer', nome: 'Lazer e espiritualidade' },
];
export const nomePilar = (id: string) => PILARES.find((p) => p.id === id)?.nome ?? 'Sem pilar';

export const MAX_ANCORAS = 3;
export const MAX_HABITOS = 6;
export const MAX_TAREFAS_DIA = 3;

export function valor<T>(d: Dados, chave: string, padrao: T): T {
  const e = Object.hasOwn(d, chave) ? d[chave] : undefined;
  return e && e.v != null ? (e.v as T) : padrao;
}
const VAZIO: never[] = [];
export const metas = (d: Dados) => valor<Meta[]>(d, 'goals', VAZIO);
export const habitos = (d: Dados) => valor<Habito[]>(d, 'habits', VAZIO);
export const tarefas = (d: Dados) => valor<Tarefa[]>(d, 'tasks', VAZIO);
export const rotina = (d: Dados) => valor<ItemRotina[]>(d, 'routine', VAZIO);
export const compras = (d: Dados) => valor<Compra[]>(d, 'wish', VAZIO);
export const sessoes = (d: Dados) => valor<Sessao[]>(d, 'study', VAZIO);
export const consultas = (d: Dados) => valor<Consulta[]>(d, 'consult', VAZIO);
export const cfg = (d: Dados) => valor<Cfg>(d, 'cfg', {});
export const semana = (d: Dados, segunda: string) => valor<Semana>(d, `week-${segunda}`, {});
export const modoDa = (d: Dados, segunda: string): Modo => (semana(d, segunda).modo === 'minima' ? 'minima' : 'normal');

/** Aceita número ou texto digitado no formato brasileiro ("1.250,50"). */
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
const dec = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const emReais = (n: number) => real.format(n).replace(/\s/g, '\u00a0');
export const emNumero = (n: number) => dec.format(n);
export const emPct = (f: number) => `${Math.round(f * 100)}%`;
export const deAlvo = (n: number, alvo: number, unidade: string) =>
  `${unidade === 'reais' ? emReais(n) : emNumero(n)} de ${comUnidade(alvo, unidade)}`;
export const comUnidade = (n: number, unidade: string) =>
  unidade === 'reais' ? emReais(n) : `${emNumero(n)}${unidade ? ' ' + unidade : ''}`;
