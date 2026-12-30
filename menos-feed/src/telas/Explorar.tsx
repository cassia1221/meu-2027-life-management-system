import { Search } from 'lucide-react';
import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { AREAS, buscar, daArea, item, type Area, type Verbete } from '../conteudo';
import { DESFILES, FILMES } from '../conteudo/cinema';
import { OBRAS } from '../conteudo/obras';
import { TESES } from '../conteudo/programa';
import { duracao } from '../nucleo/agenda';
import { useEstado } from '../nucleo/loja';
import { aleatoria, sugestoes } from '../nucleo/recomendar';
import { perfil, todos } from '../nucleo/tipos';
import { Capa, Cartao, Credito, Figura, Topo, enviar } from '../ui/comum';

const CAPAS: Record<Area, string> = { psicologia: 'freud', filosofia: 'socrates', arte: 'impressionismo', artistas: 'van-gogh', moda: 'historia-da-moda', cinema: 'cinema:metropolis', curiosidades: 'mitologia' };
let ultima = '';
export function Explorar({ secao }: { secao: string }) {
  if (secao in AREAS) return <TelaArea area={secao as Area} />;
  if (secao === 'galeria') return <Galeria />;
  return <Indice />;
}
function Descobrir() {
  const est = todos(useEstado(), 'estudo');
  return <button type="button" className="botao largo descobrir" onClick={() => { const i = aleatoria(est, ultima); ultima = i.id; enviar(i.rota); }}>Não conheço isso. Quero descobrir.</button>;
}
function Indice() {
  const [q, setQ] = useState('');
  const e = useEstado(), est = todos(e, 'estudo'), vistos = new Set(est.map((x) => x.id));
  const achados = buscar(q), rec = sugestoes(est, perfil(e)?.interesses ?? []);
  return (
    <div className="conteudo">
      <Topo chapeu="Academia de repertório" titulo="Explorar" />
      <div className="busca"><Search aria-hidden="true" /><input type="search" aria-label="Pesquisar no catálogo" placeholder="Pesquisar pessoa, movimento ou ideia" value={q} onChange={(x) => setQ(x.target.value)} /></div>
      {q.trim().length > 1 ? (achados.length ? <div className="lista-cartoes" aria-live="polite">{achados.map((i) => <Cartao key={i.id} item={i} visto={vistos.has(i.id)} />)}</div>
        : <p className="vazio">Nada com “{q.trim()}” no catálogo. Que tal criar uma <a href="#/acervo/nova">anotação</a> para pesquisar depois?</p>)
        : <>
          <section className="acaso"><p>Uma referência ao acaso, para ler e pensar em cerca de cinco minutos.</p><Descobrir /></section>
          <div className="areas">{(Object.keys(AREAS) as Area[]).map((a) => { const i = item(CAPAS[a])!; return <a key={a} href={`#/explorar/${a}`}><Capa item={{ ...i, titulo: AREAS[a].nome, area: a }} /><h2>{AREAS[a].nome}</h2><p>{AREAS[a].frase}</p></a>; })}
            {OBRAS.length > 0 && <a href="#/explorar/galeria"><Figura obra={OBRAS[OBRAS.length >> 1]} /><h2>Galeria</h2><p>{OBRAS.length} obras em domínio público para olhar com calma.</p></a>}</div>
          {rec.length > 0 && <section aria-labelledby="t-rec"><div className="secao-topo"><h2 id="t-rec">Caminhos a partir do que você já viu</h2></div><div className="lista-cartoes">{rec.map((s) => <Cartao key={s.item.id} item={s.item} motivo={s.motivo} />)}</div></section>}
        </>}
    </div>
  );
}
function Trilhas({ vs, vistos }: { vs: Verbete[]; vistos: Set<string> }) {
  const grupos = [...new Set(vs.map((v) => v.trilha))];
  return <>{grupos.map((g) => <section key={g}><div className="secao-topo"><h2>{g}</h2><span className="legenda">{vs.filter((v) => v.trilha === g && vistos.has(v.id)).length} de {vs.filter((v) => v.trilha === g).length}</span></div>
    <ol className="trilha">{vs.filter((v) => v.trilha === g).map((v) => <li key={v.id} className={vistos.has(v.id) ? 'visto' : undefined}><a href={`#/verbete/${v.id}`}><strong>{v.titulo}</strong><span>{v.sub}</span>{vistos.has(v.id) && <span className="so-leitor">Estudado</span>}</a></li>)}</ol></section>)}</>;
}
function TelaArea({ area }: { area: Area }) {
  const e = useEstado(), vistos = new Set(todos(e, 'estudo').map((x) => x.id)), a = AREAS[area], vs = daArea(area);
  const teses = area === 'filosofia' && <section className="convite"><p className="chapeu">Exercício</p><h2>Discorde de um filósofo</h2><p>Compreenda uma tese, encontre os seus argumentos e construa uma posição sua.</p><ul className="teses">{TESES.map((t) => <li key={t.id}><a href={`#/tese/${t.id}`}><span>{t.autor}</span>{t.tese}</a></li>)}</ul></section>;
  return (
    <div className="conteudo">
      <Topo titulo={a.nome} voltar="/explorar"><p className="abertura">{a.frase}</p></Topo>
      {area === 'arte' ? <ol className="linha-tempo">{vs.map((v) => <li key={v.id} className={vistos.has(v.id) ? 'visto' : undefined}><a href={`#/verbete/${v.id}`}><Capa item={item(v.id)!} /><div><p className="chapeu">{v.periodo}{vistos.has(v.id) && ' · estudado'}</p><h2>{v.titulo}</h2><p>{v.sub}</p></div></a></li>)}</ol>
        : area === 'artistas' ? <div className="grade-artistas">{vs.map((v) => <a key={v.id} href={`#/verbete/${v.id}`}><Capa item={item(v.id)!} /><h2>{v.titulo}</h2><p className="legenda">{v.periodo}{vistos.has(v.id) && ', estudado'}</p></a>)}</div>
        : area === 'cinema' ? <ol className="trilha">{FILMES.map((f) => <li key={f.id} className={vistos.has(`cinema:${f.id}`) ? 'visto' : undefined}><a href={`#/filme/${f.id}`}><strong>{f.titulo}</strong><span>{f.direcao}, {f.ano}, {duracao(f.min)}</span><span>{f.porque}</span></a></li>)}</ol>
        : <>{area === 'curiosidades' && <Descobrir />}<Trilhas vs={vs} vistos={vistos} /></>}
      {teses}
      {area === 'moda' && <section><div className="secao-topo"><h2>Desfile como experiência cultural</h2></div><ol className="trilha">{DESFILES.map((d) => <li key={d.id} className={vistos.has(`desfile:${d.id}`) ? 'visto' : undefined}><a href={`#/desfile/${d.id}`}><strong>{d.titulo}</strong><span>{d.casa}. {d.data}</span></a></li>)}</ol></section>}
      {area === 'psicologia' && <p className="legenda">Conteúdo educativo. Não substitui avaliação nem acompanhamento profissional.</p>}
    </div>
  );
}
/** Uma obra por vez: a galeria tem começo e fim e não rola sem parar. */
function Galeria() {
  const [n, setN] = useState(0);
  if (!OBRAS.length) return <div className="conteudo"><Topo titulo="Galeria" voltar="/explorar" /><p>As imagens ainda não foram incluídas.</p></div>;
  const o = OBRAS[n], alvo = item(o.itens[0]);
  return (
    <div className="conteudo">
      <Topo titulo="Galeria" voltar="/explorar"><p className="legenda">Obra {n + 1} de {OBRAS.length}</p></Topo>
      <figure className="parede" key={o.id}><Figura obra={o} prioridade /><Credito o={o} /></figure>
      {alvo && <p>Leia mais em <a href={`#${alvo.rota}`}>{alvo.titulo}</a>.</p>}
      <div className="acoes"><button type="button" className="botao claro" disabled={!n} onClick={() => setN(n - 1)}>Anterior</button><button type="button" className="botao" onClick={() => { if (n < OBRAS.length - 1) setN(n + 1); else { setN(0); avisar('Você percorreu toda a galeria.'); } }}>{n < OBRAS.length - 1 ? 'Próxima obra' : 'Recomeçar'}</button></div>
    </div>
  );
}
