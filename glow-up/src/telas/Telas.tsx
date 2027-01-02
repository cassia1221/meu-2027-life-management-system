import { ArrowRight, Check, ChevronLeft, ChevronRight, FileDown, Pause, Play, Search, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataCompleta, dataLonga, paraDate } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { useHoje } from '../../../src/ui/hoje';
import { ir } from '../../../src/ui/rota';
import { AREAS, area as acharArea, FONTES, grupos, GUIAS, guia } from '../conteudo';
import { buscarGuias, norma, responder, type Resposta } from '../nucleo/assistente';
import { lerArquivo, montar, type Leitura } from '../nucleo/backup';
import { excluir, ler, salvar, salvarVarios, substituirTudo, useEstado } from '../nucleo/loja';
import { passosDe, type Artigo } from '../nucleo/texto';
import { DIAS, ITENS_PADRAO, ORIGENS, todos, um, type Mapa, type Origem } from '../nucleo/tipos';
import { Blocos, inline } from '../ui/Texto';
import { Credito, EscolherFoto, entregar, Linha, Obra, Salvar, TextoAuto, Topo, Voltar } from '../ui/comum';
import { Composicao, exercicioDaSemana, Ferramenta, itensDe } from './Ferramentas';
import { novoId, porDia } from '../nucleo/tipos';

/* Importação: um dossiê acrescenta, um backup substitui */
function Importar({ rotulo, classe = 'botao', aoFim }: { rotulo: string; classe?: string; aoFim?: () => void }) {
  const [l, setL] = useState<Extract<Leitura, { ok: true }> | null>(null), [erro, setErro] = useState('');
  const vazio = !Object.keys(ler()).length;
  const aplicar = async (x: Extract<Leitura, { ok: true }>) => {
    const ok = await (x.dossie ? salvarVarios(x.itens) : substituirTudo(x.itens));
    setL(null);
    if (ok) { avisar(x.dossie ? 'Dossiê importado.' : 'Backup restaurado.'); aoFim?.(); }
  };
  return (
    <>
      <label className={`${classe} arquivo`}>{rotulo}<input type="file" accept=".json,application/json" onChange={async (e) => {
        const a = e.currentTarget, f = a.files?.[0];
        if (!f) return;
        const r = lerArquivo(await f.text().catch(() => '')); a.value = '';
        if (!r.ok) { setErro(r.erro); return; }
        setErro('');
        if (vazio) void aplicar(r); else setL(r);
      }} /></label>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {l && <Folha titulo={l.dossie ? 'Importar dossiê' : 'Restaurar backup'} onFechar={() => setL(null)}><p>{l.dossie ? 'As seções, metas e itens do arquivo serão acrescentados. O que tiver o mesmo identificador será atualizado, inclusive trechos que você tenha editado. Fotos e cadastros permanecem.' : `O backup${l.em ? ` de ${new Date(l.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''} substitui tudo o que está neste aparelho.`}</p><p className="nota">{l.itens.length} registros no arquivo.</p><div className="acoes"><button type="button" className={`botao${l.dossie ? '' : ' perigo'}`} onClick={() => void aplicar(l)}>{l.dossie ? 'Importar' : 'Substituir tudo'}</button><button type="button" className="botao claro" onClick={() => setL(null)}>Cancelar</button></div></Folha>}
    </>
  );
}
export function Inicio() {
  const [nome, setNome] = useState('');
  const comecar = () => void salvarVarios([{ k: 'perfil:eu', v: { id: 'eu', nome: nome.trim(), cuidado: '' } }, ...ITENS_PADRAO.map((i) => ({ k: `item:${i.id}`, v: i }))]);
  return (
    <main className="abertura">
      <Obra id="dossie" prioridade />
      <div><p className="marca">Glow Up</p><p className="sublinha">The Art of Becoming</p><p className="frase">“Become the woman you envision.”</p>
        <Importar rotulo="Abrir com meu dossiê" />
        <form onSubmit={(e) => { e.preventDefault(); if (nome.trim()) comecar(); }}><label className="campo"><span className="rotulo">Ou comece sem ele. Como quer ser chamada?</span><input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" /></label><button className="botao claro" disabled={!nome.trim()}>Começar</button></form>
        <p className="nota">Tudo fica guardado só neste aparelho. Não há conta nem envio de dados.</p></div>
    </main>
  );
}
/* Hoje */
export function Hoje() {
  const e = useEstado(), hoje = useHoje(), p = um(e, 'perfil', 'eu'), dia = um(e, 'dia', hoje) ?? { id: hoje, feitos: [] }, [completa, setC] = useState(false);
  const d = DIAS[paraDate(hoje).getDay()], doDia = itensDe(e).filter((i) => !i.dias.length || i.dias.includes(d)), lista = doDia.filter((i) => completa || i.minimo), resto = doDia.length - doDia.filter((i) => i.minimo).length;
  const look = todos(e, 'look').find((l) => l.dias.includes(hoje)), pecas = todos(e, 'peca'), h = new Date().getHours();
  const lidos = new Set(todos(e, 'lido').map((l) => l.id)), ORDEM = ['minima', 'manha', 'densidade', 'corretivo', 'falar-menos', 'teste-luz-natural', 'office-glow', 'caimento', 'capsula', 'ondas-modelador', 'principio', 'limites'];
  const prox = guia(ORDEM.find((i) => !lidos.has(i)) ?? '') ?? GUIAS.find((g) => !lidos.has(g.id));
  const marcar = (i: Mapa['item']) => void salvar('dia', { ...dia, feitos: dia.feitos.includes(i.id) ? dia.feitos.filter((x) => x !== i.id) : [...dia.feitos, i.id] });
  return (
    <>
      <header className="capa"><Obra id="rotina" prioridade /><div><p>{dataLonga(hoje)}</p><h1>{h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}{p?.nome ? `, ${p.nome}` : ''}.</h1></div></header>
      <div className="conteudo">
        <section><h2>{completa ? 'A rotina completa' : 'O essencial de hoje'}</h2>
          <ul className="marcas">{lista.map((i) => <li key={i.id}><label className="marcar"><input type="checkbox" checked={dia.feitos.includes(i.id)} onChange={() => marcar(i)} /><span>{i.titulo}<small>{i.momento}{i.hora && `, ${i.hora}`}</small></span></label></li>)}</ul>
          {!lista.length && <p className="vazio">Nenhum item para hoje.</p>}
          <div className="acoes">{resto > 0 && <button type="button" className="texto" aria-expanded={completa} onClick={() => setC(!completa)}>{completa ? 'Ver só o essencial' : `Hoje cabe mais? Ver outros ${resto}`}</button>}<a className="texto" href="#/a/rotina/itens">Organizar</a></div></section>
        {look && <section><h2>O look de hoje</h2><p className="nota">{look.nome}</p><Composicao pecas={look.pecas.map((id) => pecas.find((x) => x.id === id)).filter((x): x is Mapa['peca'] => !!x)} /></section>}
        {prox && <section className="convite"><Obra id={prox.area} /><div><p className="nota">Próxima leitura, {prox.minutos} min</p><h2><a href={`#/guia/${prox.id}`}>{prox.titulo}</a></h2><p>{prox.resumo}</p></div></section>}
        <section><h2>Prática da semana</h2><p className="lide">{exercicioDaSemana(hoje)}.</p><a className="texto" href="#/a/presenca/pratica">Registrar uma situação</a></section>
        <section><h2>Atalhos</h2><ul className="linhas"><Linha href="/a/estilo/vestir" titulo="What to wear" sub="Looks com o que já existe no armário" /><Linha href="/passo/quinze-minutos" titulo="Beleza em quinze minutos" sub="Passo a passo com cronômetro" /><Linha href="/a/diario/mes" titulo="The woman I’m becoming" sub="A página deste mês" /></ul></section>
      </div>
    </>
  );
}
/* Áreas */
export function Areas() {
  return <div className="conteudo"><Topo titulo="Áreas" /><Busca /><ol className="sumario">{AREAS.map((a) => <li key={a.id}><a href={a.id === 'dossie' ? '#/dossie' : `#/a/${a.id}`}><Obra id={a.id} /><span><strong>{a.en}</strong><small>{a.pt}</small></span></a></li>)}</ol></div>;
}
function Busca() {
  const [q, setQ] = useState(''), t = norma(q.trim()), gs = t.length > 1 ? buscarGuias(q) : [];
  // Enquanto a palavra está incompleta, vale também o começo do título.
  const porTitulo = t.length > 1 ? GUIAS.filter((g) => norma(`${g.titulo} ${g.grupo}`).includes(t) && !gs.includes(g)) : [], r = [...porTitulo, ...gs].slice(0, 20);
  const fs = t.length > 1 ? AREAS.flatMap((a) => a.ferramentas.filter((f) => norma(`${f[1]} ${f[2]}`).includes(t)).map((f) => [a, f] as const)) : [];
  return (
    <search><label className="busca"><Search aria-hidden="true" /><span className="so-leitor">Buscar no aplicativo</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar técnica, ativo, situação" /></label>
      {t.length > 1 && <div aria-live="polite"><p className="nota">{r.length + fs.length ? `${r.length + fs.length} resultados` : 'Nada encontrado. Tente outra palavra.'}</p><ul className="linhas">{fs.map(([a, f]) => <Linha key={a.id + f[0]} href={`/a/${a.id}/${f[0]}`} titulo={f[1]} sub={`Ferramenta. ${a.pt}`} />)}{r.map((g) => <Linha key={g.id} href={`/guia/${g.id}`} titulo={g.titulo} sub={g.resumo} />)}</ul></div>}
    </search>
  );
}
function ItensDossie({ itens }: { itens: Mapa['secao']['itens'] }) {
  return (Object.keys(ORIGENS) as Origem[]).filter((t) => itens.some((i) => i.t === t)).map((t) => <div key={t} className={`origem ${t}`}><h3>{ORIGENS[t]}</h3><ul>{itens.filter((i) => i.t === t).map((i) => <li key={i.x}>{i.x}</li>)}</ul></div>);
}
export function Area({ id, sub, arg }: { id: string; sub: string; arg: string }) {
  const a = acharArea(id), e = useEstado();
  if (!a) return <Nada />;
  const f = a.ferramentas.find((x) => x[0] === sub);
  if (sub && !f) return <Nada />;
  if (f) return <div className="conteudo ferramenta"><Topo titulo={f[1]} sub={f[2]} voltar={[`/a/${id}`, a.pt]} /><Ferramenta area={id} id={f[0]} arg={arg} /></div>;
  const secoes = todos(e, 'secao').filter((s) => s.area === id).sort((x, y) => x.ordem - y.ordem), lidos = new Set(todos(e, 'lido').map((l) => l.id)), gs = grupos(id), total = gs.flatMap((g) => g[1]), n = total.filter((g) => lidos.has(g.id)).length;
  return (
    <>
      <header className="capa area"><Obra id={id} prioridade /><div><Voltar para="/areas" nome="Áreas" /><h1>{a.en}</h1><p>{a.pt}</p></div></header>
      <div className="conteudo">
        <p className="lide">{a.intro}</p>
        {a.ferramentas.length > 0 && <section><h2>Ferramentas</h2><ul className="linhas">{a.ferramentas.map(([i, t, d]) => <Linha key={i} href={`/a/${id}/${i}`} titulo={t} sub={d} />)}</ul></section>}
        {secoes.length > 0 && <section className="para-voce"><h2>Para você</h2>{secoes.map((s) => <ItensDossie key={s.id} itens={s.itens.filter((i) => i.t !== 'declarado')} />)}<a className="texto" href="#/dossie">Abrir no dossiê</a></section>}
        {gs.map(([g, l]) => <section key={g}><h2>{g.replace(/^Módulo \d+\. /, '')}</h2><ul className="linhas">{l.map((x) => <Linha key={x.id} href={`/guia/${x.id}`} titulo={x.titulo} sub={x.resumo} extra={lidos.has(x.id) ? <Check aria-label="Estudado" /> : <small>{x.minutos} min</small>} />)}</ul></section>)}
        {total.length > 0 && <div className="andamento"><progress max={total.length} value={n} aria-label="Guias estudados" /><p className="nota">{n} de {total.length} guias estudados</p></div>}
        <Credito id={id} />
      </div>
    </>
  );
}
export const Nada = () => <div className="conteudo"><Topo titulo="Página não encontrada" /><a className="botao" href="#/areas">Ver as áreas</a></div>;
/* Guia */
export function Guia({ id }: { id: string }) {
  const g = guia(id), e = useEstado(), hoje = useHoje();
  if (!g) return <Nada />;
  const a = acharArea(g.area)!, ps = passosDe(g), lido = !!um(e, 'lido', id), trilha = g.area === 'intelecto' && ps.length > 0, feitos = um(e, 'passos', id)?.feitos ?? [], todosDaArea = grupos(g.area).flatMap((x) => x[1]), i = todosDaArea.indexOf(g), prox = todosDaArea[i + 1];
  return (
    <article className="conteudo guia">
      <Topo titulo={g.titulo} sub={g.resumo} voltar={[`/a/${g.area}`, a.pt]}><p className="nota">{g.grupo}. {g.minutos} min de leitura.</p></Topo>
      <div className="acoes">{ps.length > 0 && !trilha && <a className="botao" href={`#/passo/${id}`}><Play aria-hidden="true" />Fazer passo a passo</a>}<Salvar id={id} /></div>
      <div className="prosa"><Blocos blocos={trilha ? g.blocos.filter((b) => !(b.t === 'ol' && b.itens === ps)) : g.blocos} /></div>
      {trilha && <section><h2>Seu percurso</h2>{ps.map((p) => <label key={p} className="marcar"><input type="checkbox" checked={feitos.includes(p)} onChange={() => void salvar('passos', { id, feitos: feitos.includes(p) ? feitos.filter((x) => x !== p) : [...feitos, p] })} /><span>{inline(p)}</span></label>)}</section>}
      {g.fontes.length > 0 && <section><h2>Fontes</h2><ul className="fontes">{g.fontes.map((f) => FONTES[f]).filter(Boolean).map(([n, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{n}</a></li>)}</ul></section>}
      {['pele', 'corpo'].includes(g.area) && <p className="nota">Conteúdo educativo. Não substitui consulta nem prescrição.</p>}
      <TextoAuto rotulo="Minhas anotações" valor={um(e, 'nota', id)?.texto ?? ''} onSalvar={(t) => { if (t.trim()) void salvar('nota', { id, texto: t }); else excluir('nota', id); }} />
      <div className="acoes"><button type="button" className={`botao${lido ? ' claro' : ''}`} aria-pressed={lido} onClick={() => { if (lido) excluir('lido', id); else void salvar('lido', { id, dia: hoje }); }}><Check aria-hidden="true" />{lido ? 'Estudado' : 'Marcar como estudado'}</button>{prox && <a className="texto" href={`#/guia/${prox.id}`}>Seguinte: {prox.titulo}<ArrowRight aria-hidden="true" /></a>}</div>
    </article>
  );
}
/** Uma instrução por tela, letra grande e cronômetro: para usar com as mãos ocupadas diante do espelho. */
export function Passo({ id }: { id: string }) {
  const g = guia(id), ps = g ? passosDe(g) : [], [i, setI] = useState(0), [fim, setFim] = useState<number | null>(null), [agora, setAgora] = useState(0), [resta, setResta] = useState<number | null>(null);
  useEffect(() => { if (fim === null) return; const t = setInterval(() => setAgora(Date.now()), 250); return () => clearInterval(t); }, [fim]);
  // Mantém a tela acesa durante o passo a passo, quando o aparelho permite.
  useEffect(() => {
    let trava: WakeLockSentinel | undefined, saiu = false;
    const pedir = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((w) => { if (saiu) void w.release(); else trava = w; }, () => undefined); };
    pedir(); document.addEventListener('visibilitychange', pedir);
    return () => { saiu = true; document.removeEventListener('visibilitychange', pedir); void trava?.release(); };
  }, []);
  if (!g || !ps.length) return <Nada />;
  const m = /\((\d+) min\)\s*$/.exec(ps[i]), texto = ps[i].replace(/\s*\(\d+ min\)\s*$/, ''), total = m ? Number(m[1]) * 60 : 0;
  const seg = fim !== null ? Math.max(0, Math.ceil((fim - agora) / 1000)) : resta ?? total;
  const mudar = (n: number) => { setI(n); setFim(null); setResta(null); };
  return (
    <div className="modo-passo"><header><p>{g.titulo}</p><a href={`#/guia/${id}`} aria-label="Sair do passo a passo"><X /></a></header>
      <progress max={ps.length} value={i + 1} aria-label={`Passo ${i + 1} de ${ps.length}`} />
      <main aria-live="polite"><p className="nota">{i + 1} de {ps.length}</p><h1>{inline(texto)}</h1>
        {total > 0 && <div className="crono"><b role="timer">{Math.floor(seg / 60)}:{String(seg % 60).padStart(2, '0')}</b>{seg === 0 ? <span>Tempo concluído</span> : <button type="button" className="botao claro" onClick={() => { if (fim !== null) { setResta(seg); setFim(null); } else { const t = Date.now(); setAgora(t); setFim(t + seg * 1000); } }}>{fim !== null ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}{fim !== null ? 'Pausar' : 'Iniciar tempo'}</button>}</div>}</main>
      <footer><button type="button" className="botao claro" disabled={!i} onClick={() => mudar(i - 1)}><ChevronLeft aria-hidden="true" />Anterior</button>{i < ps.length - 1 ? <button type="button" className="botao" onClick={() => mudar(i + 1)}>Próximo<ChevronRight aria-hidden="true" /></button> : <button type="button" className="botao" onClick={() => { avisar('Concluído.'); ir(`/guia/${id}`); }}>Concluir</button>}</footer>
    </div>
  );
}
/* Dossiê */
function EditarSecao({ s, onFechar }: { s: Mapa['secao']; onFechar: () => void }) {
  const [t, setT] = useState(s.titulo), [itens, setI] = useState(s.itens.map((i) => ({ ...i }))), novo = !um(ler(), 'secao', s.id), [area, setA] = useState(s.area);
  return (
    <Folha titulo={novo ? 'Nova seção' : 'Editar seção'} onFechar={onFechar} sujo={t !== s.titulo || area !== s.area || JSON.stringify(itens) !== JSON.stringify(s.itens)} onSalvar={() => { if (!t.trim()) return; void salvar('secao', { ...s, titulo: t.trim(), area, itens: itens.filter((i) => i.x.trim()) }); onFechar(); avisar('Salvo.'); }}
      perigo={!novo && <button type="button" className="botao perigo" onClick={() => { const d = excluir('secao', s.id); onFechar(); avisar('Seção excluída.', d); }}>Excluir</button>}>
      <label className="campo"><span className="rotulo">Título</span><input value={t} onChange={(e) => setT(e.target.value)} required /></label>
      <label className="campo"><span className="rotulo">Área do aplicativo</span><select value={area} onChange={(e) => setA(e.target.value)}>{AREAS.map((a) => <option key={a.id} value={a.id}>{a.pt}</option>)}</select></label>
      {itens.map((i, n) => <fieldset key={n} className="campo item-dossie"><legend className="so-leitor">Item {n + 1}</legend><select aria-label={`Origem do item ${n + 1}`} value={i.t} onChange={(e) => setI(itens.map((x, j) => (j === n ? { ...x, t: e.target.value as Origem } : x)))}>{Object.entries(ORIGENS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><textarea aria-label={`Texto do item ${n + 1}`} rows={3} value={i.x} onChange={(e) => setI(itens.map((x, j) => (j === n ? { ...x, x: e.target.value } : x)))} /></fieldset>)}
      <button type="button" className="botao claro" onClick={() => setI([...itens, { t: 'declarado', x: '' }])}>Acrescentar item</button>
    </Folha>
  );
}
export function Dossie() {
  const e = useEstado(), p = um(e, 'perfil', 'eu'), ss = [...todos(e, 'secao')].sort((a, b) => a.ordem - b.ordem), [ed, setEd] = useState<Mapa['secao'] | null>(null), [gerando, setG] = useState(false), rosto = porDia(todos(e, 'foto').filter((f) => f.tema === 'Rosto'))[0], hoje = useHoje();
  return (
    <>
      <header className="capa area"><Obra id="dossie" prioridade /><div><h1>My Dossier</h1><p>{p?.nome ? `Dossiê de ${p.nome}` : 'Meu dossiê pessoal'}</p></div></header>
      <div className="conteudo">
        <p className="lide">{acharArea('dossie')!.intro}</p>
        {!ss.length && <section><p className="vazio">O dossiê chega em um arquivo separado, porque o código deste aplicativo é público. Importe-o aqui ou escreva as seções à mão.</p><Importar rotulo="Importar dossiê" /></section>}
        {ss.length > 0 && <><div className="acoes"><button type="button" className="botao" disabled={gerando} onClick={async () => {
          setG(true);
          try { const { dossieEmPdf } = await import('../nucleo/pdf'); await entregar('glow-up-dossie.pdf', (await dossieEmPdf(ler())) as BlobPart, 'application/pdf'); } catch { avisar('Não foi possível gerar o PDF. Tente de novo.'); }
          setG(false);
        }}><FileDown aria-hidden="true" />{gerando ? 'Gerando…' : 'Exportar em PDF'}</button></div>
          <nav className="indice" aria-label="Seções do dossiê"><ol>{ss.map((s) => <li key={s.id}><button type="button" onClick={() => document.getElementById(`s-${s.id}`)?.scrollIntoView()}>{s.titulo}</button></li>)}</ol></nav></>}
        <section className="retrato">{rosto ? <img src={rosto.url} alt={`Sua foto de ${dataCompleta(rosto.dia)}`} /> : <p className="vazio">Acrescente um retrato. Ele fica só neste aparelho e não entra no PDF.</p>}<EscolherFoto rotulo={rosto ? 'Atualizar retrato' : 'Adicionar retrato'} onFoto={(url) => void salvar('foto', { id: novoId(), url, tema: 'Rosto', dia: hoje, nota: '' })} /></section>
        {ss.map((s) => <section key={s.id} id={`s-${s.id}`} className="secao"><h2>{s.titulo}</h2><ItensDossie itens={s.itens} /><div className="acoes"><button type="button" className="texto" onClick={() => setEd(s)}>Editar</button>{s.area !== 'dossie' && <a className="texto" href={`#/a/${s.area}`}>Ir para {acharArea(s.area)?.pt}</a>}</div></section>)}
        <button type="button" className="botao claro" onClick={() => setEd({ id: novoId(), area: 'dossie', titulo: '', ordem: Math.max(0, ...ss.map((s) => s.ordem)) + 1, itens: [{ t: 'declarado', x: '' }] })}>Nova seção</button>
        <Credito id="dossie" />
        {ed && <EditarSecao s={ed} onFechar={() => setEd(null)} />}
      </div>
    </>
  );
}
/* Assistente */
const EXEMPLOS = ['Como posso finalizar meu cabelo hoje?', 'Como montar um look sofisticado para o gabinete?', 'Qual a ordem dos meus produtos de skincare?', 'Como usar retinol?', 'Como reagir quando sou interrompida?', 'Como montar uma rotina de beleza de 15 minutos?'];
let conversa: { q: string; r: Resposta }[] = [];
export function Assistente() {
  const e = useEstado(), [, redesenhar] = useState(0), [q, setQ] = useState(''), fim = useRef<HTMLDivElement>(null);
  const perguntar = (t: string) => { const x = t.trim(); if (!x) return; conversa = [...conversa, { q: x, r: responder(x, e) }]; setQ(''); redesenhar((n) => n + 1); };
  useEffect(() => { if (conversa.length) fim.current?.scrollIntoView({ block: 'start' }); });
  return (
    <div className="conteudo assistente">
      <Topo titulo="Assistant" sub="Responde com o conteúdo do aplicativo, o seu dossiê e o que você cadastrou. Quando não sabe, diz." />
      {!conversa.length && <ul className="linhas">{EXEMPLOS.map((x) => <li key={x}><button type="button" className="linha" onClick={() => perguntar(x)}><span><strong>{x}</strong></span><ArrowRight aria-hidden="true" /></button></li>)}</ul>}
      <div aria-live="polite">{conversa.map((c, i) => <div key={i} className="troca" ref={i === conversa.length - 1 ? fim : undefined}><p className="pergunta">{c.q}</p><div className="resposta prosa">
        {c.r.profissional && <p className="atencao"><strong>Avaliação profissional.</strong> {c.r.profissional}</p>}{c.r.texto.map((t) => <p key={t}>{t}</p>)}{c.r.itens && <ul className="pontos">{c.r.itens.map((t) => <li key={t}>{t}</li>)}</ul>}{c.r.blocos && <Blocos blocos={c.r.blocos} />}
        {c.r.dossie && c.r.dossie.length > 0 && <div className="do-dossie"><h3>Do seu dossiê</h3>{c.r.dossie.map((t) => <p key={t}>{t}</p>)}</div>}
        {c.r.ligacoes.length > 0 && <div className="fichas">{c.r.ligacoes.map(([n, rota]) => <a key={rota} className="ficha botaozinho" href={`#${rota}`}>{n}</a>)}</div>}</div></div>)}</div>
      <form className="perguntar" onSubmit={(x) => { x.preventDefault(); perguntar(q); }}><input value={q} onChange={(x) => setQ(x.target.value)} aria-label="Sua pergunta" placeholder="Escreva sua pergunta" enterKeyHint="send" /><button className="botao" aria-label="Perguntar"><Send aria-hidden="true" /></button></form>
    </div>
  );
}
/* Salvos */
export function Salvos() {
  const e = useEstado(), de = (t: 'favorito' | 'nota' | 'lido') => todos(e, t).map((x) => guia(x.id)).filter((g): g is Artigo => !!g), fav = de('favorito'), notas = de('nota');
  return (
    <div className="conteudo"><Topo titulo="Salvos" /><Busca />
      <section><h2>Guias salvos</h2>{fav.length ? <ul className="linhas">{fav.map((g) => <Linha key={g.id} href={`/guia/${g.id}`} titulo={g.titulo} sub={acharArea(g.area)?.pt} />)}</ul> : <p className="vazio">Toque em Salvar dentro de um guia para encontrá-lo aqui.</p>}</section>
      <section><h2>Com anotações suas</h2>{notas.length ? <ul className="linhas">{notas.map((g) => <Linha key={g.id} href={`/guia/${g.id}`} titulo={g.titulo} sub={um(e, 'nota', g.id)?.texto} />)}</ul> : <p className="vazio">O que você anotar nos guias fica reunido aqui.</p>}</section>
      <section><h2>Progresso por área</h2>{AREAS.filter((a) => a.id !== 'dossie').map((a) => { const l = GUIAS.filter((g) => g.area === a.id), n = l.filter((g) => um(e, 'lido', g.id)).length; return <a key={a.id} className="andamento" href={`#/a/${a.id}`}><span>{a.pt}</span><small>{n} de {l.length}</small><progress max={l.length} value={n} aria-label={a.pt} /></a>; })}</section>
    </div>
  );
}
/* Ajustes */
export function Ajustes() {
  const e = useEstado(), p = um(e, 'perfil', 'eu') ?? { id: 'eu', nome: '', cuidado: '' }, [apagar, setA] = useState(false), nf = todos(e, 'foto').length, hoje = useHoje();
  const copia = (fotos: boolean) => void entregar(`glow-up-backup-${hoje}${fotos ? '' : '-sem-fotos'}.json`, JSON.stringify(montar(ler(), fotos)), 'application/json');
  return (
    <div className="conteudo"><Topo titulo="Ajustes" />
      <section><h2>Você</h2><TextoAuto linhas={1} rotulo="Como quer ser chamada" valor={p.nome} onSalvar={(t) => void salvar('perfil', { ...p, nome: t.trim() })} />
        <fieldset className="campo"><legend className="rotulo">Há gestação, tentativa de engravidar ou amamentação?</legend><small>Muda os avisos sobre retinoides e outros ativos.</small><div className="fichas">{([['sim', 'Sim'], ['nao', 'Não']] as const).map(([v, n]) => <button key={v} type="button" className="ficha botaozinho" aria-pressed={p.cuidado === v} onClick={() => void salvar('perfil', { ...p, cuidado: v })}>{n}</button>)}</div></fieldset></section>
      <section><h2>Backup</h2><p>Os dados existem só neste aparelho. Limpar o navegador ou remover o aplicativo apaga tudo. Uma cópia por semana basta.</p><div className="acoes"><button type="button" className="botao" onClick={() => copia(true)}>Baixar backup</button>{nf > 0 && <button type="button" className="botao claro" onClick={() => copia(false)}>Backup sem fotos</button>}</div>{nf > 0 && <p className="nota">O backup completo leva {nf} {nf === 1 ? 'foto' : 'fotos'}. Guarde em local privado e nunca envie ao GitHub.</p>}</section>
      <section><h2>Importar</h2><p>Aceita um backup, que substitui tudo, ou um dossiê, que acrescenta.</p><Importar rotulo="Escolher arquivo" classe="botao claro" /></section>
      <section><h2>Outros aplicativos</h2><ul className="linhas"><li><a className="linha" href="../"><span><strong>Meu 2027</strong><small>Metas amplas, agenda, hábitos, finanças e estudos</small></span><ArrowRight aria-hidden="true" /></a></li><li><a className="linha" href="../menos-feed/"><span><strong>Menos Feed, Mais Vida</strong><small>Arte, filosofia, psicologia e cinema</small></span><ArrowRight aria-hidden="true" /></a></li></ul></section>
      <section><h2>Apagar</h2><button type="button" className="botao perigo" onClick={() => setA(true)}>Apagar tudo deste aparelho</button></section>
      {apagar && <Folha titulo="Apagar tudo" onFechar={() => setA(false)}><p>Dossiê, fotos, guarda-roupa e registros serão apagados. Sem backup, não há como recuperar.</p><div className="acoes"><button type="button" className="botao perigo" onClick={async () => { await substituirTudo([]); ir('/hoje'); }}>Apagar tudo</button><button type="button" className="botao claro" onClick={() => setA(false)}>Cancelar</button></div></Folha>}
    </div>
  );
}
