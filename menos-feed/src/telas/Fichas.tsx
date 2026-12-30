import { Check, Timer } from 'lucide-react';
import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { hojeLocal } from '../../../src/nucleo/datas';
import { Campo } from '../../../src/ui/pecas';
import { AREAS, item, verbete, type Item, type Verbete } from '../conteudo';
import { EVIDENCIA, NATUREZA } from '../conteudo/base';
import { DESFILES, FICHA_FILME, FILMES, PERGUNTAS_DESFILE, type Desfile, type Filme } from '../conteudo/cinema';
import { obrasDe } from '../conteudo/obras';
import { PASSOS_TESE, TESES } from '../conteudo/programa';
import { duracao } from '../nucleo/agenda';
import { comecar } from '../nucleo/foco';
import { excluir, ler, salvar, salvarVarios, useEstado } from '../nucleo/loja';
import { novoId, todos, um, type Categoria } from '../nucleo/tipos';
import { BotaoAcervo, Cartao, Credito, Figura, Fontes, Topo, enviar } from '../ui/comum';

const NaoAchei = () => <div className="conteudo"><Topo titulo="Página não encontrada" voltar="/explorar" /><p>Este assunto não faz parte do catálogo.</p></div>;
function Ligacoes({ ids }: { ids: string[] }) {
  const e = useEstado();
  const l = ids.map(item).filter((x): x is Item => !!x);
  if (!l.length) return null;
  return <section aria-labelledby="t-lig"><div className="secao-topo"><h2 id="t-lig">Este assunto conversa com</h2></div><div className="lista-cartoes">{l.map((i) => <Cartao key={i.id} item={i} visto={!!um(e, 'estudo', i.id)} />)}</div></section>;
}
function Acoes({ i, categoria, fonte }: { i: Item; categoria: Categoria; fonte: string }) {
  const e = useEstado(), visto = um(e, 'estudo', i.id);
  return (
    <div className="acoes">
      <button type="button" className="botao" onClick={() => comecar({ modo: 'estudo', min: i.min, titulo: i.titulo, item: i.id })}><Timer aria-hidden="true" />Estudar com concentração</button>
      <BotaoAcervo item={i} categoria={categoria} fonte={fonte} />
      <button type="button" className="botao claro" aria-pressed={!!visto} onClick={() => {
        if (visto) excluir('estudo', i.id); else { void salvar('estudo', i.id, { id: i.id, dia: hojeLocal() }); avisar('Marcado como estudado.'); }
      }}>{visto && <Check aria-hidden="true" />}{visto ? 'Estudado' : 'Marcar como estudado'}</button>
    </div>
  );
}
export function CorpoVerbete({ v, foco }: { v: Verbete; foco?: boolean }) {
  const obras = obrasDe(v.id);
  const [primeira, ...resto] = v.partes;
  return (
    <article className="verbete">
      {obras[0] && <figure className="capa"><Figura obra={obras[0]} prioridade /><Credito o={obras[0]} /></figure>}
      {v.evidencia && <aside className={`evidencia e-${v.evidencia.grau}`}><strong>{EVIDENCIA[v.evidencia.grau]}</strong><p>{v.evidencia.nota}</p></aside>}
      <p className="capitular">{primeira.t}</p>
      {resto.map((p) => <section key={p.r} className={p.n === 'curiosidade' ? 'curiosidade' : undefined}>
        <h2>{p.r}</h2>{p.n && NATUREZA[p.n] !== p.r && <p className="natureza">{NATUREZA[p.n]}</p>}
        {Array.isArray(p.t) ? <ul>{p.t.map((x) => <li key={x}>{x}</li>)}</ul> : <p>{p.t}</p>}
      </section>)}
      {obras.length > 1 && <section><h2>Galeria</h2><div className="galeria">{obras.slice(1).map((o) => <figure key={o.id}><Figura obra={o} /><Credito o={o} /></figure>)}</div></section>}
      <section className="reflita"><h2>Para refletir</h2>{v.perguntas.map((q) => <p key={q}>{q}</p>)}</section>
      {!foco && <Responder v={v} />}
      <section><h2>Fontes e leituras</h2><Fontes fontes={v.fontes} /></section>
    </article>
  );
}
function Responder({ v }: { v: Verbete }) {
  const [t, setT] = useState('');
  return (
    <form className="responder" onSubmit={(e) => {
      e.preventDefault();
      if (!t.trim()) return;
      const id = novoId();
      void salvar('nota', id, { id, titulo: v.titulo, texto: `${v.perguntas[0]}\n${t.trim()}`, categoria: 'Reflexão', tags: ['reflexão'], dia: hojeLocal(), fonte: '', favorito: false, colecoes: [], item: v.id });
      setT(''); avisar('Reflexão guardada no acervo.');
    }}>
      <Campo rotulo="Sua resposta">{(a) => <textarea {...a} rows={3} value={t} onChange={(e) => setT(e.target.value)} />}</Campo>
      <button className="botao claro" disabled={!t.trim()}>Guardar reflexão</button>
    </form>
  );
}
export function FichaVerbete({ id }: { id: string }) {
  const v = verbete(id), i = item(id);
  if (!v || !i) return <NaoAchei />;
  const semImagem = v.area === 'artistas' && !obrasDe(id).length;
  const categoria: Categoria = v.area === 'artistas' ? 'Artista' : v.area === 'filosofia' ? 'Filósofo' : 'Descoberta';
  return (
    <div className="conteudo">
      <Topo chapeu={[AREAS[v.area].curto, v.periodo].filter(Boolean).join(' · ')} titulo={v.titulo} voltar={`/explorar/${v.area}`}><p className="abertura">{v.sub}</p><p className="legenda">{i.min} min, com o tempo de pensar</p></Topo>
      <Acoes i={i} categoria={categoria} fonte={v.fontes[0][0]} />
      <CorpoVerbete v={v} />
      {semImagem && <p className="legenda">As obras deste artista ainda têm direitos reservados ou não foram incluídas. Veja-as nas instituições indicadas nas fontes.</p>}
      <Ligacoes ids={v.ligacoes} />
    </div>
  );
}
/** Ficha de análise: respostas reunidas em uma nota única, que pode ser reaberta e completada. */
function Analise({ i, campos, categoria, rotulo, fonte }: { i: Item; campos: string[]; categoria: Categoria; rotulo: string; fonte: string }) {
  const e = useEstado();
  const nota = todos(e, 'nota').find((n) => n.item === i.id && n.tags.includes('análise'));
  const [r, setR] = useState<Record<string, string>>(() => Object.fromEntries((nota?.texto ?? '').split('\n\n').map((b) => { const k = campos.find((c) => b.startsWith(c + '\n')); return k ? [k, b.slice(k.length + 1)] : ['', '']; })));
  const texto = campos.filter((c) => r[c]?.trim()).map((c) => `${c}\n${r[c].trim().replace(/\n{2,}/g, '\n')}`).join('\n\n');
  return (
    <form className="ficha" onSubmit={(ev) => {
      ev.preventDefault();
      if (!texto) return;
      const id = nota?.id ?? novoId();
      void salvarVarios([
        { tipo: 'nota', id, v: { ...(nota ?? { id, titulo: i.titulo, dia: hojeLocal(), fonte, favorito: false, colecoes: [], item: i.id, categoria, tags: ['análise'] }), texto } },
        ...(um(ler(), 'estudo', i.id) ? [] : [{ tipo: 'estudo' as const, id: i.id, v: { id: i.id, dia: hojeLocal() } }]),
      ]);
      avisar('Análise guardada no acervo.');
    }}>
      <h2>{rotulo}</h2>
      {campos.map((c) => <Campo key={c} rotulo={c}>{(a) => <textarea {...a} rows={2} value={r[c] ?? ''} onChange={(ev) => setR({ ...r, [c]: ev.target.value })} />}</Campo>)}
      <button className="botao" disabled={!texto}>Guardar análise</button>
    </form>
  );
}
export const CorpoFilme = ({ f }: { f: Filme }) => (
  <article className="verbete"><section><h2>Quem desenhou</h2><p>{f.equipe}</p></section><section><h2>Contexto</h2><p>{f.contexto}</p></section><section><h2>Ao assistir, observe</h2><ul>{f.observe.map((x) => <li key={x}>{x}</li>)}</ul></section></article>
);
export const CorpoDesfile = ({ d }: { d: Desfile }) => (
  <article className="verbete"><p className="capitular">{d.contexto}</p><section><h2>Ao assistir, observe</h2><ul>{d.observe.map((x) => <li key={x}>{x}</li>)}</ul></section></article>
);
const busca = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
export function FichaFilme({ id }: { id: string }) {
  const f = FILMES.find((x) => x.id === id), i = item(`cinema:${id}`);
  if (!f || !i) return <NaoAchei />;
  return (
    <div className="conteudo">
      <Topo chapeu={`Cinema · ${f.ano}`} titulo={f.titulo} voltar="/explorar/cinema">{f.original && <p className="original">{f.original}</p>}<p className="abertura">{f.porque}</p><p className="legenda">Direção de {f.direcao}. {f.pais}, {duracao(f.min)}.</p></Topo>
      <Acoes i={i} categoria="Filme" fonte={f.fonte[0]} />
      <CorpoFilme f={f} />
      <Analise i={i} campos={FICHA_FILME} categoria="Filme" rotulo="Ficha de análise" fonte={f.fonte[0]} />
      <section><h2>Fonte</h2><Fontes fontes={[f.fonte]} /></section>
      <Ligacoes ids={f.ligacoes} />
    </div>
  );
}
export function FichaDesfile({ id }: { id: string }) {
  const d = DESFILES.find((x) => x.id === id), i = item(`desfile:${id}`);
  if (!d || !i) return <NaoAchei />;
  return (
    <div className="conteudo">
      <Topo chapeu="Desfile como experiência cultural" titulo={d.titulo} voltar="/explorar/moda"><p className="abertura">{d.casa}</p><p className="legenda">{d.data}</p></Topo>
      <Acoes i={i} categoria="Descoberta" fonte={d.fonte[0]} />
      <CorpoDesfile d={d} />
      <p><a href={busca(`${d.casa} ${d.titulo} ${d.data} runway`)} target="_blank" rel="noreferrer">Procurar registros em vídeo</a>. Desfiles antigos podem ter apenas fotografias.</p>
      <Analise i={i} campos={PERGUNTAS_DESFILE} categoria="Descoberta" rotulo="Perguntas para assistir" fonte={d.fonte[0]} />
      <section><h2>Fonte</h2><Fontes fontes={[d.fonte]} /></section>
      <Ligacoes ids={d.ligacoes} />
    </div>
  );
}
export function FichaTese({ id }: { id: string }) {
  const t = TESES.find((x) => x.id === id);
  const [r, setR] = useState<Record<string, string>>({});
  const [ver, setVer] = useState(false);
  if (!t) return <NaoAchei />;
  const completo = PASSOS_TESE.every(([k]) => r[k]?.trim());
  return (
    <div className="conteudo tese">
      <Topo chapeu="Discorde de um filósofo" titulo={t.tese} voltar="/explorar/filosofia"><p className="legenda">Paráfrase de uma ideia de <a href={`#/verbete/${t.verbete}`}>{t.autor}</a>, a partir de {t.obra}.</p></Topo>
      <section><h2>Por que alguém pensaria assim</h2><ul>{t.argumentos.map((a) => <li key={a}>{a}</li>)}</ul></section>
      <form className="ficha" onSubmit={(e) => {
        e.preventDefault();
        if (!completo) return;
        const n = novoId();
        void salvar('nota', n, { id: n, titulo: `${t.autor}: ${t.tese}`, texto: PASSOS_TESE.map(([k, nome]) => `${nome}\n${r[k].trim()}`).join('\n\n'), categoria: 'Questionamento', tags: ['filosofia'], dia: hojeLocal(), fonte: `${t.autor}, ${t.obra}`, favorito: false, colecoes: [], item: t.verbete });
        avisar('A sua posição foi guardada no acervo.'); enviar(`/acervo/nota/${n}`);
      }}>
        {PASSOS_TESE.map(([k, nome, dica], n) => <Campo key={k} rotulo={`${n + 1}. ${nome}`} dica={dica}>{(a) => <textarea {...a} rows={3} value={r[k] ?? ''} onChange={(e) => setR({ ...r, [k]: e.target.value })} />}</Campo>)}
        {ver ? <div className="evidencia"><strong>Objeções já feitas à tese</strong><ul>{t.contrapontos.map((c) => <li key={c}>{c}</li>)}</ul></div>
          : <button type="button" className="botao claro" onClick={() => setVer(true)}>Ver objeções conhecidas</button>}
        <button className="botao" disabled={!completo}>Guardar minha posição</button>
        {!completo && <p className="legenda">Preencha os cinco passos para guardar.</p>}
      </form>
    </div>
  );
}
