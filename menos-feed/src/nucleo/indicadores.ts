import { mesDe, somarDias, type Dia } from '../../../src/nucleo/datas';
import { item } from '../conteudo';
import { ATIVIDADES, todos, type Atividade, type Estado } from './tipos';

const CULTURAIS: Atividade[] = ['leitura', 'pesquisa', 'estudo'];
/** Dias em que houve estudo, leitura, registro ou experiência. Nunca há sequência a perder. */
export function diasDeCuriosidade(e: Estado): Set<Dia> {
  return new Set([
    ...todos(e, 'estudo').map((x) => x.dia), ...todos(e, 'nota').map((x) => x.dia),
    ...todos(e, 'sessao').filter((s) => s.atividade !== 'redes' && s.atividade !== 'descanso').map((s) => s.dia),
  ]);
}
export function indicadores(e: Estado) {
  const est = todos(e, 'estudo'), notas = todos(e, 'nota'), ses = todos(e, 'sessao');
  const conta = (a: string) => est.filter((x) => item(x.id)?.area === a).length;
  return {
    dias: diasDeCuriosidade(e).size,
    horas: Math.round((ses.filter((s) => CULTURAIS.includes(s.atividade)).reduce((n, s) => n + s.min, 0) / 60) * 10) / 10,
    obras: notas.filter((n) => n.categoria === 'Obra de arte' || n.categoria === 'Filme').length,
    artistas: conta('artistas'), pensadores: est.filter((x) => item(x.id)?.area === 'filosofia' || x.id === 'freud' || x.id === 'jung').length,
    experiencias: notas.filter((n) => n.categoria === 'Experiência').length, descobertas: notas.length,
  };
}
export type Conquista = { id: string; nome: string; texto: string; dia?: Dia };
const primeiro = (ds: Dia[]) => [...ds].sort()[0];
/** Calculadas a partir dos registros: marcam experiências vividas, e não telas abertas. */
export function conquistas(e: Estado): Conquista[] {
  const notas = todos(e, 'nota'), dias = [...diasDeCuriosidade(e)].sort();
  // Semana de curiosidade: cinco dias distintos dentro de sete, para que o descanso caiba.
  let semana: Dia | undefined;
  for (let i = 4; i < dias.length && !semana; i++) if (dias[i - 4] >= somarDias(dias[i], -6)) semana = dias[i];
  const porMes = new Map<string, Dia[]>();
  for (const d of dias) porMes.set(mesDe(d), [...(porMes.get(mesDe(d)) ?? []), d]);
  const mes = primeiro([...porMes.values()].filter((l) => l.length >= 12).map((l) => l[11]));
  const c = (cat: string) => primeiro(notas.filter((n) => n.categoria === cat).map((n) => n.dia));
  return [
    { id: 'descoberta', nome: 'Primeira descoberta', texto: 'Um assunto estudado até o fim.', dia: primeiro(todos(e, 'estudo').map((x) => x.dia)) },
    { id: 'semana', nome: 'Semana de curiosidade', texto: 'Cinco dias dentro da mesma semana. Os outros dois são descanso.', dia: semana },
    { id: 'obra', nome: 'Primeira obra analisada', texto: 'Uma obra de arte guardada no acervo com as suas palavras.', dia: c('Obra de arte') },
    { id: 'filosofo', nome: 'Primeiro filósofo questionado', texto: 'Uma discordância escrita e fundamentada.', dia: c('Questionamento') },
    { id: 'museu', nome: 'Primeiro museu visitado', texto: 'Uma visita presencial, contada por você.', dia: primeiro(notas.filter((n) => n.museu).map((n) => n.dia)) },
    { id: 'mes', nome: 'Primeiro mês de repertório', texto: 'Doze dias de curiosidade no mesmo mês.', dia: mes },
  ];
}
export function tempoPorAtividade(e: Estado, de: Dia, ate: Dia): { id: Atividade; nome: string; min: number }[] {
  const soma = new Map<Atividade, number>();
  for (const s of todos(e, 'sessao')) if (s.dia >= de && s.dia <= ate) soma.set(s.atividade, (soma.get(s.atividade) ?? 0) + s.min);
  return (Object.keys(ATIVIDADES) as Atividade[]).map((id) => ({ id, nome: ATIVIDADES[id], min: soma.get(id) ?? 0 }));
}
