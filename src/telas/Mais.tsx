import { useRef, useState, type ChangeEvent } from 'react';
import { avisar } from '../nucleo/avisos';
import { ler as lerArquivo, montar, resumo, ultimaMudanca, type Leitura } from '../nucleo/backup';
import { dataCompleta, hojeLocal } from '../nucleo/datas';
import { ler, lerExtras, pedirPersistencia, substituirTudo, useDados, usePersistencia } from '../nucleo/loja';
import { Folha } from '../ui/Folha';
import { Entrada, Ir, Secao, Segmentos, Vazio } from '../ui/elementos';
import { ir } from '../ui/rota';
import { aplicarTema, lerTema } from '../ui/tema';

const ULTIMO = 'meu-2027-ultimo-backup';
const guardado = () => { try { return localStorage.getItem(ULTIMO); } catch { return null; } };
const arquivo = () => new File([JSON.stringify(montar(ler(), lerExtras()), null, 1)], `meu-2027-backup-${hojeLocal()}.json`, { type: 'application/json' });
const podeEnviar = () => { try { return navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }); } catch { return false; } };
const momento = (ms: number) => (ms ? new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'data não informada');
function baixar() {
  const f = arquivo(), a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function Mais() {
  const d = useDados(), p = usePersistencia(), input = useRef<HTMLInputElement>(null);
  const [lido, setLido] = useState<Extract<Leitura, { ok: true }> | null>(null);
  const [erro, setErro] = useState('');
  const [apagar, setApagar] = useState<string | null>(null);
  const [tema, setTema] = useState(lerTema);
  const [ultimo, setUltimo] = useState(guardado);
  const temDados = Object.keys(d).length > 0, atual = ultimaMudanca(d);
  const lembrar = () => { try { localStorage.setItem(ULTIMO, hojeLocal()); } catch { /* só um lembrete */ } setUltimo(hojeLocal()); };
  const backup = () => { baixar(); lembrar(); };
  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = await f.text().then(lerArquivo, (): Leitura => ({ ok: false, erro: 'Não foi possível abrir o arquivo.' }));
    setErro(r.ok ? '' : r.erro);
    if (r.ok) setLido(r);
  }
  async function restaurar() {
    if (lido && (await substituirTudo(lido.dados, lido.extras))) { setLido(null); avisar('Backup restaurado.'); ir('/painel'); }
  }
  return (
    <>
      <header><h1>Mais</h1></header>
      <ul className="lista atalhos">
        <Ir titulo="Finanças" detalhe="Mês, reserva e fila de compras" href="#/financas" />
        <Ir titulo="Estudos" detalhe="Sessões, acertos e etapas do concurso" href="#/estudos" />
        <Ir titulo="Saúde" detalhe="Registro do dia, consultas e exames" href="#/saude" />
      </ul>
      <Secao titulo="Backup">
        <p>Seus dados ficam só neste aparelho. O arquivo de backup é a sua cópia de segurança.</p>
        <p className="nota">{ultimo ? `Último backup em ${dataCompleta(ultimo)}.` : 'Nenhum backup baixado neste aparelho.'}</p>
        <div className="acoes">
          <button type="button" className="botao" disabled={!temDados} onClick={backup}>Baixar backup</button>
          {podeEnviar() && <button type="button" className="botao claro" disabled={!temDados} onClick={() => navigator.share({ files: [arquivo()] }).then(lembrar, () => {})}>Enviar arquivo</button>}
          <button type="button" className="botao claro" onClick={() => input.current?.click()}>Restaurar backup</button>
          <input ref={input} type="file" accept=".json,application/json" hidden onChange={escolher} data-testid="arquivo" />
        </div>
        {erro && <p className="erro" role="alert">{erro} Nada foi alterado.</p>}
      </Secao>
      <Secao titulo="Instalar no iPhone">
        <ol className="passos"><li>Abra este endereço no Safari.</li><li>Toque em Compartilhar e em "Adicionar à Tela de Início".</li><li>Abra o aplicativo instalado e só então restaure o backup. O iPhone separa os dados dele dos dados do Safari.</li></ol>
      </Secao>
      <Secao titulo="Armazenamento">
        <p>{p === 'sim' ? 'O navegador garantiu manter os dados neste aparelho.' : p === 'nao' ? 'O navegador não garantiu manter os dados. Instale o aplicativo na tela inicial e baixe um backup por semana.' : 'A garantia será pedida quando você registrar algo.'}</p>
        {p !== 'sim' && <button type="button" className="botao claro" onClick={() => void pedirPersistencia(true)}>Pedir garantia</button>}
      </Secao>
      <Secao titulo="Aparência"><Segmentos rotulo="Tema" valor={tema} opcoes={[['auto', 'Do aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']]} mudar={(t) => { setTema(t); aplicarTema(t); }} /></Secao>
      <Secao titulo="Apagar tudo">{temDados ? <><p>Remove todos os dados deste aparelho. Só um backup os traz de volta.</p><button type="button" className="botao claro" onClick={() => setApagar('')}>Apagar tudo</button></> : <Vazio>Não há dados neste aparelho.</Vazio>}</Secao>
      {lido && (
        <Folha titulo="Restaurar este backup?" onFechar={() => setLido(null)} onSalvar={() => void restaurar()} rotuloSalvar={temDados ? 'Substituir e restaurar' : 'Restaurar'}>
          <dl className="fatos"><div><dt>Arquivo</dt><dd>{momento(lido.em)}</dd></div>{temDados && <div><dt>Última alteração neste aparelho</dt><dd>{momento(atual)}</dd></div>}</dl>
          {temDados && lido.em < atual && <p className="erro" role="alert">O arquivo é mais antigo que os dados deste aparelho. O que foi registrado depois dele será perdido.</p>}
          <ul className="feitos">{resumo(lido.dados).map((x) => <li key={x}>{x}</li>)}</ul>
          {temDados && <><p>Os dados atuais serão substituídos.</p><button type="button" className="botao claro" onClick={backup}>Baixar os atuais antes</button></>}
        </Folha>
      )}
      {apagar !== null && (
        <Folha titulo="Apagar todos os dados?" onFechar={() => setApagar(null)} rotuloSalvar="Apagar tudo" onSalvar={() => {
          if (apagar.trim().toUpperCase() !== 'APAGAR') return avisar('Nada foi apagado. A palavra não confere.');
          void substituirTudo({}, {}).then((ok) => { if (ok) { setApagar(null); avisar('Todos os dados foram apagados.'); } });
        }}>
          <p>Esta ação não pode ser desfeita.</p>
          <button type="button" className="botao claro" onClick={backup}>Baixar backup antes</button>
          <Entrada rotulo="Digite APAGAR para confirmar" value={apagar} autoCapitalize="characters" onChange={(e) => setApagar(e.target.value)} />
        </Folha>
      )}
    </>
  );
}
