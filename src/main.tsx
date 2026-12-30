import { createRoot } from 'react-dom/client';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './estilos.css';
import { App } from './App';
import { iniciar, ler, pedirPersistencia } from './nucleo/loja';
import { aplicarTema, lerTema } from './ui/tema';

aplicarTema(lerTema());
// Os avisos de erro são genéricos: nenhum dado pessoal vai para o registro do navegador.
const raiz = createRoot(document.getElementById('raiz')!, { onCaughtError: () => console.error('Falha em uma tela.'), onUncaughtError: () => console.error('Falha no aplicativo.') });
iniciar().then(
  () => { if (Object.keys(ler()).length) void pedirPersistencia(); raiz.render(<App />); },
  () => raiz.render(<main><h1>Não foi possível abrir os dados</h1><p>O navegador bloqueou o armazenamento. Saia da navegação anônima e tente de novo.</p></main>),
);
