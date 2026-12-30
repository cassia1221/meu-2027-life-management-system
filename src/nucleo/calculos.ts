import { ANO, SEMANAS, difDias, diasDaSemana, fimDoTrimestre, mesDe, segundaDe, somarDias, somarMeses, trimestreDe, type Dia } from './datas';
import {
  MAX_TAREFAS_DIA, cfg, emReais, habitos, ligado, metas, modoDa, numero, tarefas, valor,
  sessoes, type Compra, type Dados, type Habito, type Meta, type Tarefa, type VersaoHabito,
} from './tipos';

const fracao = (a: number, b: number) => (b > 0 ? Math.min(1, Math.max(0, a / b)) : 0);
const media = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/* Hábitos */
/** Configuração do hábito na semana, ou null se ele ainda não existia. */
export function configNaSemana(h: Habito, segunda: Dia): VersaoHabito | null {
  if (!Array.isArray(h.hist) || !h.hist.length) return { de: '', alvo: h.alvo, min: h.min, off: h.off };
  let achada: VersaoHabito | null = null;
  for (const v of h.hist) if (v.de <= segunda && (!achada || v.de >= achada.de)) achada = v;
  return achada;
}
export const habitosDaSemana = (d: Dados, segunda: Dia) =>
  habitos(d).flatMap((h) => {
    const c = configNaSemana(h, segunda);
    return c && !ligado(c.off) ? [{ h, alvo: Math.max(1, numero(c.alvo)), min: Math.max(1, numero(c.min)) }] : [];
  });
export function marcado(d: Dados, id: string, dia: Dia): boolean {
  const mes = valor<Record<string, unknown>>(d, `hab-${mesDe(dia)}`, {});
  const dias = Object.hasOwn(mes, id) ? mes[id] : null;
  return Array.isArray(dias) && dias.includes(Number(dia.slice(8)));
}
export const diasFeitos = (d: Dados, id: string, segunda: Dia) => diasDaSemana(segunda).filter((x) => marcado(d, id, x)).length;

/* Semana */
export const tarefasDaSemana = (d: Dados, segunda: Dia) => {
  const fim = somarDias(segunda, 6);
  return tarefas(d).filter((t) => !ligado(t.evento) && t.data >= segunda && t.data <= fim);
};
/** null significa semana sem registro: não aparece como zero nem entra em médias. */
export function execucaoSemana(d: Dados, segunda: Dia): number | null {
  const ativos = habitosDaSemana(d, segunda).map((x) => ({ ...x, feitos: diasFeitos(d, x.h.id, segunda) }));
  const ts = tarefasDaSemana(d, segunda);
  const concluidas = ts.filter((t) => t.feito).length;
  const minima = modoDa(d, segunda) === 'minima';
  // Na semana mínima só os hábitos contam; sem nenhum marcado, ela fica vazia em vez de valer zero.
  const tarefasContam = !minima || !ativos.length;
  if (!ativos.some((x) => x.feitos) && !(tarefasContam && concluidas)) return null;

  const doTarefas = fracao(concluidas, ts.length);
  if (!ativos.length) return doTarefas;
  const doHabitos = media(ativos.map((x) => fracao(x.feitos, minima ? Math.min(x.min, x.alvo) : x.alvo)));
  if (minima || !ts.length) return doHabitos;
  return 0.7 * doHabitos + 0.3 * doTarefas;
}
const semMovimento = (d: Dados, s: Dia) => execucaoSemana(d, s) === null && !tarefasDaSemana(d, s).some((t) => t.feito);
export const semanasEncerradas = (hoje: Dia) => SEMANAS.filter((s) => somarDias(s, 6) < hoje);
const encerradasComRegistro = (d: Dados, hoje: Dia) => semanasEncerradas(hoje).filter((s) => execucaoSemana(d, s) !== null);
export function consistencia(d: Dados, hoje: Dia): number | null {
  const ult = encerradasComRegistro(d, hoje).slice(-4);
  return ult.length ? media(ult.map((s) => execucaoSemana(d, s)!)) : null;
}

/* Finanças, estudo e revisões como fontes das metas */
const chavesDe = (d: Dados, prefixo: string) => Object.keys(d).filter((k) => k.startsWith(prefixo + ANO)).sort();
type Fin = Record<string, unknown>;
export const reservaAcumulada = (d: Dados) =>
  numero(cfg(d).reservaIni) + chavesDe(d, 'fin-').reduce((s, k) => s + numero(valor<Fin>(d, k, {}).reserva), 0);
const sessoesDoAno = (d: Dados) => sessoes(d).filter((s) => String(s.data ?? '').startsWith(ANO));
export const horasDoAno = (d: Dados) => sessoesDoAno(d).reduce((s, x) => s + numero(x.min), 0) / 60;
export const questoesDoAno = (d: Dados) => sessoesDoAno(d).reduce((s, x) => s + numero(x.q), 0);
export const revisaoFeita = (d: Dados, mes: string) =>
  Object.values(valor<Record<string, unknown>>(d, `revm-${mes}`, {})).some((x) => typeof x === 'string' && x.trim() !== '');
export const revisoesFeitas = (d: Dados) => chavesDe(d, 'revm-').filter((k) => revisaoFeita(d, k.slice(5))).length;
export function tetoDoMes(d: Dados, mes: string): number {
  const proprio = numero(valor<Fin>(d, `fin-${mes}`, {}).teto);
  return proprio || numero(cfg(d).tetos?.[String(trimestreDe(mes + '-01'))]);
}

/* Metas */
export const etapas = (m: Meta) => (Array.isArray(m.trims) ? m.trims : []);
export function valorAtual(d: Dados, m: Meta): number {
  switch (m.fonte) {
    case 'reserva': return reservaAcumulada(d);
    case 'horas': return horasDoAno(d);
    case 'questoes': return questoesDoAno(d);
    case 'revisoes': return revisoesFeitas(d);
    default: return numero(m.atual);
  }
}
export const progresso = (d: Dados, m: Meta) =>
  m.tipo === 'etapas' ? fracao(etapas(m).filter((t) => t.feito).length, etapas(m).length) : fracao(valorAtual(d, m), numero(m.alvo));
const trimestreEncerrado = (q: number, hoje: Dia) => fimDoTrimestre(q) < hoje;
const tempoDecorrido = (m: Meta, hoje: Dia) =>
  m.inicio && m.prazo && m.prazo > m.inicio ? fracao(difDias(m.inicio, hoje), difDias(m.inicio, m.prazo)) : 0;
export const pontoEsperado = (m: Meta, hoje: Dia) =>
  m.tipo === 'etapas' ? fracao(etapas(m).filter((t) => trimestreEncerrado(t.q, hoje)).length, etapas(m).length) : tempoDecorrido(m, hoje);

/* Atrasados */
export type Atraso =
  | { tipo: 'tarefa'; id: string; texto: string; data: Dia; tarefa: Tarefa }
  | { tipo: 'etapa'; id: string; texto: string; data: Dia; meta: Meta; q: number }
  | { tipo: 'meta'; id: string; texto: string; data: Dia; meta: Meta };
export const tarefaAtrasada = (t: Tarefa, hoje: Dia) => !t.feito && !ligado(t.evento) && !!t.data && t.data < hoje;
export function atrasados(d: Dados, hoje: Dia): Atraso[] {
  const r: Atraso[] = tarefas(d).filter((t) => tarefaAtrasada(t, hoje))
    .map((t) => ({ tipo: 'tarefa', id: t.id, texto: t.texto, data: t.data, tarefa: t }));
  for (const m of metas(d)) {
    if (m.status !== 'ativa') continue;
    if (m.prazo && m.prazo < hoje && progresso(d, m) < 1) r.push({ tipo: 'meta', id: m.id, texto: m.titulo, data: m.prazo, meta: m });
    for (const t of etapas(m)) if (!t.feito && trimestreEncerrado(t.q, hoje))
      r.push({ tipo: 'etapa', id: `${m.id}-${t.q}`, texto: t.texto, data: fimDoTrimestre(t.q), meta: m, q: t.q });
  }
  return r.sort((a, b) => a.data.localeCompare(b.data));
}

/* Correções */
export type Correcao = { id: string; fato: string; sugestao: string; ir?: string; acao?: 'minima' };
export function correcoes(d: Dados, hoje: Dia): Correcao[] {
  const r: Correcao[] = [];
  for (const m of metas(d)) {
    if (m.status !== 'ativa') continue;
    if (!m.proxima?.trim())
      r.push({ id: `prox-${m.id}`, fato: `Sem próxima ação: ${m.titulo}`, sugestao: 'Escreva um passo que caiba em 30 minutos.', ir: `/metas/${m.id}` });
    if (m.tipo === 'numero' && m.prazo >= hoje) {
      const e = tempoDecorrido(m, hoje);
      if (e >= 0.12 && progresso(d, m) < 0.6 * e)
        r.push({ id: `ritmo-${m.id}`, fato: `Abaixo do ritmo: ${m.titulo}`, sugestao: 'Reduza o alvo ou reserve um horário fixo nesta semana.', ir: `/metas/${m.id}` });
    }
  }
  const enc = semanasEncerradas(hoje);
  const segunda = segundaDe(hoje);
  if (SEMANAS.includes(segunda) && enc.length >= 2 && enc.slice(-2).every((s) => semMovimento(d, s)) && (habitos(d).length || tarefas(d).length)) {
    const jaMinima = modoDa(d, segunda) === 'minima';
    r.push({
      id: 'semRegistro', fato: 'As duas últimas semanas estão sem registro.',
      sugestao: jaMinima ? 'Cumpra só o piso nesta semana, sem compensar as anteriores.' : 'Use a semana mínima agora, sem compensar as anteriores.',
      acao: jaMinima ? undefined : 'minima',
    });
  }
  const tres = encerradasComRegistro(d, hoje).slice(-3);
  if (tres.length === 3)
    for (const { h } of habitosDaSemana(d, segunda)) {
      const abaixo = tres.every((s) => {
        const c = configNaSemana(h, s);
        return c && !ligado(c.off) && diasFeitos(d, h.id, s) < Math.max(1, numero(c.min));
      });
      if (abaixo) r.push({ id: `piso-${h.id}`, fato: `Abaixo do piso há três semanas: ${h.nome}`, sugestao: 'Reduza o alvo e o piso, ou coloque o hábito em espera.', ir: '/habitos' });
    }
  for (const mes of [somarMeses(mesDe(hoje), -1), mesDe(hoje)]) {
    const fatura = numero(valor<Fin>(d, `fin-${mes}`, {}).cartao);
    const teto = tetoDoMes(d, mes);
    if (teto > 0 && fatura > teto)
      r.push({ id: `teto-${mes}`, fato: `Fatura de ${mes.slice(5)}/${mes.slice(0, 4)} acima do teto em ${emReais(fatura - teto)}.`, sugestao: 'Coloque a próxima compra não essencial na fila de espera.', ir: `/financas/${mes}` });
  }
  const abertasHoje = tarefas(d).filter((t) => t.data === hoje && !t.feito && !ligado(t.evento)).length;
  if (abertasHoje > MAX_TAREFAS_DIA)
    r.push({ id: 'cheio', fato: `${abertasHoje} tarefas abertas hoje.`, sugestao: 'Escolha três e mude a data das outras.', ir: '/agenda/semana' });
  const anterior = somarMeses(mesDe(hoje), -1);
  if (anterior.startsWith(ANO) && !revisaoFeita(d, anterior))
    r.push({ id: 'revisao', fato: `Revisão de ${anterior.slice(5)}/${anterior.slice(0, 4)} em aberto.`, sugestao: 'Reserve 20 minutos para fechá-la.' });
  const humores: number[] = [];
  for (let i = 0; i < 14; i++) {
    const dia = somarDias(hoje, -i);
    const reg = valor<Record<string, { humor?: unknown }>>(d, `sau-${mesDe(dia)}`, {})[dia.slice(8)];
    const h = numero(reg?.humor);
    if (h) humores.push(h);
  }
  if (humores.length >= 7 && humores.filter((h) => h <= 2).length >= 5)
    r.push({ id: 'humor', fato: 'O humor esteve baixo em vários registros das últimas duas semanas.', sugestao: 'Considere reduzir a carga desta semana e conversar com um profissional de saúde.', acao: modoDa(d, segunda) === 'minima' ? undefined : 'minima' });
  return r;
}

/** Próxima ação sugerida quando o dia está livre: a da primeira âncora ativa. */
export const proximaAcao = (d: Dados) => {
  const ativas = metas(d).filter((m) => m.status === 'ativa' && m.proxima?.trim());
  return ativas.find((m) => m.ancora) ?? ativas[0] ?? null;
};

/* Finanças do mês */
export const MESES = Array.from({ length: 12 }, (_, i) => `${ANO}-${String(i + 1).padStart(2, '0')}`);
const CAMPOS_FIN = ['renda', 'fixos', 'cartao', 'outros', 'reserva'] as const;
/** null quando o mês não tem nenhum lançamento, para não parecer um mês de valores zerados. */
export function resumoMes(d: Dados, mes: string) {
  const f = valor<Fin>(d, `fin-${mes}`, {});
  const tem = (c: string) => f[c] != null && f[c] !== '';
  if (!CAMPOS_FIN.some(tem)) return null;
  const [renda, fixos, cartao, outros, guardado] = CAMPOS_FIN.map((c) => numero(f[c]));
  const saidas = fixos + cartao + outros;
  const teto = tetoDoMes(d, mes);
  return { renda, saidas, guardado, sobra: renda - saidas - guardado, cartao, teto, folga: teto > 0 && tem('cartao') ? teto - cartao : null };
}
export const reservaAte = (d: Dados, mes: string) =>
  numero(cfg(d).reservaIni) + MESES.filter((m) => m <= mes).reduce((s, m) => s + numero(valor<Fin>(d, `fin-${m}`, {}).reserva), 0);

/* Fila de compras */
const HORA = 3600000;
export const liberaEm = (c: Compra) => numero(c.t) + (numero(c.valor) <= 500 ? 48 : 7 * 24) * HORA;
export const podeComprar = (c: Compra, agora: number) => agora >= liberaEm(c);
export const valorDesistido = (l: Compra[]) => l.filter((c) => c.res === 'Desisti').reduce((s, c) => s + numero(c.valor), 0);

/* Estudos */
export const horasDaSemana = (d: Dados, segunda: Dia) => {
  const fim = somarDias(segunda, 6);
  return sessoes(d).filter((s) => s.data >= segunda && s.data <= fim).reduce((t, s) => t + numero(s.min), 0) / 60;
};
export function acertoPorDisciplina(d: Dados) {
  const g = new Map<string, { nome: string; q: number; a: number }>();
  for (const s of sessoes(d)) {
    const nome = String(s.d ?? '').trim() || 'Sem disciplina', q = numero(s.q);
    if (q <= 0) continue;
    const k = nome.toLocaleLowerCase('pt-BR'), x = g.get(k) ?? { nome, q: 0, a: 0 };
    x.q += q; x.a += Math.min(q, numero(s.a));
    g.set(k, x);
  }
  return [...g.values()].map((x) => ({ ...x, taxa: x.a / x.q })).sort((a, b) => a.taxa - b.taxa || b.q - a.q);
}
