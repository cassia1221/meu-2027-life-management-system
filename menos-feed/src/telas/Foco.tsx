import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { hojeLocal } from '../../../src/nucleo/datas';
import { Campo, Entrada } from '../../../src/ui/pecas';
import { item, verbete } from '../conteudo';
import { FILMES, DESFILES } from '../conteudo/cinema';
import { OFFLINE } from '../conteudo/programa';
import { alternar } from '../nucleo/agenda';
import { definirFoco, minutosDe, pausar, transcorrido, type Foco } from '../nucleo/foco';
import { ler, salvarVarios } from '../nucleo/loja';
import { ATIVIDADES, novoId, um, type Atividade } from '../nucleo/tipos';
import { Confirmar, enviar } from '../ui/comum';
import { CorpoVerbete, CorpoFilme, CorpoDesfile } from './Fichas';

const PERGUNTAS = ['O que você aprendeu?', 'O que mais chamou sua atenção?', 'O que você gostaria de pesquisar?', 'Você concorda com as ideias apresentadas?', 'Como esse conhecimento se conecta com algo que já conhece?'];
const relogio = (ms: number) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export function TelaFoco({ foco }: { foco: Foco }) {
  const [, tic] = useState(0);
  const [fim, setFim] = useState(false);
  const [sair, setSair] = useState(false);
  useEffect(() => { const i = setInterval(() => tic((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const ms = transcorrido(foco), passou = ms >= foco.min * 60000;
  const encerrar = () => { if (!foco.pausado) definirFoco(pausar(foco)); scrollTo(0, 0); setFim(true); };
  if (fim) return foco.modo === 'offline' ? <Volta foco={foco} /> : <Perguntas foco={foco} />;
  const marcador = (
    <div className="foco-tempo">
      <span role="timer" aria-label="Tempo decorrido">{relogio(ms)}</span><span className="legenda">de {foco.min} min</span>
      <button type="button" className="icone" aria-label={foco.pausado ? 'Continuar' : 'Pausar'} onClick={() => definirFoco(pausar(foco))}>{foco.pausado ? <Play /> : <Pause />}</button>
    </div>
  );
  const confirmar = sair && <Confirmar titulo="Sair sem registrar?" texto="O tempo desta sessão não será guardado e a atividade continuará em aberto." acao="Sair" onFechar={() => setSair(false)} onSim={() => definirFoco(null)} />;
  if (foco.modo === 'offline') {
    const o = OFFLINE[(foco.i ?? 0) % OFFLINE.length];
    return (
      <main className="offline">
        <p className="chapeu">Modo offline</p><h1>{foco.titulo || o[0]}</h1><p className="epigrafe">{o[1]}</p>
        {marcador}
        <p>{passou ? 'O tempo combinado passou. Volte quando quiser.' : 'Pode bloquear a tela e deixar o celular longe. O tempo continua contando.'}</p>
        <div className="acoes"><button type="button" className="botao sobre" onClick={encerrar}>Voltei</button><button type="button" className="botao vazado" onClick={() => setSair(true)}>Sair sem registrar</button></div>
        {confirmar}
      </main>
    );
  }
  const v = foco.item ? verbete(foco.item) : undefined;
  const filme = foco.item?.startsWith('cinema:') ? FILMES.find((f) => `cinema:${f.id}` === foco.item) : undefined;
  const desfile = foco.item?.startsWith('desfile:') ? DESFILES.find((f) => `desfile:${f.id}` === foco.item) : undefined;
  return (
    <main className="foco">
      <div className="foco-barra">{marcador}<button type="button" className="botao claro mini" onClick={() => setSair(true)}>Sair</button></div>
      <div className="conteudo">
        <header className="topo"><h1>{foco.titulo}</h1>{(v || filme) && <p className="abertura">{v?.sub ?? filme?.porque}</p>}</header>
        {v ? <CorpoVerbete v={v} foco /> : filme ? <CorpoFilme f={filme} /> : desfile ? <CorpoDesfile d={desfile} /> : <p>Use este tempo como preferir. Nenhum aviso do aplicativo aparecerá enquanto o relógio estiver correndo.</p>}
        <p role="status">{passou ? 'O tempo combinado passou. Conclua quando chegar a um bom ponto.' : ''}</p>
        <button type="button" className="botao largo" onClick={encerrar}>Concluir</button>
      </div>
      {confirmar}
    </main>
  );
}
/** Registra tempo, estudo e tarefa de uma vez só. */
function registrar(foco: Foco, min: number, atividade: Atividade, extras: Parameters<typeof salvarVarios>[0]) {
  const dia = hojeLocal(), id = novoId(), t = foco.tarefa ? um(ler(), 'tarefa', foco.tarefa) : undefined;
  void salvarVarios([
    { tipo: 'sessao', id, v: { id, dia, min, atividade, nota: foco.titulo, ...(foco.item ? { item: foco.item } : {}) } },
    ...(foco.item && !um(ler(), 'estudo', foco.item) ? [{ tipo: 'estudo' as const, id: foco.item, v: { id: foco.item, dia } }] : []),
    ...(t && foco.dia && !t.feitas.includes(foco.dia) ? [{ tipo: 'tarefa' as const, id: t.id, v: alternar(t, foco.dia) }] : []),
    ...extras,
  ]);
  definirFoco(null);
}
function Perguntas({ foco }: { foco: Foco }) {
  const [r, setR] = useState<string[]>(PERGUNTAS.map(() => ''));
  const [min, setMin] = useState(String(minutosDe(foco)));
  const i = foco.item ? item(foco.item) : undefined;
  const concluir = () => {
    const texto = PERGUNTAS.map((p, n) => (r[n].trim() ? `${p}\n${r[n].trim()}` : '')).filter(Boolean).join('\n\n'), id = novoId();
    registrar(foco, Math.max(1, Number(min) || 1), 'estudo', texto ? [{ tipo: 'nota', id, v: { id, titulo: foco.titulo, texto, categoria: 'Reflexão', tags: ['estudo'], dia: hojeLocal(), fonte: '', favorito: false, colecoes: [], ...(i ? { item: i.id } : {}) } }] : []);
    avisar(texto ? 'Atividade concluída e respostas guardadas no acervo.' : 'Atividade concluída.');
    enviar('/home');
  };
  return (
    <main className="foco"><form className="conteudo" onSubmit={(e) => { e.preventDefault(); concluir(); }}>
      <header className="topo"><p className="chapeu">{foco.titulo}</p><h1>Antes de seguir</h1><p className="abertura">Responda só ao que fizer sentido. O que escrever ficará no seu acervo.</p></header>
      {PERGUNTAS.map((p, n) => <Campo key={p} rotulo={p}>{(a) => <textarea {...a} rows={3} value={r[n]} onChange={(e) => setR(r.map((x, k) => (k === n ? e.target.value : x)))} />}</Campo>)}
      <Entrada rotulo="Minutos dedicados" type="number" inputMode="numeric" min={1} max={600} required value={min} onChange={(e) => setMin(e.target.value)} />
      <div className="acoes"><button className="botao">Guardar e concluir</button><button type="button" className="botao claro" onClick={() => definirFoco(null)}>Descartar</button></div>
    </form></main>
  );
}
function Volta({ foco }: { foco: Foco }) {
  const [texto, setTexto] = useState('');
  const [atividade, setAtividade] = useState<Atividade>('presencial');
  const [museu, setMuseu] = useState(false);
  const [min, setMin] = useState(String(Math.max(1, Math.round(transcorrido(foco) / 60000))));
  return (
    <main className="foco"><form className="conteudo" onSubmit={(e) => {
      e.preventDefault();
      const id = novoId();
      registrar(foco, Math.max(1, Number(min) || 1), atividade, texto.trim() || museu ? [{ tipo: 'nota', id, v: { id, titulo: foco.titulo.replace(/\.$/, ''), texto: texto.trim(), categoria: 'Experiência', tags: ['fora da tela'], dia: hojeLocal(), fonte: '', favorito: false, colecoes: [], museu } }] : []);
      avisar('Experiência registrada.'); enviar('/menosfeed');
    }}>
      <header className="topo"><p className="chapeu">Bem-vinda de volta</p><h1>Como foi?</h1></header>
      <Campo rotulo="O que ficou desse tempo?" dica="Opcional. Uma linha já basta.">{(a) => <textarea {...a} rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} />}</Campo>
      <Campo rotulo="Tipo de atividade">{(a) => <select {...a} value={atividade} onChange={(e) => setAtividade(e.target.value as Atividade)}>{(Object.keys(ATIVIDADES) as Atividade[]).filter((x) => x !== 'redes').map((x) => <option key={x} value={x}>{ATIVIDADES[x]}</option>)}</select>}</Campo>
      <label className="linha-check"><input type="checkbox" checked={museu} onChange={(e) => setMuseu(e.target.checked)} />Visitei um museu ou uma exposição</label>
      <Entrada rotulo="Minutos" type="number" inputMode="numeric" min={1} max={1440} required value={min} onChange={(e) => setMin(e.target.value)} />
      <div className="acoes"><button className="botao">Registrar</button><button type="button" className="botao claro" onClick={() => definirFoco(null)}>Não registrar</button></div>
    </form></main>
  );
}
