import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataLonga, diasDaSemana, diaValido, INICIAIS, intervaloSemana, mesDe, nomeMes, segundaDe, somarDias, somarMeses, type Dia } from '../../../src/nucleo/datas';
import { useHoje } from '../../../src/ui/hoje';
import { Marcador, Segmentos } from '../../../src/ui/pecas';
import { AREAS, daArea, type Area } from '../conteudo';
import { FILMES } from '../conteudo/cinema';
import { MESES } from '../conteudo/programa';
import { alternar, duracao, ocorrencias, pendentes, reagendar, type Ocorrencia } from '../nucleo/agenda';
import { useEstado, salvar } from '../nucleo/loja';
import { mesDoDia, mesPessoal } from '../nucleo/recomendar';
import { novoId, todos, um, type Tarefa } from '../nucleo/tipos';
import { Topo, enviar } from '../ui/comum';
import { guardar, TarefaFolha } from './TarefaFolha';

type Visao = 'dia' | 'semana' | 'mes' | 'pendentes' | 'concluidas';
const VISOES: [Visao, string][] = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']];
export function Jornada({ visao, arg }: { visao: string; arg: string }) {
  const hoje = useHoje(), e = useEstado(), ts = todos(e, 'tarefa');
  const v: Visao = (['dia', 'semana', 'mes', 'pendentes', 'concluidas'] as string[]).includes(visao) ? (visao as Visao) : 'semana';
  const ref: Dia = diaValido(arg) ? arg : hoje;
  const [folha, setFolha] = useState<{ t?: Tarefa; dia: Dia } | null>(null);
  const vai = (nv: string, d: Dia) => enviar(`/jornada/${nv}/${d}`);
  const pend = pendentes(ts, hoje), seg = segundaDe(ref);
  // Funções, e não componentes: criados aqui, seriam remontados a cada gravação.
  const linha = (o: Ocorrencia, comData?: boolean) => (
    <li key={o.tarefa.id + o.dia} className={o.feita ? 'feita' : undefined}>
      <Marcador redondo marcado={o.feita} rotulo={`Concluir ${o.tarefa.titulo}`} onClick={() => void salvar('tarefa', o.tarefa.id, alternar(o.tarefa, o.dia))} />
      <button type="button" className="linha-corpo" onClick={() => setFolha({ t: o.tarefa, dia: o.dia })}><strong>{o.tarefa.titulo}</strong><span className="legenda">{comData && `${dataLonga(o.dia)}. `}{o.tarefa.hora && `${o.tarefa.hora}, `}{duracao(o.tarefa.min)}</span></button>
      {comData && !o.feita && <span className="linha-acoes"><button type="button" className="botao mini" onClick={() => { void guardar(reagendar(o.tarefa, o.dia, hoje, novoId())); avisar('Trazida para hoje.'); }}>Para hoje</button>
        <button type="button" className="botao mini" onClick={() => { void guardar([{ ...o.tarefa, puladas: [...o.tarefa.puladas, o.dia] }]); avisar('Tudo bem deixar passar.', () => void guardar([o.tarefa])); }}>Deixar passar</button></span>}
    </li>
  );
  const umDia = (d: Dia) => { const os = ocorrencias(ts, d, d); return (
    <section key={d} className={`dia${d === hoje ? ' e-hoje' : ''}`}><div className="secao-topo"><h2>{dataLonga(d)}{d === hoje && <small>{' '}hoje</small>}</h2><button type="button" className="icone" aria-label={`Nova atividade em ${dataLonga(d)}`} onClick={() => setFolha({ dia: d })}><Plus /></button></div>
      {os.length ? <ul className="linhas">{os.map((o) => linha(o))}</ul> : <p className="legenda">Livre</p>}</section>
  ); };
  const passo = (n: number) => vai(v, v === 'dia' ? somarDias(ref, n) : v === 'semana' ? somarDias(ref, 7 * n) : `${somarMeses(mesDe(ref), n)}-01`);
  const nome = v === 'dia' ? dataLonga(ref) : v === 'semana' ? intervaloSemana(seg) : nomeMes(mesDe(ref));
  const nMes = mesDoDia(v === 'semana' ? somarDias(seg, 3) : ref), tema = mesPessoal(nMes, um(e, 'mes', String(nMes)));
  const calendario = v === 'dia' || v === 'semana' || v === 'mes';
  return (
    <div className="conteudo">
      <Topo titulo="Minha jornada" />
      <Segmentos rotulo="Visão do calendário" valor={v as string} opcoes={VISOES as [string, string][]} mudar={(x) => vai(x, ref)} />
      <div className="atalhos"><a href={`#/jornada/pendentes/${ref}`} aria-current={v === 'pendentes' || undefined}>Pendentes{pend.length > 0 && ` (${pend.length})`}</a><a href={`#/jornada/concluidas/${ref}`} aria-current={v === 'concluidas' || undefined}>Concluídas</a>{ref !== hoje && calendario && <a href={`#/jornada/${v}/${hoje}`}>Hoje</a>}</div>
      {calendario && <>
        <div className="navegar"><button type="button" className="icone" aria-label="Anterior" onClick={() => passo(-1)}><ChevronLeft /></button><p aria-live="polite"><strong>{nome}</strong></p><button type="button" className="icone" aria-label="Seguinte" onClick={() => passo(1)}><ChevronRight /></button></div>
        <p className="tema-linha"><a href={`#/mes/${nMes}`}>{tema.nome}: <em>{tema.tema}</em></a></p>
      </>}
      {v === 'dia' && umDia(ref)}
      {v === 'semana' && diasDaSemana(seg).map(umDia)}
      {v === 'mes' && <VistaMes ts={ts} refer={ref} hoje={hoje} escolher={(d) => vai('mes', d)}>{umDia(ref)}</VistaMes>}
      {v === 'pendentes' && <section><p>Aqui aparece só o que ficou das duas últimas semanas. O que é mais antigo passa sem cobrança.</p>{pend.length ? <ul className="linhas">{pend.map((o) => linha(o, true))}</ul> : <p className="vazio">Nada pendente.</p>}</section>}
      {v === 'concluidas' && <Concluidas ts={ts} linha={(o) => linha(o, true)} />}
      {calendario && <button type="button" className="botao largo" onClick={() => setFolha({ dia: v === 'semana' && segundaDe(hoje) === seg ? hoje : v === 'semana' ? seg : ref })}><Plus aria-hidden="true" />Nova atividade</button>}
      <Progresso />
      <section aria-labelledby="t-ano"><div className="secao-topo"><h2 id="t-ano">O ano em doze temas</h2></div><ol className="doze">{MESES.map((x) => { const p = mesPessoal(x.n, um(e, 'mes', String(x.n))); return <li key={x.n} className={x.n === mesDoDia(hoje) ? 'hoje' : undefined}><a href={`#/mes/${x.n}`}><span>{x.nome}</span>{p.tema}</a></li>; })}</ol></section>
      {folha && <TarefaFolha key={folha.dia + (folha.t?.id ?? '')} tarefa={folha.t} dia={folha.dia} onFechar={() => setFolha(null)} />}
    </div>
  );
}
function VistaMes({ ts, refer, hoje, escolher, children }: { ts: Tarefa[]; refer: Dia; hoje: Dia; escolher: (d: Dia) => void; children: React.ReactNode }) {
  const mes = mesDe(refer), ini = segundaDe(`${mes}-01`), dias = Array.from({ length: 42 }, (_, i) => somarDias(ini, i)).filter((d, i) => i < 35 || mesDe(segundaDe(d)) === mes);
  const os = ocorrencias(ts, dias[0], dias[dias.length - 1]);
  return <><div className="mes">{INICIAIS.map((x, i) => <span key={i} className="mes-inicial" aria-hidden="true">{x}</span>)}{dias.map((d) => { const l = os.filter((o) => o.dia === d); return (
    <button type="button" key={d} className={`mes-dia${mesDe(d) !== mes ? ' fora' : ''}${d === hoje ? ' e-hoje' : ''}`} aria-pressed={d === refer} aria-label={`${dataLonga(d)}, ${l.length === 1 ? '1 atividade' : `${l.length} atividades`}`} onClick={() => escolher(d)}>{Number(d.slice(8))}<span className="pontos">{l.slice(0, 3).map((o) => <i key={o.tarefa.id} className={o.feita ? 'cheio' : ''} />)}</span></button>); })}</div>{children}</>;
}
function Concluidas({ ts, linha }: { ts: Tarefa[]; linha: (o: Ocorrencia) => React.ReactNode }) {
  const [max, setMax] = useState(20);
  const os = ts.flatMap((t) => t.feitas.map((dia) => ({ tarefa: t, dia, feita: true }))).sort((a, b) => b.dia.localeCompare(a.dia));
  if (!os.length) return <p className="vazio">O que você concluir aparecerá aqui.</p>;
  return <section><ul className="linhas">{os.slice(0, max).map((o) => linha(o))}</ul>{os.length > max && <button type="button" className="botao claro" onClick={() => setMax(max + 20)}>Mostrar mais antigas</button>}</section>;
}
function Progresso() {
  const ids = new Set(todos(useEstado(), 'estudo').map((x) => x.id));
  const l = (Object.keys(AREAS) as Area[]).map((a) => { const t = a === 'cinema' ? FILMES.map((f) => `cinema:${f.id}`) : daArea(a).map((v) => v.id); return { a, feito: t.filter((i) => ids.has(i)).length, total: t.length }; });
  return <section aria-labelledby="t-prog"><div className="secao-topo"><h2 id="t-prog">Seu repertório</h2></div><ul className="barras">{l.map((x) => <li key={x.a}><a href={`#/explorar/${x.a}`}>{AREAS[x.a].curto}</a><span className="trilho" aria-hidden="true"><i style={{ width: `${(x.feito / x.total) * 100}%` }} /></span><span>{x.feito} de {x.total}</span></li>)}</ul></section>;
}
