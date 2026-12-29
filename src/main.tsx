import { createRoot } from 'react-dom/client';
import './estilos.css';
import { App } from './App';
import { iniciar, ler, pedirPersistencia } from './nucleo/loja';
import { aplicarTema, lerTema } from './ui/tema';

aplicarTema(lerTema());
// O React registra erros no console; aqui só vai o aviso genérico, sem conteúdo.
const raiz = createRoot(document.getElementById('raiz')!, { onCaughtError: () => console.error('Falha em uma tela.'), onUncaughtError: () => console.error('Falha no aplicativo.') });
iniciar().then(
  () => { if (Object.keys(ler()).length) void pedirPersistencia(); raiz.render(<App />); },
  () => raiz.render(<div className="conteudo"><h1>Não foi possível abrir os dados</h1><p>O navegador bloqueou o armazenamento. Saia da navegação anônima e tente de novo.</p></div>),
);
