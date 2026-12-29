import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarDia, alternarEtapa, mudarSemana, moverTarefa, novoId, salvarTarefa } from '../nucleo/acoes';
import { atrasados, consistencia, correcoes, diasFeitos, execucaoSemana, habitosDaSemana, marcado, pontoEsperado, progresso, proximaAcao, valorAtual, etapas } from '../nucleo/calculos';
import { SEMANAS, dataCompleta, dataCurta, dataLonga, deDate, segundaDe } from '../nucleo/datas';
import { useDados, usePersistencia } from '../nucleo/loja';
import { cfg, deAlvo, emPct, ligado, metas, modoDa, nomePilar, semana, tarefas, valor, type Meta, type Tarefa } from '../nucleo/tipos';
import { Barra, Marcador, Secao, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { ir } from '../ui/rota';
import { FaixaAno } from './FaixaAno';
import { LinhaTarefa } from './LinhaTarefa';
import { TarefaFolha, novaTarefa } from './TarefaFolha';

export function Painel() {
  const d = useDados();
  const hoje = useHoje();
  const persistencia = usePersistencia();
  const [editando, setEditando] = useState<Tarefa | null>(null);
  const [todosAtrasos, setTodosAtrasos] = useState(false);
  const segunda = segundaDe(hoje);
  const n = SEMANAS.indexOf(segunda) + 1;
  const minima = modoDa(d, segunda) === 'minima';
  const foco = semana(d, segunda).foco?.trim();
  const vazio = !Object.keys(d).length;

  const deHoje = tarefas(d).filter((t) => t.data === hoje);
  const abertas = deHoje.filter((t) => !t.feito && !ligado(t.evento));
  const habs = habitosDaSemana(d, segunda);
  const prox = proximaAcao(d);
  const ativas = metas(d).filter((m) => m.status === 'ativa');
  const ancoras = ativas.filter((m) => m.ancora);
  const destaque = ancoras.length ? ancoras : ativas.slice(0, 3);
  const exec = execucaoSemana(d, segunda);
  const cons = consistencia(d, hoje);
  const atr = atrasados(d, hoje);
  const cor = correcoes(d, hoje);

  return (
    <>
      <header className="faixa-topo">
        <div className="topo-linha">
          <h1>{dataLonga(hoje)}</h1>
          {n > 0 && <p>Semana {n} de 53{minima ? ', mínima' : ''}</p>}
        </div>
        <FaixaAno d={d} hoje={hoje} />
      </header>
      <div className="conteudo painel">
        {vazio ? <Inicio /> : (
          <>
            <Secao titulo="Hoje" className="s-hoje" acao={<button type="button" className="icone" aria-label="Nova tarefa para hoje" onClick={() => setEditando(novaTarefa(hoje))}><Plus /></button>}>
              {foco && <p className="foco"><small>Foco da semana</small>{foco}</p>}
              {deHoje.length > 0 && <ul className="lista">{deHoje.map((t) => <LinhaTarefa key={t.id} t={t} onEditar={setEditando} />)}</ul>}
              {!abertas.length && (prox ? <ProximaAcao m={prox} hoje={hoje} nenhuma={!deHoje.length} /> : !deHoje.length && <Vazio>Nenhuma tarefa para hoje.</Vazio>)}
              {habs.length > 0 && (
                <ul className="lista habitos-hoje" aria-label="Hábitos de hoje">
                  {habs.map(({ h, alvo, min }) => {
                    const ref = minima ? min : alvo;
                    return (
                      <li key={h.id} className="linha">
                        <Marcador marcado={marcado(d, h.id, hoje)} onClick={() => alternarDia(h.id, hoje)}>
                          {h.nome}
                          <small>{diasFeitos(d, h.id, segunda)} de {ref} {ref === 1 ? 'dia' : 'dias'}{minima ? ', no piso' : ' na semana'}</small>
                        </Marcador>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!habs.length && <Vazio>Nenhum hábito ativo. <a href="#/habitos">Abrir hábitos</a></Vazio>}
            </Secao>

            <Secao titulo="Onde estou" className="s-estou">
              <dl className="numeros">
                <div><dt>Execução da semana</dt><dd>{exec === null ? <span className="sem">Sem registro</span> : emPct(exec)}</dd></div>
                <div><dt>Consistência</dt><dd>{cons === null ? <span className="sem">Ainda sem dados</span> : emPct(cons)}</dd></div>
              </dl>
              {destaque.length ? (
                <ul className="lista">{destaque.map((m) => <li key={m.id}><LinhaMeta m={m} /></li>)}</ul>
              ) : <Vazio>Nenhuma meta ativa. <a href="#/metas">Criar meta</a></Vazio>}
            </Secao>

            {destaque.length > 0 && (
              <Secao titulo="Onde quero chegar" className="s-chegar">
                <ul className="lista visoes">
                  {[...new Set(destaque.map((m) => m.pilar))].map((p) => (
                    <li key={p}><small>{nomePilar(p)}</small>{cfg(d).visao?.[p]?.trim() || <a href="#/metas">Escrever a visão para dezembro</a>}</li>
                  ))}
                </ul>
              </Secao>
            )}

            <Secao titulo="Atrasado" className="s-atrasado">
              {!atr.length ? <Vazio>Nada atrasado.</Vazio> : (
                <ul className="lista">
                  {(todosAtrasos ? atr : atr.slice(0, 4)).map((a) =>
                    a.tipo === 'tarefa' ? (
                      <LinhaTarefa key={a.id} t={a.tarefa} onEditar={setEditando} detalhe={dataCurta(a.data)}
                        acao={<button type="button" className="botao mini" aria-label={`Trazer para hoje: ${a.texto}`} onClick={() => moverTarefa(a.tarefa, hoje, 'Tarefa trazida para hoje.')}>Hoje</button>} />
                    ) : (
                      <li key={a.tipo + a.id} className="linha">
                        {a.tipo === 'etapa' ? <Marcador redondo marcado={false} rotulo={`Concluir etapa: ${a.texto}`} onClick={() => alternarEtapa(a.meta.id, a.q)} /> : <span className="marcador-vago" />}
                        <a className="linha-texto" href={`#/metas/${a.meta.id}`}>
                          <span>{a.texto}</span><small>{a.tipo === 'etapa' ? `Etapa do ${a.q}º trimestre` : `Prazo em ${dataCompleta(a.data)}`}</small>
                        </a>
                      </li>
                    ))}
                </ul>
              )}
              {atr.length > 4 && !todosAtrasos && <button type="button" className="botao claro" onClick={() => setTodosAtrasos(true)}>Ver todos os {atr.length}</button>}
            </Secao>

            <Secao titulo="Precisa ser corrigido" className="s-corrigir">
              {!cor.length && persistencia !== 'nao' ? <Vazio>Nada a corrigir.</Vazio> : (
                <ul className="lista correcoes">
                  {cor.map((c) => (
                    <li key={c.id}>
                      <p>{c.fato}<small>{c.sugestao}</small></p>
                      {c.acao === 'minima' && <button type="button" className="botao mini" onClick={() => mudarSemana(segunda, { modo: 'minima' })}>Usar mínima</button>}
                      {c.ir && <a className="icone" href={'#' + c.ir} aria-label={`Abrir: ${c.fato}`}><ChevronRight /></a>}
                    </li>
                  ))}
                  {persistencia === 'nao' && (
                    <li><p>O navegador não garantiu guardar os dados.<small>Instale o aplicativo na tela inicial e baixe um backup.</small></p>
                      <a className="icone" href="#/mais" aria-label="Abrir backup"><ChevronRight /></a></li>
                  )}
                </ul>
              )}
            </Secao>

            <Realizado />
          </>
        )}
      </div>
      {editando && <TarefaFolha key={editando.id} tarefa={editando} onFechar={() => setEditando(null)} />}
    </>
  );
}

function Inicio() {
  return (
    <section className="inicio">
      <h2>Comece pelo seu arquivo</h2>
      <p>Se você já tem um backup, restaure-o. Se não, crie a primeira meta.</p>
      <div className="acoes">
        <a className="botao" href="#/mais">Restaurar backup</a>
        <a className="botao claro" href="#/metas/nova">Criar meta</a>
      </div>
    </section>
  );
}

function ProximaAcao({ m, hoje, nenhuma }: { m: Meta; hoje: string; nenhuma: boolean }) {
  return (
    <div className="proxima">
      <p><small>{nenhuma ? 'Nenhuma tarefa para hoje. Próxima ação possível' : 'Tarefas de hoje concluídas. Próxima ação possível'}</small>{m.proxima}</p>
      <button type="button" className="botao mini" onClick={() => salvarTarefa({ id: novoId('t'), texto: m.proxima.trim(), data: hoje, pilar: m.pilar, feito: false, evento: '' })}>Fazer hoje</button>
    </div>
  );
}

export function LinhaMeta({ m, proxima }: { m: Meta; proxima?: boolean }) {
  const d = useDados();
  const hoje = useHoje();
  const p = progresso(d, m);
  return (
      <button type="button" className="linha-meta" onClick={() => ir(`/metas/${m.id}`)}>
        <span className="linha-meta-topo"><span>{m.titulo}</span><span className="num">{emPct(p)}</span></span>
        <Barra valor={p} esperado={m.status === 'ativa' ? pontoEsperado(m, hoje) : 0} rotulo="Progresso" />
        <small>{m.tipo === 'etapas' ? `${etapas(m).filter((t) => t.feito).length} de ${etapas(m).length} etapas` : deAlvo(valorAtual(d, m), m.alvo, m.unidade)}</small>
        {proxima && m.status === 'ativa' && <span className="linha-meta-prox"><small>Próxima ação</small>{m.proxima?.trim() || 'Não definida'}</span>}
      </button>
  );
}

type Fato = { texto?: string; data?: string };
function Realizado() {
  const d = useDados();
  const feitas = tarefas(d).filter((t) => t.feito);
  const nEtapas = metas(d).flatMap(etapas).filter((t) => t.feito).length;
  const dias = Object.keys(d).filter((k) => k.startsWith('hab-')).reduce((s, k) => s + Object.values(valor<Record<string, unknown[]>>(d, k, {})).reduce((a, x) => a + x.length, 0), 0);
  const recentes = [
    ...feitas.map((t) => ({ texto: t.texto, data: t.em ? deDate(new Date(t.em)) : t.data })),
    ...valor<Fato[]>(d, 'wins', []).map((w) => ({ texto: String(w.texto ?? ''), data: String(w.data ?? '') })),
  ].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 3);
  return (
    <Secao titulo="Já realizei" className="s-feito">
      {!feitas.length && !nEtapas && !dias ? <Vazio>O que você concluir aparece aqui.</Vazio> : (
        <>
          <dl className="numeros tres">
            <div><dt>{feitas.length === 1 ? 'Tarefa' : 'Tarefas'}</dt><dd>{feitas.length}</dd></div>
            <div><dt>{nEtapas === 1 ? 'Etapa' : 'Etapas'}</dt><dd>{nEtapas}</dd></div>
            <div><dt>Hábitos marcados</dt><dd>{dias}</dd></div>
          </dl>
          <ul className="lista feitos">{recentes.map((r, i) => <li key={i}><span>{r.texto}</span>{r.data && <small className="num">{dataCurta(r.data)}</small>}</li>)}</ul>
        </>
      )}
    </Secao>
  );
}
