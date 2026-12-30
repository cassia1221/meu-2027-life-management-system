import { difDias, paraDate, somarDias, type Dia } from '../../../src/nucleo/datas';
import type { Area } from '../conteudo/base';
import { AREAS } from '../conteudo';
import { MINUTOS, type AreaAgenda, type Intensidade, type Tarefa } from './tipos';

export type Ocorrencia = { tarefa: Tarefa; dia: Dia; feita: boolean };

/** A tarefa cai neste dia? Repetição mensal em dia inexistente usa o último dia do mês. */
export function cai(t: Tarefa, dia: Dia): boolean {
  if (dia < t.data || (t.ate && dia > t.ate) || t.puladas.includes(dia)) return false;
  if (dia === t.data) return true;
  switch (t.rep) {
    case 'nenhuma': return false;
    case 'diaria': return true;
    case 'semanal': return difDias(t.data, dia) % 7 === 0;
    case 'mensal': {
      const d = paraDate(dia), alvo = paraDate(t.data).getDate();
      const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getDate() === Math.min(alvo, ultimo);
    }
  }
}
const ordem = (a: Ocorrencia, b: Ocorrencia) => a.dia.localeCompare(b.dia) || (a.tarefa.hora || '99').localeCompare(b.tarefa.hora || '99') || a.tarefa.titulo.localeCompare(b.tarefa.titulo);
export function ocorrencias(ts: Tarefa[], de: Dia, ate: Dia): Ocorrencia[] {
  const r: Ocorrencia[] = [];
  for (let d = de; d <= ate; d = somarDias(d, 1)) for (const t of ts) if (cai(t, d)) r.push({ tarefa: t, dia: d, feita: t.feitas.includes(d) });
  return r.sort(ordem);
}
/** Pendências recentes. Depois de duas semanas, o que ficou para trás deixa de ser lembrado. */
export const pendentes = (ts: Tarefa[], hoje: Dia) => ocorrencias(ts, somarDias(hoje, -14), somarDias(hoje, -1)).filter((o) => !o.feita);
export const proxima = (ts: Tarefa[], hoje: Dia, hora: string) =>
  ocorrencias(ts, hoje, somarDias(hoje, 14)).find((o) => !o.feita && (o.dia > hoje || !o.tarefa.hora || o.tarefa.hora >= hora));

export const alternar = (t: Tarefa, dia: Dia): Tarefa => ({ ...t, feitas: t.feitas.includes(dia) ? t.feitas.filter((d) => d !== dia) : [...t.feitas, dia] });

/** Reagendar uma ocorrência de série cria uma tarefa avulsa e retira só aquele dia da série. */
export function reagendar(t: Tarefa, de: Dia, para: Dia, id: string): Tarefa[] {
  if (de === para) return [];
  if (t.rep === 'nenhuma') return [{ ...t, data: para, feitas: [], puladas: [] }];
  return [{ ...t, puladas: [...t.puladas, de] }, { ...t, id, data: para, rep: 'nenhuma', ate: undefined, feitas: [], puladas: [] }];
}
/**
 * Editar uma série preserva o passado: a antiga termina na véspera e uma nova começa no dia editado.
 * Se nada aconteceu antes desse dia, a própria tarefa é alterada.
 */
export function editar(antes: Tarefa, depois: Tarefa, dia: Dia, id: string): Tarefa[] {
  if (antes.rep === 'nenhuma' || dia <= antes.data) return [depois];
  return [
    { ...antes, ate: somarDias(dia, -1), feitas: antes.feitas.filter((d) => d < dia) },
    { ...depois, id, data: depois.data >= dia ? depois.data : dia, feitas: antes.feitas.filter((d) => d >= dia), puladas: antes.puladas.filter((d) => d >= dia) },
  ];
}
/** Encerra a série a partir de um dia. Sem passado, devolve nulo: a tarefa pode ser excluída. */
export const encerrar = (t: Tarefa, dia: Dia): Tarefa | null => (t.rep === 'nenhuma' || dia <= t.data ? null : { ...t, ate: somarDias(dia, -1) });

/* Plano semanal */
type Bloco = { area: AreaAgenda; titulo: string; min: number };
/** Índice como em Date.getDay(): 0 é domingo. */
export const SEMANA_PADRAO: Bloco[] = [
  { area: 'revisao', titulo: 'Cultura, arte e revisão', min: 45 },
  { area: 'psicologia', titulo: 'Psicologia e comportamento', min: 20 },
  { area: 'arte', titulo: 'História da arte', min: 20 },
  { area: 'filosofia', titulo: 'Filosofia e pensamento crítico', min: 20 },
  { area: 'moda', titulo: 'Moda, estética e design', min: 20 },
  { area: 'curiosidades', titulo: 'Curiosidade e repertório', min: 15 },
  { area: 'cinema', titulo: 'Cinema e direção de arte', min: 90 },
];
export const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
export const NOMES_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
/** A intensidade escolhida ajusta os dias de estudo; filme e revisão mantêm proporção própria. */
export function minutosDoDia(d: number, i: Intensidade): number {
  const base = SEMANA_PADRAO[d];
  if (d === 6) return 90;
  return Math.max(5, Math.round((base.min * MINUTOS[i]) / 20 / 5) * 5);
}
/** Dia cuja área não interessa recebe outra área escolhida, em vez de ficar vazio. */
export function areaDoDia(d: number, interesses: Area[]): AreaAgenda {
  const a = SEMANA_PADRAO[d].area;
  if (a === 'revisao' || !interesses.length || interesses.includes(a as Area) || (a === 'arte' && interesses.includes('artistas'))) return a;
  return interesses[d % interesses.length];
}
export const tituloDaArea = (a: AreaAgenda) => SEMANA_PADRAO.find((b) => b.area === a)?.titulo ?? (a in AREAS ? AREAS[a as Area].nome : 'Atividade');

export type Grade = { dia: number; ativo: boolean; hora: string }[];
export function planoInicial(grade: Grade, interesses: Area[], intensidade: Intensidade, hoje: Dia, id: () => string): Tarefa[] {
  return grade.filter((g) => g.ativo).map((g) => {
    const falta = (g.dia - paraDate(hoje).getDay() + 7) % 7, area = areaDoDia(g.dia, interesses);
    return { id: id(), titulo: tituloDaArea(area), data: somarDias(hoje, falta), hora: g.hora, min: area === 'cinema' ? 90 : minutosDoDia(g.dia === 6 ? 5 : g.dia, intensidade), area, nota: '', rep: 'semanal' as const, feitas: [], puladas: [], plano: true };
  });
}
export const duracao = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}`);
