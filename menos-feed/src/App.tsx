import { BookMarked, CalendarDays, Compass, House, Leaf } from 'lucide-react';
import { Component, useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { avisar, fecharAviso, useAviso } from '../../src/nucleo/avisos';
import { useRota } from '../../src/ui/rota';
import { useFoco } from './nucleo/foco';
import { useEstado } from './nucleo/loja';
import { perfil } from './nucleo/tipos';
import { Acervo } from './telas/Acervo';
import { Ajustes } from './telas/Ajustes';
import { Explorar } from './telas/Explorar';
import { FichaDesfile, FichaFilme, FichaTese, FichaVerbete } from './telas/Fichas';
import { TelaFoco } from './telas/Foco';
import { Home } from './telas/Home';
import { Inicio } from './telas/Inicio';
import { Jornada } from './telas/Jornada';
import { MenosFeed } from './telas/MenosFeed';
import { Mes } from './telas/Mes';

const MENU = [['home', 'Home', House], ['jornada', 'Minha jornada', CalendarDays], ['explorar', 'Explorar', Compass], ['acervo', 'Meu acervo', BookMarked], ['menosfeed', 'Menos feed', Leaf]] as const;
/** A que área da navegação pertence cada tela interna. */
const PAI: Record<string, string> = { verbete: 'explorar', filme: 'explorar', desfile: 'explorar', tese: 'explorar', mes: 'jornada', ajustes: '' };

export function App() {
  const [bruta, a = '', b = ''] = useRota();
  const e = useEstado(), foco = useFoco(), aviso = useAviso();
  const { needRefresh: [nova], updateServiceWorker } = useRegisterSW();
  const p = perfil(e);
  const tela = MENU.some((m) => m[0] === bruta) || bruta in PAI ? bruta : 'home';
  const ativo = PAI[tela] ?? tela;
  useEffect(() => {
    if (/access_token=|error_description=/.test(location.hash)) { // retorno do link de confirmação de e-mail
      const ok = location.hash.includes('access_token=');
      history.replaceState(null, '', '#/ajustes');
      dispatchEvent(new HashChangeEvent('hashchange'));
      avisar(ok ? 'E-mail confirmado. Agora entre com a sua senha.' : 'O link expirou. Peça um novo cadastro.');
    }
  }, []);
  // As visões do calendário e da lista mudam sem perder a posição; as demais telas abrem no início.
  const chave = tela === 'jornada' || tela === 'acervo' ? tela : `${tela}/${a}/${b}`;
  useEffect(() => { scrollTo(0, 0); }, [chave, !!foco]);
  useEffect(() => { document.title = `${MENU.find((m) => m[0] === ativo)?.[1] ?? 'Ajustes'} · Menos Feed, Mais Vida`; }, [ativo]);

  const avisos = (
    <div className="avisos" aria-live="polite">
      {nova && !foco && <div className="aviso"><span>Há uma nova versão.</span><button type="button" onClick={() => void updateServiceWorker(true)}>Atualizar</button></div>}
      {aviso && <div className="aviso" key={aviso.n}><span>{aviso.texto}</span>{aviso.desfazer && <button type="button" onClick={() => { aviso.desfazer!(); fecharAviso(); }}>Desfazer</button>}</div>}
    </div>
  );
  if (!p && tela !== 'ajustes') return <><Protecao><Inicio /></Protecao>{avisos}</>;
  if (foco) return <><Protecao><TelaFoco foco={foco} /></Protecao>{avisos}</>;
  return (
    <div className="app">
      <a className="pular" href="#conteudo" onClick={(ev) => { ev.preventDefault(); document.getElementById('conteudo')?.focus(); }}>Ir para o conteúdo</a>
      <nav aria-label="Principal">
        <p className="marca">Menos feed,<br /><em>mais vida</em></p>
        {MENU.map(([id, nome, Icone]) => <a key={id} href={`#/${id}`} aria-current={ativo === id ? 'page' : undefined}><Icone aria-hidden="true" /><span>{nome}</span></a>)}
      </nav>
      <main id="conteudo" tabIndex={-1}>
        <Protecao key={chave}>
          {tela === 'home' && <Home />}
          {tela === 'jornada' && <Jornada visao={a} arg={b} />}
          {tela === 'mes' && <Mes n={Number(a)} />}
          {tela === 'explorar' && <Explorar secao={a} />}
          {tela === 'verbete' && <FichaVerbete id={a} />}
          {tela === 'filme' && <FichaFilme id={a} />}
          {tela === 'desfile' && <FichaDesfile id={a} />}
          {tela === 'tese' && <FichaTese id={a} />}
          {tela === 'acervo' && <Acervo secao={a} id={b} />}
          {tela === 'menosfeed' && <MenosFeed />}
          {tela === 'ajustes' && <Ajustes />}
        </Protecao>
      </main>
      {avisos}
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
