import { somarMeses, type Dia } from '../../../src/nucleo/datas';
import type { Mapa } from './tipos';
type Produto = Mapa['produto'];

/** Ordem de aplicação por função: do que retira ao que protege. */
export const FUNCOES_PELE = ['Removedor', 'Limpeza', 'Antioxidante', 'Tratamento', 'Região dos olhos', 'Hidratante', 'Óleo', 'Protetor solar'];
export const ATIVOS = ['Retinol', 'Retinal', 'Ácido hialurônico', 'Niacinamida', 'Vitamina C', 'Ácido azelaico', 'Ácido glicólico', 'Ácido lático', 'Ácido salicílico', 'Ceramidas', 'Peptídeos', 'Cafeína', 'Pantenol', 'Glicerina', 'Esqualano', 'Bakuchiol'];
const RET = ['Retinol', 'Retinal'], ESF = ['Ácido glicólico', 'Ácido lático', 'Ácido salicílico'];

export const serve = (p: Produto, turno: 'Manhã' | 'Noite') => p.linha === 'pele' && (p.periodo === turno || p.periodo === 'Manhã e noite');
export const ordenar = (ps: Produto[], turno: 'Manhã' | 'Noite') => ps.filter((p) => serve(p, turno) && !(turno === 'Noite' && p.funcao === 'Protetor solar')).sort((a, b) => FUNCOES_PELE.indexOf(a.funcao) - FUNCOES_PELE.indexOf(b.funcao));

/** Fim do prazo após a abertura (símbolo do pote aberto na embalagem). */
export function vence(p: Produto): Dia | null {
  if (!p.aberto || !p.meses) return null;
  const m = somarMeses(p.aberto.slice(0, 7), p.meses), [a, me] = m.split('-').map(Number);
  const d = Math.min(Number(p.aberto.slice(8)), new Date(a, me, 0).getDate());
  return `${m}-${String(d).padStart(2, '0')}`;
}
export function alertas(ps: Produto[], cuidado: string): string[] {
  const pele = ps.filter((p) => p.linha === 'pele'), r: string[] = [];
  const com = (l: string[], t: 'Manhã' | 'Noite') => pele.filter((p) => serve(p, t) && p.ativos.some((a) => l.includes(a)));
  const nomes = (l: Produto[]) => [...new Set(l.map((p) => p.nome))].join(', ');
  const ret = pele.filter((p) => p.ativos.some((a) => RET.includes(a)));
  if (ret.length && cuidado === 'sim') r.push(`Suspenda ${nomes(ret)} até falar com quem acompanha sua saúde: retinoides devem ser evitados na gestação e na tentativa de engravidar, e pedem orientação na amamentação.`);
  if (ret.length && !cuidado) r.push('Responda nos Ajustes se há gestação, tentativa ou amamentação. Retinoides dependem dessa resposta.');
  if (com(RET, 'Manhã').length) r.push(`Deixe ${nomes(com(RET, 'Manhã'))} só para a noite.`);
  for (const t of ['Manhã', 'Noite'] as const) {
    if (t === 'Noite' && com(RET, t).length && com(ESF, t).some((p) => !com(RET, t).includes(p))) r.push('Retinoide e ácido esfoliante em noites diferentes: juntos, aumentam a irritação sem dobrar o resultado.');
    if (com(ESF, t).length > 1) r.push(`Há mais de um esfoliante no mesmo turno (${nomes(com(ESF, t))}). Escolha um.`);
  }
  if (pele.length && !pele.some((p) => p.funcao === 'Protetor solar' && serve(p, 'Manhã'))) r.push('Falta um protetor solar de manhã. Ele vem antes de qualquer tratamento.');
  return r;
}
