import { Bookmark, House, LayoutGrid, MessageCircle, Settings, UserRound } from 'lucide-react';
import { Component, useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { fecharAviso, useAviso } from '../../src/nucleo/avisos';
import { useRota } from '../../src/ui/rota';
import { area, AREAS, guia } from './conteudo';
import { useEstado } from './nucleo/loja';
import { um } from './nucleo/tipos';
import { Ajustes, Area, Areas, Assistente, Dossie, Guia, Hoje, Inicio, Nada, Passo, Salvos } from './telas/Telas';

const MENU = [['hoje', 'Hoje', House], ['areas', 'Áreas', LayoutGrid], ['dossie', 'Dossiê', UserRound], ['assistente', 'Assistant', MessageCircle], ['salvos', 'Salvos', Bookmark]] as const;

export function App() {
  const [bruta, a = '', b = '', c = ''] = useRota(), e = useEstado(), aviso = useAviso();
  const { needRefresh: [nova], updateServiceWorker } = useRegisterSW();
  const tela = bruta || 'hoje', ativo = tela === 'a' || tela === 'guia' ? 'areas' : tela;
  const chave = `${tela}/${a}/${b === 'vestir' ? b : `${b}/${c}`}`;
  useEffect(() => { scrollTo(0, 0); }, [chave]);
  const nome = tela === 'a' ? area(a)?.ferramentas.find((f) => f[0] === b)?.[1] ?? area(a)?.en : tela === 'guia' || tela === 'passo' ? guia(a)?.titulo : MENU.find((m) => m[0] === tela)?.[1] ?? 'Ajustes';
  useEffect(() => { document.title = `${nome ?? 'Glow Up'} · Glow Up`; }, [nome]);
  const avisos = <div className="avisos" aria-live="polite">{nova && <div className="aviso"><span>Há uma nova versão.</span><button type="button" onClick={() => void updateServiceWorker(true)}>Atualizar</button></div>}{aviso && <div className="aviso" key={aviso.n}><span>{aviso.texto}</span>{aviso.desfazer && <button type="button" onClick={() => { aviso.desfazer!(); fecharAviso(); }}>Desfazer</button>}</div>}</div>;
  if (!um(e, 'perfil', 'eu')) return <><Protecao><Inicio /></Protecao>{avisos}</>;
  if (tela === 'passo') return <><Protecao key={chave}><Passo id={a} /></Protecao>{avisos}</>;
  return (
    <div className="app">
      <a className="pular" href="#conteudo" onClick={(ev) => { ev.preventDefault(); document.getElementById('conteudo')?.focus(); }}>Ir para o conteúdo</a>
      <nav className="principal" aria-label="Principal"><p className="marca">Glow Up<small>The Art of Becoming</small></p>
        {MENU.map(([id, n, I]) => <a key={id} href={`#/${id}`} aria-current={ativo === id ? 'page' : undefined}><I aria-hidden="true" /><span>{n}</span></a>)}
        <ul className="so-largo">{AREAS.slice(1).map((x) => <li key={x.id}><a href={`#/a/${x.id}`} aria-current={(tela === 'a' && a === x.id) || (tela === 'guia' && guia(a)?.area === x.id) ? 'page' : undefined}>{x.en}</a></li>)}</ul>
      </nav>
      <a className="engrenagem" href="#/ajustes" aria-label="Ajustes"><Settings aria-hidden="true" /></a>
      <main id="conteudo" tabIndex={-1}><Protecao key={chave}>
        {tela === 'hoje' ? <Hoje /> : tela === 'areas' ? <Areas /> : tela === 'a' ? (a === 'dossie' ? <Dossie /> : <Area id={a} sub={b} arg={c} />) : tela === 'guia' ? <Guia id={a} /> : tela === 'dossie' ? <Dossie /> : tela === 'assistente' ? <Assistente /> : tela === 'salvos' ? <Salvos /> : tela === 'ajustes' ? <Ajustes /> : <Nada />}
      </Protecao></main>{avisos}
    </div>
  );
}
/** Uma falha em uma tela não derruba as outras nem expõe dados na mensagem. */
class Protecao extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() {
    if (!this.state.falhou) return this.props.children;
    return <div className="conteudo"><h1>Esta tela não abriu</h1><p>Seus dados continuam guardados. Baixe um backup nos ajustes e abra o aplicativo de novo.</p><a className="botao" href="#/ajustes" onClick={() => setTimeout(() => location.reload(), 50)}>Ir para os ajustes</a></div>;
  }
}
