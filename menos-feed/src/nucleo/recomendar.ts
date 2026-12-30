import { difDias, paraDate, type Dia } from '../../../src/nucleo/datas';
import { ITENS, VERBETES, item, verbete, type Area, type Item } from '../conteudo';
import { MESES, type Mes } from '../conteudo/programa';
import type { AreaAgenda, Estudo, MesPessoal } from './tipos';

export const mesDoDia = (dia: Dia) => Number(dia.slice(5, 7));
/** Programa do mês com as trocas feitas pela pessoa. */
export function mesPessoal(n: number, p?: MesPessoal): Mes {
  const m = MESES[n - 1];
  return p ? { ...m, ...p.troca } : m;
}
const areaDoItem = (a: AreaAgenda): Area[] => a === 'arte' ? ['arte', 'artistas'] : a === 'revisao' ? ['artistas', 'arte', 'curiosidades'] : a === 'livre' || a === 'offline' ? [] : [a];

/**
 * Próximo assunto de uma área. Pontos: tema do mês (5), ligação com o que já foi estudado (até 4),
 * inédito (10). Empates seguem a ordem editorial, de modo que o resultado é sempre explicável.
 */
export function proximoDaArea(area: AreaAgenda, estudos: Estudo[], mes: Mes, pular = 0): Item | undefined {
  const areas = areaDoItem(area);
  if (!areas.length) return;
  const vistos = new Set(estudos.map((e) => e.id));
  const tema = new Set([mes.artista, mes.movimento, mes.filosofo, `cinema:${mes.filme}`, `desfile:${mes.desfile}`]);
  const ligados = new Map<string, number>();
  for (const id of vistos) for (const l of item(id)?.ligacoes ?? []) ligados.set(l, (ligados.get(l) ?? 0) + 1);
  const c = ITENS.filter((i) => areas.includes(i.area)).map((i, n) => ({
    i, n, p: (vistos.has(i.id) ? 0 : 10) + (tema.has(i.id) ? 5 : 0) + Math.min(4, ligados.get(i.id) ?? 0),
  })).sort((a, b) => b.p - a.p || a.n - b.n);
  return c[pular % c.length]?.i;
}
export type Sugestao = { item: Item; motivo: string };
/** Sugestões com motivo declarado, alternando áreas para formar repertório interdisciplinar. */
export function sugestoes(estudos: Estudo[], interesses: Area[], max = 4): Sugestao[] {
  const vistos = new Set(estudos.map((e) => e.id));
  const recentes = [...estudos].sort((a, b) => b.dia.localeCompare(a.dia)).slice(0, 12);
  const c = new Map<string, { p: number; de: string[] }>();
  recentes.forEach((e, idx) => {
    const origem = item(e.id);
    for (const l of origem?.ligacoes ?? []) {
      const alvo = item(l);
      if (!alvo || vistos.has(l)) continue;
      const x = c.get(l) ?? { p: 0, de: [] };
      x.p += 3 - idx / 6 + (interesses.includes(alvo.area) ? 1 : 0) + (alvo.area !== origem!.area ? 0.5 : 0);
      x.de.push(origem!.titulo);
      c.set(l, x);
    }
  });
  const ord = [...c].sort((a, b) => b[1].p - a[1].p || a[0].localeCompare(b[0]));
  const r: Sugestao[] = [], porArea = new Map<string, number>();
  for (const limite of [2, 99]) for (const [id, x] of ord) {
    const i = item(id)!;
    if (r.length >= max || r.some((s) => s.item.id === id) || (porArea.get(i.area) ?? 0) >= limite) continue;
    porArea.set(i.area, (porArea.get(i.area) ?? 0) + 1);
    r.push({ item: i, motivo: x.de.length > 1 ? `Liga ${x.de[0]} e ${x.de[1]}` : `Porque você estudou ${x.de[0]}` });
  }
  return r;
}
/** A mesma descoberta durante todo o dia; não repete enquanto houver inéditas. */
export function descobertaDoDia(dia: Dia, estudos: Estudo[], interesses: Area[]): Item {
  const vistosAntes = new Set(estudos.filter((e) => e.dia < dia).map((e) => e.id));
  const pref = VERBETES.filter((v) => !interesses.length || interesses.includes(v.area) || (v.area === 'artistas' && interesses.includes('arte')) || v.area === 'curiosidades');
  const novos = pref.filter((v) => !vistosAntes.has(v.id));
  const lista = novos.length ? novos : pref;
  // Passo primo em relação ao tamanho da lista completa, para alternar áreas de um dia para outro.
  const n = Math.abs(difDias('2027-01-01', dia));
  return item(lista[(n * 37 + 11) % lista.length].id)!;
}
export function aleatoria(estudos: Estudo[], evitar: string, sorteio = Math.random): Item {
  const vistos = new Set(estudos.map((e) => e.id));
  const c = VERBETES.filter((v) => v.id !== evitar);
  const novos = c.filter((v) => !vistos.has(v.id));
  const l = novos.length ? novos : c;
  return item(l[Math.floor(sorteio() * l.length)].id)!;
}
export const doDia = <T,>(lista: readonly T[], dia: Dia, desvio = 0): T => lista[(Math.abs(difDias('2027-01-01', dia)) + desvio) % lista.length];
export const semanaDoAno = (dia: Dia) => Math.floor((paraDate(dia).getTime() - paraDate(dia.slice(0, 4) + '-01-01').getTime()) / 604800000);
export const existe = (id: string) => !!(verbete(id) ?? item(id));
