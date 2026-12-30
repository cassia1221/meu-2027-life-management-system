import { Anchor, ArrowLeft, Minus, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarEtapa, bloqueioAncora, excluirMeta, mudarMeta, mudarSituacao, novoId, salvarMeta, salvarVisao, somarNaMeta } from '../nucleo/acoes';
import { avisar } from '../nucleo/avisos';
import { etapas, pontoEsperado, progresso, valorAtual } from '../nucleo/calculos';
import { ANO, dataCompleta } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { PILARES, cfg, deAlvo, emPct, metas, nomePilar, numero, type Fonte, type Meta, type Situacao } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Barra, Campo, Entrada, Marcador, Secao, Segmentos, SelPilar, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { ir } from '../ui/rota';
import { LinhaMeta } from './Painel';

const FONTES: [Fonte, string][] = [['', 'Eu mesma atualizo'], ['reserva', 'Reserva acumulada'], ['horas', 'Horas de estudo'], ['questoes', 'Questões resolvidas'], ['revisoes', 'Revisões mensais feitas']];
const SITUACOES: [Situacao, string][] = [['ativa', 'Ativa'], ['pausada', 'Pausada'], ['abandonada', 'Abandonada']];

export function Metas({ id }: { id?: string }) {
  const d = useDados();
  const hoje = useHoje();
  const [visao, setVisao] = useState<string | null>(null);
  const meta = id && id !== 'nova' ? metas(d).find((m) => m.id === id) : undefined;
  if (meta) return <Detalhe m={meta} />;
  const lista = metas(d);
  const orfas = lista.filter((m) => !PILARES.some((p) => p.id === m.pilar));
  return (
    <>
      <header className="titulo">
        <h1>Metas</h1>
        <button type="button" className="botao" onClick={() => ir('/metas/nova')}><Plus />Nova meta</button>
      </header>
      <div className="conteudo pilares">
        {!lista.length && <Vazio>Nenhuma meta cadastrada. Comece por uma, com um prazo e uma próxima ação.</Vazio>}
        {PILARES.map((p) => (
          <Secao key={p.id} titulo={p.nome} acao={<button type="button" className="icone" aria-label={`Editar visão de ${p.nome}`} onClick={() => setVisao(p.id)}><Pencil /></button>}>
            <p className={cfg(d).visao?.[p.id] ? 'visao' : 'vazio'}>{cfg(d).visao?.[p.id] || 'Sem visão para dezembro.'}</p>
            <ListaMetas l={lista.filter((m) => m.pilar === p.id)} />
          </Secao>
        ))}
        {orfas.length > 0 && <Secao titulo="Sem pilar"><ListaMetas l={orfas} /></Secao>}
      </div>
      {visao && (
        <Folha titulo={nomePilar(visao)} onFechar={() => setVisao(null)}>
          <Campo rotulo="Como quero estar em dezembro" dica="Salvo enquanto você digita.">
            {(a) => <textarea {...a} rows={4} value={cfg(d).visao?.[visao] ?? ''} onChange={(e) => salvarVisao(visao, e.target.value)} />}
          </Campo>
        </Folha>
      )}
      {id === 'nova' && <MetaFolha meta={nova(hoje)} criar onFechar={() => ir('/metas')} />}
    </>
  );
}
const nova = (hoje: string): Meta => ({
  id: novoId('g'), titulo: '', pilar: 'pessoal', ancora: false, tipo: 'etapas', alvo: 0, atual: 0, fonte: '', unidade: '', indicador: '', proxima: '', acomp: '',
  inicio: hoje > `${ANO}-01-01` ? hoje : `${ANO}-01-01`, prazo: `${ANO}-12-31`, status: 'ativa', trims: [],
});
function ListaMetas({ l }: { l: Meta[] }) {
  if (!l.length) return null;
  return (
    <ul className="lista">
      {l.map((m) => (
        <li key={m.id} className={m.status !== 'ativa' ? 'inativa' : ''}>
          {(m.ancora || m.status !== 'ativa') && (
            <p className="selos">{m.ancora && <span className="selo"><Anchor />Âncora</span>}{m.status !== 'ativa' && <span className="selo">{SITUACOES.find((s) => s[0] === m.status)?.[1]}</span>}</p>
          )}
          <LinhaMeta m={m} proxima />
        </li>
      ))}
    </ul>
  );
}

function Detalhe({ m }: { m: Meta }) {
  const d = useDados();
  const hoje = useHoje();
  const [editar, setEditar] = useState(false);
  const [bloqueio, setBloqueio] = useState<string | null>(null);
  const p = progresso(d, m), e = pontoEsperado(m, hoje);
  return (
    <>
      <header className="titulo detalhe">
        <a className="icone" href="#/metas" aria-label="Voltar para metas"><ArrowLeft /></a>
        <div>
          <p className="legenda">{nomePilar(m.pilar)}{m.ancora ? ' · Âncora' : ''}</p>
          <h1>{m.titulo}</h1>
        </div>
      </header>
      <div className="conteudo estreito">
        <Secao titulo="Próxima ação">
          <Campo rotulo="Um passo concreto e curto" dica="Salvo enquanto você digita.">
            {(a) => <textarea {...a} rows={2} value={m.proxima ?? ''} onChange={(ev) => mudarMeta(m.id, { proxima: ev.target.value })} />}
          </Campo>
        </Secao>
        <Secao titulo="Progresso">
          <p className="grande">{emPct(p)}{m.tipo === 'numero' && <small>{deAlvo(valorAtual(d, m), m.alvo, m.unidade)}</small>}</p>
          <Barra valor={p} esperado={m.status === 'ativa' ? e : 0} rotulo="Progresso" />
          {m.status === 'ativa' && <p className="legenda">Ponto esperado hoje: {emPct(e)}.</p>}
          {m.tipo === 'numero' && (m.fonte ? (
            <p className="legenda">Atualizada sozinha por: {FONTES.find((f) => f[0] === m.fonte)?.[1].toLowerCase()}.{m.fonte !== 'revisoes' && <> <a className="toque" href={m.fonte === 'reserva' ? '#/financas' : '#/estudos'}>Registrar</a></>}</p>
          ) : (
            <div className="contador">
              <button type="button" className="botao claro" aria-label="Subtrair 1" onClick={() => somarNaMeta(m.id, -1)}><Minus /></button>
              <Campo rotulo="Valor atual">
                {(a) => <input {...a} key={m.atual} inputMode="decimal" defaultValue={String(numero(m.atual)).replace('.', ',')} onBlur={(ev) => { const v = Math.max(0, numero(ev.target.value)); if (v !== m.atual) mudarMeta(m.id, { atual: v }); }} />}
              </Campo>
              <button type="button" className="botao" aria-label="Somar 1" onClick={() => somarNaMeta(m.id, 1)}><Plus /></button>
            </div>
          ))}
        </Secao>
        <Secao titulo="Etapas por trimestre">
          {etapas(m).length ? (
            <ul className="lista">{[...etapas(m)].sort((a, b) => a.q - b.q).map((t) => (
              <li key={t.q} className={'linha' + (t.feito ? ' feita' : '')}>
                <Marcador redondo marcado={!!t.feito} onClick={() => alternarEtapa(m.id, t.q)}>{t.texto}<small>{t.q}º trimestre</small></Marcador>
              </li>
            ))}</ul>
          ) : <Vazio>Nenhuma etapa definida.</Vazio>}
        </Secao>
        <Secao titulo="Acompanhamento">
          <dl className="fatos">
            <div><dt>Indicador de sucesso</dt><dd>{m.indicador || 'Não definido'}</dd></div>
            <div><dt>Como acompanho</dt><dd>{m.acomp || 'Não definido'}</dd></div>
            <div><dt>Prazo</dt><dd>{m.prazo ? dataCompleta(m.prazo) : 'Sem prazo'}</dd></div>
          </dl>
        </Secao>
        <Secao titulo="Situação">
          <Segmentos rotulo="Situação" valor={m.status} opcoes={SITUACOES} mudar={(s) => setBloqueio(mudarSituacao(m, s))} />
          {bloqueio && <p className="erro" role="alert">{bloqueio}</p>}
        </Secao>
        <div className="acoes">
          <button type="button" className="botao" onClick={() => setEditar(true)}><Pencil />Editar meta</button>
          <button type="button" className="botao claro" onClick={() => { excluirMeta(m.id); ir('/metas'); }}>Excluir</button>
        </div>
      </div>
      {editar && <MetaFolha meta={m} onFechar={() => setEditar(false)} />}
    </>
  );
}

function MetaFolha({ meta, criar, onFechar }: { meta: Meta; criar?: boolean; onFechar: () => void }) {
  const d = useDados();
  const [inicial] = useState(meta);
  const [m, setM] = useState(meta);
  const [alvo, setAlvo] = useState(meta.alvo ? String(meta.alvo).replace('.', ',') : '');
  const [erros, setErros] = useState<Record<string, string>>({});
  const por = (p: Partial<Meta>) => { setM({ ...m, ...p }); setErros({}); };
  const textoEtapa = (q: number) => etapas(m).find((t) => t.q === q)?.texto ?? '';
  const porEtapa = (q: number, texto: string) =>
    por({ trims: etapas(m).some((t) => t.q === q) ? etapas(m).map((t) => (t.q === q ? { ...t, texto } : t)) : [...etapas(m), { q, texto, feito: false }] });
  const limite = m.ancora ? bloqueioAncora(d, m) : null;
  function salvar() {
    const trims = etapas(m).filter((t) => t.texto.trim()).sort((a, b) => a.q - b.q);
    const er: Record<string, string> = {};
    if (!m.titulo.trim()) er.titulo = 'Dê um título à meta.';
    if (!m.prazo) er.prazo = 'Informe o prazo.';
    else if (m.inicio && m.prazo <= m.inicio) er.prazo = 'O prazo precisa ser depois do início.';
    if (m.tipo === 'numero' && numero(alvo) <= 0) er.alvo = 'Informe um alvo maior que zero.';
    if (m.tipo === 'etapas' && !trims.length) er.etapas = 'Escreva ao menos uma etapa.';
    if (limite) er.ancora = limite;
    if (Object.keys(er).length) {
      setErros(er);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog [aria-invalid], dialog .erro')?.scrollIntoView({ block: 'center' }));
      return;
    }
    const { proxima, atual, ...resto } = m;
    // Na edição, próxima ação e valor atual são mudados na própria tela da meta.
    const b = salvarMeta({ ...resto, ...(criar ? { proxima, atual } : { proxima: meta.proxima, atual: meta.atual }), titulo: m.titulo.trim(), alvo: m.tipo === 'numero' ? numero(alvo) : m.alvo, trims });
    if (b) return setErros({ ancora: b });
    onFechar();
    if (criar) avisar('Meta criada.');
  }
  return (
    <Folha titulo={criar ? 'Nova meta' : 'Editar meta'} onFechar={onFechar} sujo={m !== inicial || (!!alvo && numero(alvo) !== inicial.alvo)} onSalvar={salvar}>
      <Entrada rotulo="Meta" value={m.titulo} erro={erros.titulo} onChange={(e) => por({ titulo: e.target.value })} />
      <SelPilar valor={m.pilar} mudar={(pilar) => por({ pilar })} />
      {criar && <Entrada rotulo="Próxima ação" value={m.proxima} dica="Um passo que caiba em 30 minutos." onChange={(e) => por({ proxima: e.target.value })} />}
      <Marcador marcado={m.ancora} onClick={() => por({ ancora: !m.ancora })}>Meta-âncora<small>No máximo três ativas ao mesmo tempo.</small></Marcador>
      {(erros.ancora || limite) && <p className="erro" role="alert">{erros.ancora || limite}</p>}
      <div className="campo">
        <p className="rotulo">Como medir</p>
        <Segmentos rotulo="Como medir" valor={m.tipo} opcoes={[['etapas', 'Por etapas'], ['numero', 'Por número']]} mudar={(tipo) => por({ tipo })} />
      </div>
      {m.tipo === 'numero' && (
        <>
          <Entrada rotulo="Alvo" inputMode="decimal" value={alvo} erro={erros.alvo} onChange={(e) => { setAlvo(e.target.value); setErros({}); }} />
          <Entrada rotulo="Unidade" value={m.unidade} dica='Por exemplo: horas, semanas. Use "reais" para valores em dinheiro.' onChange={(e) => por({ unidade: e.target.value.trimStart() })} />
          <Campo rotulo="De onde vem o valor">{(a) => (
            <select {...a} value={m.fonte} onChange={(e) => por({ fonte: e.target.value as Fonte })}>{FONTES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          )}</Campo>
        </>
      )}
      <Entrada rotulo="Início" type="date" value={m.inicio} onChange={(e) => por({ inicio: e.target.value })} />
      <Entrada rotulo="Prazo" type="date" value={m.prazo} erro={erros.prazo} onChange={(e) => por({ prazo: e.target.value })} />
      <Entrada rotulo="Indicador de sucesso" value={m.indicador} onChange={(e) => por({ indicador: e.target.value })} />
      <Entrada rotulo="Como acompanho" value={m.acomp} onChange={(e) => por({ acomp: e.target.value })} />
      {[1, 2, 3, 4].map((q) => <Entrada key={q} rotulo={`Etapa do ${q}º trimestre`} value={textoEtapa(q)} onChange={(e) => porEtapa(q, e.target.value)} />)}
      {erros.etapas && <p className="erro" role="alert">{erros.etapas}</p>}
    </Folha>
  );
}
