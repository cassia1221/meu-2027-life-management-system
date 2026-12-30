import { BookOpen, CalendarDays, Ellipsis, HeartPulse, LayoutDashboard, ListChecks, Target, Wallet } from 'lucide-react';
import { Component, useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { fecharAviso, useAviso } from './nucleo/avisos';
import { useRota } from './ui/rota';
import { Agenda } from './telas/Agenda';
import { Estudos } from './telas/Estudos';
import { Financas } from './telas/Financas';
import { Saude } from './telas/Saude';
import { Habitos } from './telas/Habitos';
import { Mais } from './telas/Mais';
import { Metas } from './telas/Metas';
import { Painel } from './telas/Painel';

const MENU = [
  ['painel', 'Painel', LayoutDashboard], ['metas', 'Metas', Target], ['agenda', 'Agenda', CalendarDays],
  ['habitos', 'Hábitos', ListChecks], ['financas', 'Finanças', Wallet], ['estudos', 'Estudos', BookOpen],
  ['saude', 'Saúde', HeartPulse], ['mais', 'Mais', Ellipsis],
] as const;
/** No celular, estas telas ficam dentro de "Mais". */
const EM_MAIS: string[] = ['financas', 'estudos', 'saude'];

export function App() {
  const [bruta, a, b] = useRota();
  const tela = MENU.some((m) => m[0] === bruta) ? bruta : 'painel';
  const aviso = useAviso();
  const { needRefresh: [nova], updateServiceWorker } = useRegisterSW();
  useEffect(() => {
    scrollTo(0, 0);
    document.title = `${MENU.find((m) => m[0] === tela)![1]} · Meu 2027`;
  }, [tela, tela === 'financas' ? '' : a]);
  return (
    <div className="app">
      <nav aria-label="Principal">
        <p className="marca">Meu 2027</p>
        {MENU.map(([id, nome, Icone]) => <a key={id} href={`#/${id}`} className={EM_MAIS.includes(id) ? 'em-mais' : id === 'mais' && EM_MAIS.includes(tela) ? 'dentro' : undefined} aria-current={tela === id ? 'page' : undefined}><Icone aria-hidden="true" /><span>{nome}</span></a>)}
      </nav>
      <main>
        <Protecao key={tela}>
          {tela === 'painel' && <Painel />}
          {tela === 'metas' && <Metas id={a} />}
          {tela === 'agenda' && <Agenda visao={a} arg={b} />}
          {tela === 'habitos' && <Habitos />}
          {tela === 'financas' && <Financas arg={a} />}
          {tela === 'estudos' && <Estudos />}
          {tela === 'saude' && <Saude />}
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
