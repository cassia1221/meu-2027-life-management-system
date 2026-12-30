import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarEtapa, excluirMeta, metaAtual, mudarMeta, novoId, pausarMeta, salvarMeta, salvarVisao, somarNaMeta } from '../nucleo/acoes';
import { conflitoMeta, emAndamento, etapas, metaDeCarreira, pilar, pontoEsperado, progresso, valorAtual } from '../nucleo/calculos';
import { ANO, dataCompleta, hojeLocal } from '../nucleo/datas';
import { ler, useDados } from '../nucleo/loja';
import { LIMITE, PILARES, cfg, emNumero, emPct, emReais, metas, nomePilar, numero, type Dados, type Etapa, type Fonte, type Meta } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Barra, Dobra, Entrada, Escolha, EscolhaPilar, Ir, Marcar, Secao, Segmentos, Texto, Troca, Vazio, Voltar } from '../ui/elementos';
import { ir } from '../ui/rota';

const FONTES = [['', 'Eu informo'], ['reserva', 'Reserva em Finanças'], ['horas', 'Horas de estudo'], ['questoes', 'Questões resolvidas'], ['revisoes', 'Revisões mensais feitas']] as const;
const medida = (d: Dados, m: Meta) => {
  if (m.tipo === 'etapas') return `${etapas(m).filter((t) => t.feito).length} de ${etapas(m).length} etapas`;
  const f = m.unidade === 'reais' ? emReais : emNumero;
  return `${f(valorAtual(d, m))} de ${f(numero(m.alvo))}${m.unidade && m.unidade !== 'reais' ? ` ${m.unidade}` : ''}`;
};
const nova = (): Meta => ({ id: novoId('g'), titulo: '', pilar: 'saude', ancora: false, status: 'ativa', tipo: 'etapas', alvo: 0, atual: 0, fonte: '', unidade: '', indicador: '', proxima: '', acomp: '', inicio: hojeLocal() > `${ANO}-01-01` ? hojeLocal() : `${ANO}-01-01`, prazo: `${ANO}-12-31`, trims: [] });

export function Metas({ id }: { id?: string }) {
  const d = useDados();
  const meta = metas(d).find((m) => m.id === id);
  if (meta) return <Detalhe m={meta} />;
  return <Lista criar={id === 'nova'} />;
}
function Lista({ criar }: { criar: boolean }) {
  const d = useDados(), hoje = useHoje();
  const [visao, setVisao] = useState('');
  const carr = metaDeCarreira(d)?.id;
  const link = (m: Meta) => (m.id === carr ? '#/carreira' : `#/metas/${m.id}`);
  const ativas = metas(d).filter((m) => m.status === 'ativa'), fora = metas(d).filter((m) => m.status !== 'ativa');
  const ancoras = ativas.filter((m) => m.ancora), demais = ativas.filter((m) => !m.ancora);
  const n = emAndamento(d).length;
  return (
    <>
      <header className="topo"><div><h1>Metas</h1><p className="nota">{n} de {LIMITE.metas} ativas</p></div><a className="texto" href="#/metas/nova">Nova meta</a></header>
      {!metas(d).length && <Vazio>Comece por uma única meta.</Vazio>}
      {ancoras.map((m) => (
        <a key={m.id} className="meta" href={link(m)}>
          <small>{nomePilar(m.pilar)}, âncora</small>
          <h2>{m.titulo}</h2>
          <Barra valor={progresso(d, m)} esperado={pontoEsperado(m, hoje)} />
          <small>{medida(d, m)}</small>
          <small className="passo">{m.proxima?.trim() ? `Próxima ação: ${m.proxima}` : 'Sem próxima ação'}</small>
        </a>
      ))}
      {demais.length > 0 && <Secao titulo="Em manutenção"><ul className="lista">{demais.map((m) => <Ir key={m.id} titulo={m.titulo} detalhe={`${nomePilar(m.pilar)}, ${medida(d, m)}`} href={link(m)} />)}</ul></Secao>}
      {metas(d).length > 0 && (
        <Secao titulo="Pilares"><ul className="lista">{PILARES.map(([p, nome]) => {
          const x = pilar(d, p, hoje);
          return <Ir key={p} titulo={nome} valor={x.tipo === 'ativo' ? emPct(x.valor) : x.tipo === 'pausa' ? 'em pausa' : 'sem meta'} detalhe={cfg(d).visao?.[p]?.trim() || 'Escrever a visão para dezembro'} onClick={() => setVisao(p)} />;
        })}</ul></Secao>
      )}
      {fora.length > 0 && (
        <div className="recolhidas"><Dobra titulo={fora.some((m) => m.status === 'abandonada') ? 'Pausadas e abandonadas' : 'Metas em pausa'} valor={fora.length}>
          <ul className="lista">{fora.map((m) => <Ir key={m.id} titulo={m.titulo} detalhe={nomePilar(m.pilar)} valor={m.status === 'pausada' ? 'em pausa' : 'abandonada'} href={`#/metas/${m.id}`} />)}</ul>
        </Dobra></div>
      )}
      {criar && <MetaFolha inicial={nova()} criar fechar={() => ir('/metas')} />}
      {visao && <VisaoFolha id={visao} fechar={() => setVisao('')} />}
    </>
  );
}
function VisaoFolha({ id, fechar }: { id: string; fechar: () => void }) {
  const d = useDados();
  return (
    <Folha titulo={nomePilar(id)} onFechar={fechar}>
      <Texto rotulo="Como este pilar deve estar em dezembro" dica="Salvo enquanto você digita." rows={4} value={cfg(d).visao?.[id] ?? ''} onChange={(e) => salvarVisao(id, e.target.value)} />
    </Folha>
  );
}
function Detalhe({ m }: { m: Meta }) {
  const d = useDados(), hoje = useHoje();
  const [editar, setEditar] = useState(false);
  const [ativando, setAtivando] = useState(false);
  const p = progresso(d, m), e = pontoEsperado(m, hoje), ativa = m.status === 'ativa';
  const situar = (status: Meta['status']) => (status === 'ativa' && conflitoMeta(d, { ...m, status }) ? setAtivando(true) : void salvarMeta({ ...m, status }));
  return (
    <>
      <Voltar href="#/metas">Metas</Voltar>
      <header><p className="nota">{nomePilar(m.pilar)}{m.ancora ? ', âncora' : ''}</p><h1 className="menor">{m.titulo}</h1></header>
      <Texto rotulo="Próxima ação" dica="Ela deve caber em até 60 minutos. Salvo enquanto você digita." value={m.proxima ?? ''} onChange={(ev) => mudarMeta(m.id, { proxima: ev.target.value })} />
      <Secao titulo="Progresso" lado={<span className="valor">{emPct(p)}</span>}>
        <Barra valor={p} esperado={ativa ? e : 0} />
        <p className="nota">{medida(d, m)}{ativa ? `. Ponto esperado hoje: ${emPct(e)}.` : '.'}</p>
        {m.tipo === 'numero' && (m.fonte ? <p className="nota">Atualizado sozinho. Origem: {FONTES.find((f) => f[0] === m.fonte)?.[1].toLowerCase()}.{m.fonte !== 'revisoes' && <> <a href={m.fonte === 'reserva' ? '#/financas' : '#/estudos'}>Abrir</a></>}</p> : (
          <div className="contador">
            <button type="button" className="icone borda" aria-label="Subtrair 1" onClick={() => somarNaMeta(m, -1)}><Minus /></button>
            <Entrada rotulo="Valor atual" key={m.atual} inputMode="decimal" defaultValue={String(numero(m.atual)).replace('.', ',')} onBlur={(ev) => { const v = Math.max(0, numero(ev.target.value)); if (v !== numero(m.atual)) mudarMeta(m.id, { atual: v }); }} />
            <button type="button" className="icone borda" aria-label="Somar 1" onClick={() => somarNaMeta(m, 1)}><Plus /></button>
          </div>
        ))}
      </Secao>
      <Secao titulo="Etapas por trimestre">
        {etapas(m).length ? <ul className="lista">{[...etapas(m)].sort((a, b) => a.q - b.q).map((t) => <Marcar key={t.q} marcado={!!t.feito} titulo={t.texto} detalhe={`${t.q}º trimestre`} aoMarcar={() => alternarEtapa(m, t.q)} />)}</ul> : <Vazio>Nenhuma etapa definida.</Vazio>}
      </Secao>
      <Secao titulo="Como sei que consegui">
        <dl className="fatos"><div><dt>Indicador de sucesso</dt><dd>{m.indicador || 'Não definido'}</dd></div><div><dt>Acompanhamento</dt><dd>{m.acomp || 'Não definido'}</dd></div><div><dt>Prazo</dt><dd>{m.prazo ? dataCompleta(m.prazo) : 'Sem prazo'}</dd></div></dl>
      </Secao>
      <Secao titulo="Situação"><Segmentos rotulo="Situação" valor={m.status} opcoes={[['ativa', 'Ativa'], ['pausada', 'Pausada'], ['abandonada', 'Abandonada']]} mudar={situar} /></Secao>
      <div className="acoes fim"><button type="button" className="botao" onClick={() => setEditar(true)}>Editar meta</button><button type="button" className="botao claro" onClick={() => { excluirMeta(m.id); ir('/metas'); }}>Excluir</button></div>
      {editar && <MetaFolha inicial={m} fechar={() => setEditar(false)} />}
      {ativando && <TrocaMeta m={{ ...m, status: 'ativa' }} fechar={() => setAtivando(false)} pronto={() => setAtivando(false)} />}
    </>
  );
}
/** Pausa a escolhida e tenta de novo, até haver vaga. */
function TrocaMeta({ m, fechar, pronto }: { m: Meta; fechar: () => void; pronto: () => void }) {
  const c = conflitoMeta(useDados(), m);
  if (!c) return null;
  return <Troca titulo="Qual meta será pausada?" motivo={c.motivo} opcoes={c.opcoes.map((x) => ({ id: x.id, nome: x.titulo }))} fechar={fechar}
    escolher={(id) => { pausarMeta(id); if (salvarMeta(m)) pronto(); }} />;
}
function MetaFolha({ inicial, criar, fechar }: { inicial: Meta; criar?: boolean; fechar: () => void }) {
  const d = useDados();
  const [primeira] = useState(inicial);
  const [m, setM] = useState(primeira);
  const [alvo, setAlvo] = useState(primeira.alvo ? String(primeira.alvo).replace('.', ',') : '');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [troca, setTroca] = useState<Meta | null>(null);
  const por = (p: Partial<Meta>) => { setM({ ...m, ...p }); setErros({}); };
  const etapa = (q: number, texto: string) => por({ trims: etapas(m).some((t) => t.q === q) ? etapas(m).map((t) => (t.q === q ? { ...t, texto } : t)) : [...etapas(m), { q, texto, feito: false } as Etapa] });
  function salvar() {
    const trims = etapas(m).filter((t) => t.texto.trim()), er: Record<string, string> = {};
    if (!m.titulo.trim()) er.titulo = 'Escreva a meta.';
    if (!m.prazo) er.prazo = 'Informe o prazo.';
    else if (m.inicio && m.prazo <= m.inicio) er.prazo = 'O prazo deve ser depois do início.';
    if (m.tipo === 'numero' && numero(alvo) <= 0) er.alvo = 'Informe um alvo maior que zero.';
    if (m.tipo === 'etapas' && !trims.length) er.etapas = 'Escreva ao menos uma etapa.';
    if (Object.keys(er).length) { setErros(er); requestAnimationFrame(() => document.querySelector('dialog [aria-invalid], dialog .erro')?.scrollIntoView({ block: 'center' })); return; }
    // O que muda fora desta janela (próxima ação e valor) vem sempre do registro atual.
    const agora = criar ? m : { ...m, proxima: metaAtual(m.id)?.proxima ?? m.proxima, atual: metaAtual(m.id)?.atual ?? m.atual };
    const pronta = { ...agora, titulo: m.titulo.trim(), alvo: m.tipo === 'numero' ? numero(alvo) : m.alvo, trims };
    if (conflitoMeta(ler(), pronta)) return setTroca(pronta);
    salvarMeta(pronta);
    fechar();
  }
  return (
    <>
      <Folha titulo={criar ? 'Nova meta' : 'Editar meta'} onFechar={fechar} onSalvar={salvar} sujo={m !== primeira}>
        <Texto rotulo="Meta" value={m.titulo} erro={erros.titulo} onChange={(e) => por({ titulo: e.target.value })} />
        <EscolhaPilar valor={m.pilar} mudar={(p) => por({ pilar: p })} />
        <Segmentos rotulo="Peso" valor={m.ancora ? '1' : ''} opcoes={[['', 'Manutenção'], ['1', 'Âncora']]} mudar={(v) => por({ ancora: v === '1' })} />
        {criar && <Texto rotulo="Próxima ação" dica="Ela deve caber em até 60 minutos." value={m.proxima} onChange={(e) => por({ proxima: e.target.value })} />}
        <Texto rotulo="Indicador de sucesso" value={m.indicador} onChange={(e) => por({ indicador: e.target.value })} />
        <Texto rotulo="Forma de acompanhamento" value={m.acomp} onChange={(e) => por({ acomp: e.target.value })} />
        <div className="dois"><Entrada rotulo="Início" type="date" value={m.inicio} onChange={(e) => por({ inicio: e.target.value })} /><Entrada rotulo="Prazo" type="date" value={m.prazo} erro={erros.prazo} onChange={(e) => por({ prazo: e.target.value })} /></div>
        <Segmentos rotulo="Medição" valor={m.tipo} opcoes={[['etapas', 'Por etapas'], ['numero', 'Por número']]} mudar={(tipo) => por({ tipo })} />
        {m.tipo === 'numero' && <>
          <div className="dois"><Entrada rotulo="Alvo" inputMode="decimal" value={alvo} erro={erros.alvo} onChange={(e) => { setAlvo(e.target.value); por({}); }} /><Entrada rotulo="Unidade" value={m.unidade} onChange={(e) => por({ unidade: e.target.value.trimStart() })} /></div>
          <Escolha rotulo="Origem do valor" valor={m.fonte} opcoes={FONTES} mudar={(f) => por({ fonte: f as Fonte })} />
        </>}
        {[1, 2, 3, 4].map((q) => <Texto key={q} rotulo={`Etapa do ${q}º trimestre`} value={etapas(m).find((t) => t.q === q)?.texto ?? ''} onChange={(e) => etapa(q, e.target.value)} />)}
        {erros.etapas && <p className="erro" role="alert">{erros.etapas}</p>}
      </Folha>
      {troca && conflitoMeta(d, troca) && <TrocaMeta m={troca} fechar={() => setTroca(null)} pronto={fechar} />}
    </>
  );
}
