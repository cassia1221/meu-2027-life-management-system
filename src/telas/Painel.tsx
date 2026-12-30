import { useState } from 'react';
import { alternarDia, alternarEtapa, alternarTarefa, concluirProxima, moverTarefa, mudarMeta, mudarSemana } from '../nucleo/acoes';
import { acaoDeCarreira, atrasos, consistencia, correcoes, diaDoBloco, diasFeitos, emAndamento, etapas, execucao, habitosNaSemana, horaDoBloco, marcado, pilar, proximaAcao, realizados, revisaoSemanalFeita, type Proxima } from '../nucleo/calculos';
import { dataCurta, dataLonga, deDate, segundaDe } from '../nucleo/datas';
import { useDados, usePersistencia } from '../nucleo/loja';
import { PILARES, carreira, cfg, ehMinima, emPct, metas, plural, semanaDe, tarefas, valor, type Meta, type Tarefa } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Barra, Dobra, Ir, Marcar, Secao, Texto, Vazio } from '../ui/elementos';
import { Ano } from './Ano';
import { LinhaTarefa, TarefaFolha, novaTarefa } from './Tarefa';

export function Painel() {
  const d = useDados(), hoje = useHoje(), seg = segundaDe(hoje);
  const persistencia = usePersistencia();
  const [editando, setEditando] = useState<Tarefa | null>(null);
  const [seguinte, setSeguinte] = useState<Meta | null>(null);
  if (!Object.keys(d).length) return <Inicio hoje={hoje} />;

  const minima = ehMinima(d, seg), bloco = diaDoBloco(d, hoje);
  const prox = proximaAcao(d, hoje);
  const doDia = tarefas(d).filter((t) => t.data === hoje && !(prox?.tipo === 'tarefa' && prox.tarefa.id === t.id));
  const habs = habitosNaSemana(d, seg);
  const foco = semanaDe(d, seg).foco?.trim();
  return (
    <>
      <header>
        <h1>{dataLonga(hoje)}</h1>
        <Ano d={d} hoje={hoje} />
      </header>
      <div className="colunas">
        <div>
          {prox ? <Destaque p={prox} hora={horaDoBloco(d)} aoConcluir={(m) => { concluirProxima(m); setSeguinte(m); }} />
            : <div className="destaque"><h2 className="olho">Próxima ação</h2><p>{emAndamento(d).length ? 'Escreva a próxima ação de uma das suas metas.' : 'Nenhuma ação definida.'}</p><a className="botao" href="#/metas">Abrir metas</a></div>}
          <Secao titulo="Hoje" lado={<button type="button" className="texto" onClick={() => setEditando(novaTarefa(hoje))}>Incluir</button>}>
            {(foco || minima) && <p className="nota">{[foco && `Foco da semana: ${foco}`, minima && 'Semana mínima'].filter(Boolean).join('. ')}</p>}
            <ul className="lista">
              {bloco && acaoDeCarreira(d, seg) && <Ir titulo="Bloco de carreira" valor="Feito" href="#/carreira" />}
              {bloco && <Ir titulo="Revisão semanal" detalhe="5 minutos" valor={revisaoSemanalFeita(d, seg) ? 'Feita' : undefined} href={`#/revisao/${seg}`} />}
              {doDia.map((t) => <LinhaTarefa key={t.id} t={t} editar={setEditando} />)}
              {habs.map(({ h, alvo, piso }) => (
                <Marcar key={h.id} marcado={marcado(d, h.id, hoje)} titulo={h.nome} aoMarcar={() => alternarDia(h.id, hoje)}
                  detalhe={`${diasFeitos(d, h.id, seg)} de ${plural(minima ? piso : alvo, 'dia', 'dias')}${minima ? ', no piso' : ''}`} />
              ))}
            </ul>
            {!bloco && !doDia.length && !habs.length && <Vazio>Nada marcado para hoje.</Vazio>}
          </Secao>
        </div>
        <Secao titulo="O ano">
          <Estou hoje={hoje} />
          <Dobra titulo="Onde quero chegar" valor="dezembro">
            <dl className="fatos">{PILARES.map(([id, nome]) => <div key={id}><dt>{nome}</dt><dd>{cfg(d).visao?.[id]?.trim() || 'Visão não escrita'}</dd></div>)}</dl>
          </Dobra>
          <Atrasado hoje={hoje} editar={setEditando} />
          <Corrigir hoje={hoje} seg={seg} />
          <Realizei />
          {persistencia === 'nao' && <p className="nota">O navegador não garantiu guardar os dados. Instale o aplicativo na tela inicial e <a href="#/mais">baixe um backup</a>.</p>}
        </Secao>
      </div>
      {editando && <TarefaFolha key={editando.id} tarefa={editando} fechar={() => setEditando(null)} />}
      {seguinte && <Seguinte meta={seguinte} fechar={() => setSeguinte(null)} />}
    </>
  );
}
const Inicio = ({ hoje }: { hoje: string }) => (
  <>
    <header><h1>{dataLonga(hoje)}</h1><Ano d={{}} hoje={hoje} /></header>
    <div className="destaque"><h2 className="olho">Para começar</h2><p>Restaure o seu backup ou crie a primeira meta</p>
      <div className="acoes"><a className="botao" href="#/mais">Restaurar backup</a><a className="botao vazado" href="#/metas/nova">Criar meta</a></div></div>
  </>
);
function Destaque({ p, hora, aoConcluir }: { p: Proxima; hora: string; aoConcluir: (m: Meta) => void }) {
  return (
    <div className="destaque">
      <h2 className="olho">Próxima ação{p.tipo === 'bloco' ? `, 60 minutos de carreira às ${hora}` : ''}</h2>
      <p>{p.texto}</p>
      <div className="acoes">
        <button type="button" className="botao" onClick={() => (p.tipo === 'tarefa' ? alternarTarefa(p.tarefa) : aoConcluir(p.meta))}>Marcar como feita</button>
        {p.tipo !== 'tarefa' && <a className="botao vazado" href={p.tipo === 'bloco' ? '#/carreira' : `#/metas/${p.meta.id}`}>Ver meta</a>}
      </div>
    </div>
  );
}
function Seguinte({ meta, fechar }: { meta: Meta; fechar: () => void }) {
  const [t, setT] = useState('');
  return (
    <Folha titulo="Qual é a próxima ação?" onFechar={fechar} onSalvar={() => { if (t.trim()) mudarMeta(meta.id, { proxima: t.trim() }); fechar(); }}>
      <p className="nota">{meta.titulo}</p>
      <Texto rotulo="Próxima ação" dica="Ela deve caber em até 60 minutos." value={t} onChange={(e) => setT(e.target.value)} />
    </Folha>
  );
}
function Estou({ hoje }: { hoje: string }) {
  const d = useDados(), ex = execucao(d, segundaDe(hoje)), co = consistencia(d, hoje);
  return (
    <Dobra titulo="Onde estou" valor={ex === null ? 'semana sem registro' : `${emPct(ex)} na semana`}>
      <dl className="pares">
        <div><dt>Execução da semana</dt><dd>{ex === null ? 'Sem registro' : emPct(ex)}</dd></div>
        <div><dt>Consistência</dt><dd>{co === null ? 'Sem dados' : emPct(co)}</dd></div>
      </dl>
      <ul className="pilares">{PILARES.map(([id, nome]) => {
        const p = pilar(d, id, hoje);
        return <li key={id}><span>{nome}</span><span className="valor">{p.tipo === 'ativo' ? emPct(p.valor) : p.tipo === 'pausa' ? 'em pausa' : 'sem meta'}</span>{p.tipo === 'ativo' && <Barra {...p} />}</li>;
      })}</ul>
      <p className="nota">O traço marca o ponto esperado para hoje.</p>
    </Dobra>
  );
}
function Atrasado({ hoje, editar }: { hoje: string; editar: (t: Tarefa) => void }) {
  const l = atrasos(useDados(), hoje);
  return (
    <Dobra titulo="Atrasado" valor={l.length || 'nada'} destaque={l.length > 0}>
      {l.length ? <ul className="lista">{l.map((a) => a.tarefa
        ? <LinhaTarefa key={a.id} t={a.tarefa} editar={editar} comData acao={<button type="button" className="texto" aria-label={`Trazer para hoje: ${a.texto}`} onClick={() => moverTarefa(a.tarefa!, hoje)}>Hoje</button>} />
        : a.q ? <Marcar key={a.id} marcado={false} titulo={a.texto} detalhe={a.detalhe} aoMarcar={() => alternarEtapa(a.meta!, a.q!)} />
          : <Ir key={a.id} titulo={a.texto} detalhe={`${a.detalhe}, ${dataCurta(a.data)}`} href={`#/metas/${a.meta!.id}`} />)}</ul> : <Vazio>Nada atrasado.</Vazio>}
    </Dobra>
  );
}
function Corrigir({ hoje, seg }: { hoje: string; seg: string }) {
  const l = correcoes(useDados(), hoje);
  return (
    <Dobra titulo="Precisa ser corrigido" valor={l.length || 'nada'} destaque={l.length > 0}>
      {l.length ? <ul className="lista">{l.map((c, i) => (
        <li key={i} className="linha correcao"><span className="corpo">{c.fato}<small>{c.sugestao}</small></span>
          {c.minima ? <button type="button" className="texto" onClick={() => mudarSemana(seg, { modo: 'minima' })}>Usar mínima</button> : c.ir && <a className="texto" href={`#${c.ir}`} aria-label={`Ver: ${c.fato}`}>Ver</a>}</li>
      ))}</ul> : <Vazio>Nada a corrigir.</Vazio>}
    </Dobra>
  );
}
function Realizei() {
  const d = useDados();
  const l = [
    ...tarefas(d).filter((t) => t.feito).map((t) => ({ texto: t.texto, data: t.em ? deDate(new Date(t.em)) : t.data })),
    ...realizados(d).map((c) => ({ texto: `Conversa: ${c.gabinete}`, data: c.data })),
    ...valor<{ texto?: string; data?: string }[]>(d, 'wins', []).map((w) => ({ texto: w.texto ?? '', data: w.data ?? '' })),
    ...metas(d).flatMap(etapas).filter((t) => t.feito).map((t) => ({ texto: t.texto, data: '' })),
    ...(carreira(d).caminho ? [{ texto: 'Caminho decidido', data: '' }] : []),
  ].sort((a, b) => b.data.localeCompare(a.data));
  return (
    <Dobra titulo="Já realizei" valor={l.length || 'nada ainda'} destaque={l.length > 0}>
      {l.length ? <ul className="feitos">{l.slice(0, 12).map((x, i) => <li key={i}><span>{x.texto}</span>{x.data && <small>{dataCurta(x.data)}</small>}</li>)}</ul> : <Vazio>O que você concluir aparece aqui.</Vazio>}
    </Dobra>
  );
}
