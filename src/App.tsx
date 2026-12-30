import { Calendar, Check, CircleDot, Ellipsis, House } from 'lucide-react';
import { Component, useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { fecharAviso, useAviso } from './nucleo/avisos';
import { Agenda } from './telas/Agenda';
import { Carreira } from './telas/Carreira';
import { Habitos } from './telas/Habitos';
import { Mais } from './telas/Mais';
import { Metas } from './telas/Metas';
import { Painel } from './telas/Painel';
import { Revisao } from './telas/Revisao';
import { useRota } from './ui/rota';

const MENU = [['painel', 'Painel', House], ['metas', 'Metas', CircleDot], ['agenda', 'Agenda', Calendar], ['habitos', 'Hábitos', Check], ['mais', 'Mais', Ellipsis]] as const;
/** Telas internas e o item do menu a que pertencem. */
const DENTRO: Record<string, string> = { carreira: 'metas', revisao: 'agenda' };

export function App() {
  const [bruta, a, b] = useRota();
  const tela = bruta in DENTRO || MENU.some((m) => m[0] === bruta) ? bruta : 'painel';
  const menu = DENTRO[tela] ?? tela;
  const aviso = useAviso();
  const { needRefresh: [nova], updateServiceWorker } = useRegisterSW();
  useEffect(() => { scrollTo(0, 0); }, [tela, a]);
  return (
    <>
      <nav aria-label="Principal">
        <p className="marca">Meu 2027</p>
        {MENU.map(([id, nome, Icone]) => <a key={id} href={`#/${id}`} aria-current={menu === id ? 'page' : undefined}><Icone aria-hidden="true" strokeWidth={1.6} />{nome}</a>)}
      </nav>
      <Protecao key={tela}>
        <main className={tela === 'painel' ? 'painel' : undefined}>
          {tela === 'painel' && <Painel />}
          {tela === 'metas' && <Metas id={a} />}
          {tela === 'carreira' && <Carreira />}
          {tela === 'agenda' && <Agenda visao={a} arg={b} />}
          {tela === 'revisao' && <Revisao segunda={a} />}
          {tela === 'habitos' && <Habitos />}
          {tela === 'mais' && <Mais />}
        </main>
      </Protecao>
      <div className="avisos" aria-live="polite">
        {nova && <div className="aviso"><span>Há uma nova versão.</span><button type="button" onClick={() => void updateServiceWorker(true)}>Atualizar</button></div>}
        {aviso && <div className="aviso" key={aviso.n}><span>{aviso.texto}</span>{aviso.desfazer && <button type="button" onClick={() => { aviso.desfazer!(); fecharAviso(); }}>Desfazer</button>}</div>}
      </div>
    </>
  );
}
/** A falha de uma tela não derruba as outras. */
class Protecao extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() {
    return this.state.falhou ? <main><h1>Esta tela não abriu</h1><p>Seus dados continuam guardados. Baixe um backup e abra o aplicativo de novo.</p><a className="botao" href="#/mais">Ir para o backup</a></main> : this.props.children;
  }
}
