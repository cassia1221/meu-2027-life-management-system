import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bodoni-moda/wght.css';
import '@fontsource-variable/bodoni-moda/wght-italic.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './estilos.css';
import { App } from './App';
import { iniciar } from './nucleo/loja';

const raiz = createRoot(document.getElementById('raiz')!, { onCaughtError: () => console.error('Falha em uma tela.'), onUncaughtError: () => console.error('Falha no aplicativo.') });
iniciar().then(() => raiz.render(<App />), () => raiz.render(<div className="conteudo"><h1>Não foi possível abrir os dados</h1><p>O navegador bloqueou o armazenamento. Saia da navegação anônima e tente de novo.</p></div>));
