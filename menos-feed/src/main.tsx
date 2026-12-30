import { createRoot } from 'react-dom/client';
import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource-variable/cormorant-garamond/wght-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import './estilos.css';
import { App } from './App';
import { iniciarLembretes } from './nucleo/lembretes';
import { iniciar } from './nucleo/loja';
import { iniciarConta } from './nucleo/sincronizar';

const raiz = createRoot(document.getElementById('raiz')!, { onCaughtError: () => console.error('Falha em uma tela.'), onUncaughtError: () => console.error('Falha no aplicativo.') });
iniciar().then(
  () => { raiz.render(<App />); iniciarLembretes(); void iniciarConta().catch(() => undefined); },
  () => raiz.render(<div className="conteudo"><h1>Não foi possível abrir os dados</h1><p>O navegador bloqueou o armazenamento. Saia da navegação anônima e tente de novo.</p></div>),
);
