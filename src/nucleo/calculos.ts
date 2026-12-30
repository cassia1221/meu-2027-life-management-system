import { ANO, SEMANAS, deDate, difDias, diasDaSemana, fimDoTrimestre, mesDe, nomeMes, paraDate, segundaDe, somarDias, somarMeses, trimestreDe, type Dia } from './datas';
import {
  LIMITE, PISO_RENDA, PREPARO, carreira, cfg, ehMinima, emReais, habitos, ligado, metas, numero, plural, semanaDe, sessoes, tarefas, valor,
  type Compra, type Dados, type Habito, type Meta, type Tarefa, type VersaoHabito,
} from './tipos';

const razao = (a: number, b: number) => (b > 0 ? Math.min(1, Math.max(0, a / b)) : 0);
const media = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const soma = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
type Registro = Record<string, unknown>;

/* Hábitos */
export function versaoNaSemana(h: Habito, segunda: Dia): VersaoHabito | null {
  if (!h.hist?.length) return { de: '', alvo: h.alvo, min: h.min, off: h.off };
  return h.hist.filter((v) => v.de <= segunda).sort((a, b) => b.de.localeCompare(a.de))[0] ?? null;
}
export function habitosNaSemana(d: Dados, segunda: Dia) {
  return habitos(d).flatMap((h) => {
    const v = versaoNaSemana(h, segunda);
    if (!v || ligado(v.off)) return [];
    const alvo = Math.max(1, numero(v.alvo));
    return [{ h, alvo, piso: Math.min(alvo, Math.max(1, numero(v.min))) }];
  });
}
export function marcado(d: Dados, id: string, dia: Dia): boolean {
  const mes = valor<Registro>(d, `hab-${mesDe(dia)}`, {});
  const dias = Object.hasOwn(mes, id) ? mes[id] : null;
  return Array.isArray(dias) && dias.includes(Number(dia.slice(8)));
}
export const diasFeitos = (d: Dados, id: string, segunda: Dia) => diasDaSemana(segunda).filter((x) => marcado(d, id, x)).length;

/* Semana */
const naSemana = (dia: unknown, segunda: Dia) => typeof dia === 'string' && dia >= segunda && dia <= somarDias(segunda, 6);
export const tarefasNaSemana = (d: Dados, segunda: Dia) => tarefas(d).filter((t) => !ligado(t.evento) && naSemana(t.data, segunda));

/** null é semana sem registro: aparece vazia e fica fora das médias. */
export function execucao(d: Dados, segunda: Dia): number | null {
  const hs = habitosNaSemana(d, segunda).map((x) => ({ ...x, n: diasFeitos(d, x.h.id, segunda) }));
  const ts = tarefasNaSemana(d, segunda);
  const feitas = ts.filter((t) => t.feito).length;
  const minima = ehMinima(d, segunda);
  // Na semana mínima as tarefas ficam de fora: cumprir o piso vale 100%.
  const contaTarefas = ts.length > 0 && (!minima || !hs.length);
  if (!hs.some((x) => x.n) && !(contaTarefas && feitas)) return null;
  const dasTarefas = razao(feitas, ts.length);
  if (!hs.length) return dasTarefas;
  const dosHabitos = media(hs.map((x) => razao(x.n, minima ? x.piso : x.alvo)));
  return contaTarefas ? 0.7 * dosHabitos + 0.3 * dasTarefas : dosHabitos;
}
const encerradas = (hoje: Dia) => SEMANAS.filter((s) => somarDias(s, 6) < hoje);
const encerradasComRegistro = (d: Dados, hoje: Dia) => encerradas(hoje).filter((s) => execucao(d, s) !== null);
export function consistencia(d: Dados, hoje: Dia): number | null {
  const xs = encerradasComRegistro(d, hoje).slice(-4).map((s) => execucao(d, s)!);
  return xs.length ? media(xs) : null;
}
export const revisaoSemanalFeita = (d: Dados, segunda: Dia) => {
  const s = semanaDe(d, segunda);
  return [s.fiz, s.travou, s.proxima].some((x) => !!x?.trim());
};
const estudou = (d: Dados, segunda: Dia) => sessoes(d).some((s) => naSemana(s.data, segunda) && numero(s.min) > 0);
const diaFeita = (t: Tarefa) => (t.em ? deDate(new Date(t.em)) : t.data);
const temRegistro = (d: Dados, s: Dia) =>
  execucao(d, s) !== null || revisaoSemanalFeita(d, s) || estudou(d, s) || acaoDeCarreira(d, s) || tarefas(d).some((t) => t.feito && naSemana(diaFeita(t), s));

/* Carreira */
export const realizados = (d: Dados) => (carreira(d).contatos ?? []).filter((c) => c.situacao !== 'a fazer');
export const acaoDeCarreira = (d: Dados, segunda: Dia) =>
  tarefas(d).some((t) => t.feito && t.pilar === 'carreira' && !ligado(t.evento) && naSemana(diaFeita(t), segunda))
  || realizados(d).some((c) => naSemana(c.data, segunda));
export const sinalDeVaga = (d: Dados) =>
  (carreira(d).contatos ?? []).some((c) => ['vaga aberta', 'entrevista', 'proposta'].includes(c.situacao)) || !!carreira(d).propostas?.length;
export const PONTO_DE_VIRADA = '2027-06-30', DECISAO = '2027-08-31', FIM_DO_ANO = '2027-12-31';
export const fimResidencia = (d: Dados): Dia => carreira(d).fimResidencia || '2027-09-30';
/** Nunca antes de 01/10/2027, e depois disso se a residência for prorrogada. */
export const podeContratar = (d: Dados, hoje: Dia) => hoje >= '2027-10-01' && hoje > fimResidencia(d);
export const metaDeCarreira = (d: Dados) => {
  const l = metas(d).filter((m) => m.pilar === 'carreira' && m.status !== 'abandonada');
  return l.find((m) => m.status === 'ativa' && m.ancora) ?? l.find((m) => m.status === 'ativa') ?? l[0] ?? null;
};
const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
export const diaDoBloco = (d: Dados, dia: Dia) =>
  DIAS[paraDate(dia).getDay()] === (carreira(d).blocoDia || 'sexta').normalize('NFD').replace(/[\u0300-\u036f]|-feira/g, '').toLowerCase() && SEMANAS.includes(segundaDe(dia));
export const horaDoBloco = (d: Dados) => carreira(d).blocoHora || '08:30';
export function paz(d: Dados, hoje: Dia) {
  const r = SEMANAS.filter((s) => s <= hoje).map((s) => semanaDe(d, s).semExtra).filter((x) => x === 'sim' || x === 'nao').slice(-4);
  return { livres: r.filter((x) => x === 'sim').length, respondidas: r.length };
}

/* Finanças */
const doAno = (d: Dados, prefixo: string) => Object.keys(d).filter((k) => k.startsWith(prefixo + ANO)).sort();
export const reservaAcumulada = (d: Dados) => numero(cfg(d).reservaIni) + soma(doAno(d, 'fin-').map((k) => numero(valor<Registro>(d, k, {}).reserva)));
export const saidas = (f: Registro) => numero(f.fixos) + numero(f.cartao) + numero(f.outros);
export function despesaMedia(d: Dados): number | null {
  const xs = doAno(d, 'fin-').map((k) => saidas(valor<Registro>(d, k, {}))).filter((x) => x > 0);
  return xs.length ? media(xs) : null;
}
export function mesesCobertos(d: Dados): number | null {
  const m = despesaMedia(d);
  return m ? reservaAcumulada(d) / m : null;
}
export const tetoDoMes = (d: Dados, mes: string) =>
  numero(valor<Registro>(d, `fin-${mes}`, {}).teto) || numero(cfg(d).tetos?.[String(trimestreDe(mes + '-01'))]);

export const MESES = Array.from({ length: 12 }, (_, i) => somarMeses(`${ANO}-01`, i));
const LANCAMENTOS = ['renda', 'fixos', 'cartao', 'outros', 'reserva'];
/** null quando o mês não tem lançamento: ele aparece vazio, e não zerado. */
export function mesFinanceiro(d: Dados, mes: string) {
  const f = valor<Registro>(d, `fin-${mes}`, {});
  if (!LANCAMENTOS.some((c) => f[c] != null && f[c] !== '')) return null;
  const teto = tetoDoMes(d, mes), renda = numero(f.renda), gasto = saidas(f), guardado = numero(f.reserva);
  return { renda, saidas: gasto, guardado, sobra: renda - gasto - guardado, folga: teto > 0 ? teto - numero(f.cartao) : null };
}
/** Compras: até R$ 500,00, 48 horas; acima disso, 7 dias. */
export const liberaEm = (c: Compra) => numero(c.t) + (numero(c.valor) <= 500 ? 2 : 7) * 86400000;
export const valorDesistido = (l: Compra[]) => soma(l.filter((c) => c.res === 'Desisti').map((c) => numero(c.valor)));

/* Estudos */
export const horasDaSemana = (d: Dados, segunda: Dia) => soma(sessoes(d).filter((s) => naSemana(s.data, segunda)).map((s) => numero(s.min))) / 60;
export function totalDeEstudos(d: Dados) {
  const l = sessoes(d).filter((s) => String(s.data ?? '').startsWith(ANO)), q = soma(l.map((s) => numero(s.q)));
  return { horas: soma(l.map((s) => numero(s.min))) / 60, questoes: q, acerto: q ? soma(l.map((s) => Math.min(numero(s.a), numero(s.q)))) / q : null };
}
/** A disciplina mais fraca vem primeiro. */
export function porDisciplina(d: Dados) {
  const g = new Map<string, { nome: string; q: number; a: number }>();
  for (const s of sessoes(d)) {
    const nome = s.d?.trim() || 'Sem disciplina', q = numero(s.q), k = nome.toLocaleLowerCase('pt-BR');
    if (q <= 0) continue;
    const x = g.get(k) ?? { nome, q: 0, a: 0 };
    g.set(k, { ...x, q: x.q + q, a: x.a + Math.min(q, numero(s.a)) });
  }
  return [...g.values()].map((x) => ({ ...x, taxa: x.a / x.q })).sort((x, y) => x.taxa - y.taxa || y.q - x.q);
}

/* Metas */
export const etapas = (m: Meta) => (Array.isArray(m.trims) ? m.trims : []);
export const revisaoMensalFeita = (d: Dados, mes: string) =>
  Object.values(valor<Registro>(d, `revm-${mes}`, {})).some((x) => typeof x === 'string' && x.trim() !== '');
export function valorAtual(d: Dados, m: Meta): number {
  const s = () => sessoes(d).filter((x) => String(x.data ?? '').startsWith(ANO));
  switch (m.fonte) {
    case 'reserva': return reservaAcumulada(d);
    case 'horas': return soma(s().map((x) => numero(x.min))) / 60;
    case 'questoes': return soma(s().map((x) => numero(x.q)));
    case 'revisoes': return doAno(d, 'revm-').filter((k) => revisaoMensalFeita(d, k.slice(5))).length;
    default: return numero(m.atual);
  }
}
export const progresso = (d: Dados, m: Meta) =>
  m.tipo === 'etapas' ? razao(etapas(m).filter((t) => t.feito).length, etapas(m).length) : razao(valorAtual(d, m), numero(m.alvo));
const encerrou = (q: number, hoje: Dia) => fimDoTrimestre(q) < hoje;
const decorrido = (m: Meta, hoje: Dia) => (m.inicio && m.prazo > m.inicio ? razao(difDias(m.inicio, hoje), difDias(m.inicio, m.prazo)) : 0);
export const pontoEsperado = (m: Meta, hoje: Dia) =>
  m.tipo === 'etapas' ? razao(etapas(m).filter((t) => encerrou(t.q, hoje)).length, etapas(m).length) : decorrido(m, hoje);
/** Meta ativa já concluída não ocupa vaga no limite. */
export const emAndamento = (d: Dados) => metas(d).filter((m) => m.status === 'ativa' && progresso(d, m) < 1);

/** Situação de cada pilar. Só metas pausadas: "em pausa", nunca 0%. */
export function pilar(d: Dados, id: string, hoje: Dia): { tipo: 'ativo'; valor: number; esperado: number } | { tipo: 'pausa' | 'vazio' } {
  const l = metas(d).filter((m) => m.pilar === id), ativas = l.filter((m) => m.status === 'ativa');
  if (ativas.length) return { tipo: 'ativo', valor: media(ativas.map((m) => progresso(d, m))), esperado: media(ativas.map((m) => pontoEsperado(m, hoje))) };
  return { tipo: l.some((m) => m.status === 'pausada') ? 'pausa' : 'vazio' };
}

/* Limites: devolvem as opções de pausa quando não há vaga. */
export function conflitoMeta(d: Dados, m: Meta): { motivo: string; opcoes: Meta[] } | null {
  if (m.status !== 'ativa') return null;
  const outras = emAndamento(d).filter((x) => x.id !== m.id), ancoras = outras.filter((x) => x.ancora);
  if (m.ancora && ancoras.length >= LIMITE.ancoras) return { motivo: `Já há ${LIMITE.ancoras} âncoras ativas. Para esta entrar como âncora, escolha qual será pausada.`, opcoes: ancoras };
  if (outras.length >= LIMITE.metas) return { motivo: `Já há ${LIMITE.metas} metas ativas. Para esta entrar, escolha qual será pausada.`, opcoes: outras };
  return null;
}
export function conflitoHabito(d: Dados, h: Pick<Habito, 'id' | 'off'>): { motivo: string; opcoes: Habito[] } | null {
  if (ligado(h.off)) return null;
  const outros = habitos(d).filter((x) => x.id !== h.id && !ligado(x.off));
  return outros.length >= LIMITE.habitos ? { motivo: `Já há ${LIMITE.habitos} hábitos ativos. Para este entrar, escolha qual ficará em espera.`, opcoes: outros } : null;
}
export const abertasNoDia = (d: Dados, dia: Dia) => tarefas(d).filter((t) => t.data === dia && !t.feito && !ligado(t.evento)).length;

/* Atrasado: só metas ativas, tarefas vencidas e abertas. */
export type Atraso = { id: string; texto: string; detalhe: string; data: Dia; tarefa?: Tarefa; meta?: Meta; q?: number };
export const tarefaVencida = (t: Tarefa, hoje: Dia) => !t.feito && !ligado(t.evento) && !!t.data && t.data < hoje;
export function atrasos(d: Dados, hoje: Dia): Atraso[] {
  const r: Atraso[] = tarefas(d).filter((t) => tarefaVencida(t, hoje)).map((t) => ({ id: t.id, texto: t.texto, detalhe: 'Tarefa', data: t.data, tarefa: t }));
  for (const m of metas(d)) {
    if (m.status !== 'ativa') continue;
    for (const t of etapas(m)) if (!t.feito && encerrou(t.q, hoje)) r.push({ id: `${m.id}-${t.q}`, texto: t.texto, detalhe: `Etapa do ${t.q}º trimestre`, data: fimDoTrimestre(t.q), meta: m, q: t.q });
    if (m.prazo && m.prazo < hoje && progresso(d, m) < 1) r.push({ id: `p-${m.id}`, texto: m.titulo, detalhe: 'Prazo da meta', data: m.prazo, meta: m });
  }
  return r.sort((a, b) => a.data.localeCompare(b.data));
}

/* Precisa ser corrigido: os dez alertas na ordem de importância, no máximo três. */
export type Correcao = { regra: number; fato: string; sugestao: string; ir?: string; minima?: boolean };
export function todasCorrecoes(d: Dados, hoje: Dia): Correcao[] {
  const r: Correcao[] = [];
  const seg = segundaDe(hoje), duas = encerradas(hoje).slice(-2);
  const minima = !ehMinima(d, seg) && SEMANAS.includes(seg);
  const temPlano = habitos(d).length > 0 || tarefas(d).length > 0 || metas(d).length > 0;

  if (temPlano && duas.length === 2 && duas.every((s) => !temRegistro(d, s)))
    r.push({ regra: 1, fato: 'Duas semanas sem registro', sugestao: 'Use a semana mínima, com uma única ação de 30 minutos.', minima });

  const humores = Array.from({ length: 14 }, (_, i) => somarDias(hoje, -i))
    .map((x) => numero(valor<Record<string, Registro>>(d, `sau-${mesDe(x)}`, {})[x.slice(8)]?.humor)).filter((x) => x > 0);
  if (humores.length >= 7 && humores.filter((x) => x <= 2).length >= 5)
    r.push({ regra: 2, fato: 'O humor esteve baixo em vários registros recentes', sugestao: 'Considere reduzir a carga da semana e conversar com um profissional de saúde.', minima });

  if (duas.length === 2 && duas.every((s) => estudou(d, s) && !acaoDeCarreira(d, s)))
    r.push({ regra: 3, fato: 'Duas semanas com estudo e sem ação de carreira', sugestao: 'Marque uma conversa ou uma candidatura para esta semana.', ir: '/carreira' });

  const mc = metaDeCarreira(d);
  if (hoje >= PONTO_DE_VIRADA && mc?.status === 'ativa' && !carreira(d).caminho && !sinalDeVaga(d) && PREPARO.some(([id]) => !carreira(d).preparo?.includes(id)))
    r.push({ regra: 4, fato: 'Ponto de virada sem vaga à vista', sugestao: 'Priorize a preparação do plano B.', ir: '/carreira' });

  const ativas = emAndamento(d);
  for (const m of ativas) if (!m.proxima?.trim())
    r.push({ regra: 5, fato: `Sem próxima ação: ${m.titulo}`, sugestao: 'Escreva um passo que caiba em até 60 minutos.', ir: `/metas/${m.id}` });

  for (const mes of [mesDe(hoje), somarMeses(mesDe(hoje), -1)]) {
    const teto = tetoDoMes(d, mes), excesso = numero(valor<Registro>(d, `fin-${mes}`, {}).cartao) - teto;
    if (teto > 0 && excesso > 0) r.push({ regra: 6, fato: `Fatura de ${nomeMes(mes).toLowerCase()} ${emReais(excesso)} acima do teto`, sugestao: 'Coloque a próxima compra não essencial na fila de espera.', ir: `/financas/${mes}` });
  }
  for (const m of ativas) if (m.tipo === 'numero') {
    const e = decorrido(m, hoje);
    if (e >= 0.12 && progresso(d, m) < 0.6 * e) r.push({ regra: 7, fato: `Abaixo do ritmo: ${m.titulo}`, sugestao: 'Reduza o alvo ou fixe um horário nesta semana.', ir: `/metas/${m.id}` });
  }
  const tres = encerradasComRegistro(d, hoje).slice(-3);
  if (tres.length === 3) for (const { h } of habitosNaSemana(d, seg)) {
    const abaixo = tres.every((s) => { const x = habitosNaSemana(d, s).find((y) => y.h.id === h.id); return x && diasFeitos(d, h.id, s) < x.piso; });
    if (abaixo) r.push({ regra: 8, fato: `Três semanas abaixo do piso: ${h.nome}`, sugestao: 'Reduza o alvo e o piso deste hábito.', ir: '/habitos' });
  }
  const abertas = abertasNoDia(d, hoje);
  if (abertas > LIMITE.tarefas) r.push({ regra: 9, fato: `${abertas} tarefas abertas hoje`, sugestao: 'Escolha três e mude a data das outras.', ir: '/agenda/semana' });
  const anterior = somarMeses(mesDe(hoje), -1);
  if (temPlano && anterior.startsWith(ANO) && !revisaoMensalFeita(d, anterior)) r.push({ regra: 10, fato: `Revisão de ${nomeMes(anterior).toLowerCase()} em aberto`, sugestao: 'Reserve 20 minutos para fechá-la.' });
  return r;
}
export const correcoes = (d: Dados, hoje: Dia) => todasCorrecoes(d, hoje).slice(0, 3);

/* Próxima ação: o bloco de carreira no dia dele; depois, a primeira tarefa de hoje; depois, a próxima ação das metas, âncoras primeiro. */
export type Proxima = { tipo: 'bloco' | 'meta'; meta: Meta; texto: string } | { tipo: 'tarefa'; tarefa: Tarefa; texto: string };
export function proximaAcao(d: Dados, hoje: Dia): Proxima | null {
  const mc = metaDeCarreira(d);
  if (diaDoBloco(d, hoje) && mc?.status === 'ativa' && mc.proxima?.trim() && !acaoDeCarreira(d, segundaDe(hoje))) return { tipo: 'bloco', meta: mc, texto: mc.proxima };
  const t = tarefas(d).find((x) => x.data === hoje && !x.feito && !ligado(x.evento));
  if (t) return { tipo: 'tarefa', tarefa: t, texto: t.texto };
  const l = emAndamento(d).filter((m) => m.proxima?.trim() && !(m.inicio > hoje && m.inicio > `${ANO}-01-01`));
  const m = l.find((x) => x.ancora) ?? l[0];
  return m ? { tipo: 'meta', meta: m, texto: m.proxima } : null;
}
export const diferencaDoPiso = (liquido: number) => liquido - PISO_RENDA;
export const textoDiferenca = (dif: number, ref: string) => (dif === 0 ? `Igual a ${ref}` : `${emReais(Math.abs(dif))} ${dif < 0 ? 'abaixo' : 'acima'} ${ref}`);
export const textoMeses = (n: number) => plural(Math.floor(n * 10) / 10, 'mês', 'meses');
