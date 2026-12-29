/** Datas são sempre textos "AAAA-MM-DD" no horário local do aparelho. */
export type Dia = string;

const p2 = (n: number) => String(n).padStart(2, '0');
export const deDate = (d: Date): Dia => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hojeLocal = (): Dia => deDate(new Date());

/** Meio-dia evita qualquer efeito de mudança de fuso ou horário de verão. */
export function paraDate(dia: Dia): Date {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}
export function diaValido(s: unknown): s is Dia {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && deDate(paraDate(s)) === s;
}
export function somarDias(dia: Dia, n: number): Dia {
  const d = paraDate(dia);
  d.setDate(d.getDate() + n);
  return deDate(d);
}
export const difDias = (a: Dia, b: Dia) => Math.round((paraDate(b).getTime() - paraDate(a).getTime()) / 86400000);
export const segundaDe = (dia: Dia): Dia => somarDias(dia, -((paraDate(dia).getDay() + 6) % 7));
export const diasDaSemana = (segunda: Dia): Dia[] => Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
export const mesDe = (dia: Dia) => dia.slice(0, 7);
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1, 12);
  return mesDe(deDate(d));
}
export const trimestreDe = (dia: Dia) => Math.ceil(Number(dia.slice(5, 7)) / 3);
export const fimDoTrimestre = (q: number): Dia => ['2027-03-31', '2027-06-30', '2027-09-30', '2027-12-31'][q - 1];

export const ANO = '2027';
export const PRIMEIRA_SEGUNDA: Dia = '2026-12-28';
export const SEMANAS: Dia[] = Array.from({ length: 53 }, (_, i) => somarDias(PRIMEIRA_SEGUNDA, i * 7));

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('pt-BR', o);
  return (dia: Dia) => f.format(paraDate(dia));
};
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const _longo = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const _mes = fmt({ month: 'long', year: 'numeric' });
const _sem = fmt({ weekday: 'long' });
export const dataLonga = (d: Dia) => maiuscula(_longo(d).replace('-feira', ''));
export const dataCurta = fmt({ day: '2-digit', month: '2-digit' });
export const dataCompleta = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' });
export const nomeMes = (mes: string) => maiuscula(_mes(mes + '-01'));
export const nomeDiaSemana = (d: Dia) => maiuscula(_sem(d).replace('-feira', ''));
export const INICIAIS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
export const intervaloSemana = (segunda: Dia) => `${dataCurta(segunda)} a ${dataCurta(somarDias(segunda, 6))}`;
