import { ArrowRight, Settings } from 'lucide-react';
import { deDate, dataLonga, diasDaSemana, nomeDiaSemana, paraDate, segundaDe } from '../../../src/nucleo/datas';
import { useHoje } from '../../../src/ui/hoje';
import { AREAS } from '../conteudo';
import { obrasDe } from '../conteudo/obras';
import { DESAFIOS_DIA, EPIGRAFES, OFFLINE } from '../conteudo/programa';
import { duracao, ocorrencias, proxima, SEMANA_PADRAO } from '../nucleo/agenda';
import { comecar } from '../nucleo/foco';
import { diasDeCuriosidade } from '../nucleo/indicadores';
import { useEstado } from '../nucleo/loja';
import { descobertaDoDia, doDia, mesDoDia, mesPessoal, proximoDaArea, sugestoes } from '../nucleo/recomendar';
import { perfil, todos, um } from '../nucleo/tipos';
import { Capa, Cartao, Credito } from '../ui/comum';
import { item } from '../conteudo';

export function saudacao(h: number) { return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
export function Home() {
  const e = useEstado(), hoje = useHoje(), p = perfil(e)!;
  const agora = new Date(), hora = agora.toTimeString().slice(0, 5);
  const ts = todos(e, 'tarefa'), est = todos(e, 'estudo');
  const n = mesDoDia(hoje), mes = mesPessoal(n, um(e, 'mes', String(n)));
  const d = descobertaDoDia(hoje, est, p.interesses);
  const deHoje = ocorrencias(ts, hoje, hoje), compromisso = deHoje.find((o) => !o.feita);
  const prox = compromisso ?? proxima(ts, hoje, deDate(agora) === hoje ? hora : '00:00');
  const assunto = prox && (prox.tarefa.item ? item(prox.tarefa.item) : proximoDaArea(prox.tarefa.area, est, mes));
  const curiosos = diasDeCuriosidade(e), semana = diasDaSemana(segundaDe(hoje));
  const daSemana = ocorrencias(ts, semana[0], semana[6]), feitas = daSemana.filter((o) => o.feita).length;
  const rec = sugestoes(est, p.interesses, 2), off = doDia(OFFLINE, hoje);
  const credito = obrasDe(d.id)[0], artista = item(mes.artista);
  return (
    <div className="conteudo home">
      <header className="cabeca">
        <p className="cabeca-data">{dataLonga(hoje)}</p>
        <a className="icone" href="#/ajustes" aria-label="Ajustes"><Settings /></a>
        <h1>{saudacao(agora.getHours())}{p.nome && <>, <em>{p.nome}</em></>}.</h1>
        <p className="epigrafe">{EPIGRAFES[0]}</p>
      </header>

      <section className="descoberta" aria-labelledby="t-desc">
        <figure><a href={`#${d.rota}`} tabIndex={-1} aria-hidden="true"><Capa item={d} prioridade /></a>{credito && <Credito o={credito} />}</figure>
        <div>
          <p className="chapeu">Sua descoberta de hoje</p>
          <h2 id="t-desc"><a href={`#${d.rota}`}>{d.titulo}</a></h2>
          <p className="abertura">{d.sub}.</p>
          <p className="legenda">{AREAS[d.area].nome} · {d.min} min</p>
        </div>
      </section>

      <section className="compromisso" aria-labelledby="t-comp">
        <p className="chapeu">{compromisso ? 'Seu compromisso de hoje' : 'Próximo compromisso'}</p>
        {prox ? <>
          <h2 id="t-comp">{prox.tarefa.titulo}</h2>
          <p>{!compromisso && `${nomeDiaSemana(prox.dia)}, `}{prox.tarefa.hora && `${prox.tarefa.hora}, `}{duracao(prox.tarefa.min)}.{assunto && <> Sugestão: <a href={`#${assunto.rota}`}>{assunto.titulo}</a>.</>}</p>
          <button type="button" className="botao sobre" onClick={() => comecar({ modo: 'estudo', min: prox.tarefa.min, titulo: assunto?.titulo ?? prox.tarefa.titulo, item: assunto?.id, tarefa: prox.tarefa.id, dia: prox.dia })}>Começar minha descoberta<ArrowRight aria-hidden="true" /></button>
        </> : <><h2 id="t-comp">Dia livre</h2><p>Nada marcado. Descanso também faz parte do plano.</p></>}
        {deHoje.length > 0 && !compromisso && <p>O que estava marcado para hoje já foi feito.</p>}
      </section>

      <section aria-labelledby="t-sem">
        <div className="secao-topo"><h2 id="t-sem">Sua semana</h2><a href="#/jornada">Abrir a jornada</a></div>
        <ol className="semana-pontos">{semana.map((x) => <li key={x} className={x === hoje ? 'hoje' : undefined}><span aria-hidden="true">{nomeDiaSemana(x).slice(0, 3)}</span><i className={curiosos.has(x) ? 'cheio' : ''} role="img" aria-label={`${nomeDiaSemana(x)}: ${curiosos.has(x) ? 'dia de curiosidade' : x > hoje ? 'ainda por vir' : 'sem registro'}`} /></li>)}</ol>
        <p>{daSemana.length ? `${feitas} de ${daSemana.length} atividades concluídas.` : 'Nenhuma atividade marcada nesta semana.'} O tema de hoje é {SEMANA_PADRAO[paraDate(hoje).getDay()].titulo.toLowerCase()}.</p>
      </section>

      <section className="tema-mes" aria-labelledby="t-mes">
        {artista && <Capa item={artista} />}
        <div><p className="chapeu">{mes.nome}</p><h2 id="t-mes"><a href={`#/mes/${n}`}>{mes.tema}</a></h2>
          <p>{[mes.artista, mes.movimento, mes.filosofo].map((x) => item(x)?.titulo).filter(Boolean).join(', ')}.</p></div>
      </section>

      {rec.length > 0 && <section aria-labelledby="t-rec"><div className="secao-topo"><h2 id="t-rec">A partir do que você estudou</h2></div><div className="lista-cartoes">{rec.map((s) => <Cartao key={s.item.id} item={s.item} motivo={s.motivo} />)}</div></section>}

      <section className="fora" aria-labelledby="t-fora">
        <p className="chapeu">Fora da tela</p>
        <h2 id="t-fora">{off[0]}</h2>
        <p>Pequena missão do dia: {doDia(DESAFIOS_DIA, hoje).toLowerCase()}</p>
        <a className="botao claro" href="#/menosfeed">Viver o momento</a>
      </section>
      <p className="fim">{doDia(EPIGRAFES.slice(1), hoje)}<br />Fim da edição de hoje. <em>Pode fechar o aplicativo.</em></p>
    </div>
  );
}
