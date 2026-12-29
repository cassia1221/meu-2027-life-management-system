import { CalendarDays, Ellipsis, LayoutDashboard, ListChecks, Target } from 'lucide-react';
import { Component, useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { fecharAviso, useAviso } from './nucleo/avisos';
import { useRota } from './ui/rota';
import { Agenda } from './telas/Agenda';
import { Habitos } from './telas/Habitos';
import { Mais } from './telas/Mais';
import { Metas } from './telas/Metas';
import { Painel } from './telas/Painel';

const MENU = [
  ['painel', 'Painel', LayoutDashboard], ['metas', 'Metas', Target], ['agenda', 'Agenda', CalendarDays],
  ['habitos', 'Hábitos', ListChecks], ['mais', 'Mais', Ellipsis],
] as const;

export function App() {
  const [bruta, a, b] = useRota();
  const tela = MENU.some((m) => m[0] === bruta) ? bruta : 'painel';
  const aviso = useAviso();
  const { needRefresh: [nova], updateServiceWorker } = useRegisterSW();
  useEffect(() => {
    scrollTo(0, 0);
    document.title = `${MENU.find((m) => m[0] === tela)![1]} · Meu 2027`;
  }, [tela, a]);
  return (
    <div className="app">
      <nav aria-label="Principal">
        <p className="marca">Meu 2027</p>
        {MENU.map(([id, nome, Icone]) => <a key={id} href={`#/${id}`} aria-current={tela === id ? 'page' : undefined}><Icone aria-hidden="true" /><span>{nome}</span></a>)}
      </nav>
      <main>
        <Protecao key={tela}>
          {tela === 'painel' && <Painel />}
          {tela === 'metas' && <Metas id={a} />}
          {tela === 'agenda' && <Agenda visao={a} arg={b} />}
          {tela === 'habitos' && <Habitos />}
          {tela === 'mais' && <Mais />}
        </Protecao>
      </main>
      <div className="avisos" aria-live="polite">
        {nova && <div className="aviso"><span>Há uma nova versão.</span><button type="button" onClick={() => void updateServiceWorker(true)}>Atualizar</button></div>}
        {aviso && <div className="aviso" key={aviso.n}><span>{aviso.texto}</span>{aviso.desfazer && <button type="button" onClick={() => { aviso.desfazer!(); fecharAviso(); }}>Desfazer</button>}</div>}
      </div>
    </div>
  );
}

/** Uma falha em uma tela não derruba as outras nem expõe dados na mensagem. */
class Protecao extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() {
    if (!this.state.falhou) return this.props.children;
    return <div className="conteudo"><h1>Esta tela não abriu</h1><p>Seus dados continuam guardados. Baixe um backup e abra o aplicativo de novo.</p><a className="botao" href="#/mais">Ir para o backup</a></div>;
  }
}
