import { BookOpen, ChevronRight, Download, HeartPulse, Share2, Upload, Wallet } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { avisar } from '../nucleo/avisos';
import { ler as lerBackup, montar, resumo, type Leitura } from '../nucleo/backup';
import { dataCompleta, deDate, hojeLocal } from '../nucleo/datas';
import { ler, lerExtras, pedirPersistencia, substituirTudo, useDados, usePersistencia } from '../nucleo/loja';
import { Folha } from '../ui/Folha';
import { Entrada, Secao, Segmentos } from '../ui/pecas';
import { aplicarTema, lerTema, type Tema } from '../ui/tema';
import { ir } from '../ui/rota';

const ULTIMO = 'meu-2027-ultimo-backup';
const arquivo = () => new File([JSON.stringify(montar(ler(), lerExtras()), null, 1)], `meu-2027-backup-${hojeLocal()}.json`, { type: 'application/json' });
const lembrar = () => { try { localStorage.setItem(ULTIMO, hojeLocal()); } catch { /* só um lembrete */ } };
function baixar() {
  const f = arquivo();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  lembrar();
}
const podeCompartilhar = () => { try { return !!navigator.canShare?.({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }); } catch { return false; } };

export function Mais() {
  const d = useDados();
  const p = usePersistencia();
  const input = useRef<HTMLInputElement>(null);
  const [lido, setLido] = useState<Extract<Leitura, { ok: true }> | null>(null);
  const [erro, setErro] = useState('');
  const [apagar, setApagar] = useState(false);
  const [palavra, setPalavra] = useState('');
  const [tema, setTema] = useState<Tema>(lerTema);
  const [ultimo, setUltimo] = useState(() => { try { return localStorage.getItem(ULTIMO); } catch { return null; } });
  const temDados = Object.keys(d).length > 0;
  const fazerBackup = () => { baixar(); setUltimo(hojeLocal()); };

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErro('');
    try {
      const r = lerBackup(await f.text());
      if (r.ok) setLido(r); else setErro(r.erro);
    } catch { setErro('Não foi possível abrir o arquivo.'); }
  }
  async function restaurar() {
    if (lido && (await substituirTudo(lido.dados, lido.extras))) { setLido(null); avisar('Backup restaurado.'); ir('/painel'); }
  }
  const dataLido = lido?.em && !Number.isNaN(Date.parse(lido.em)) ? dataCompleta(deDate(new Date(lido.em))) : '';
  return (
    <>
      <header className="titulo"><h1>Mais</h1></header>
      <div className="conteudo estreito">
        <ul className="lista atalhos">
          <li><a className="linha-botao" href="#/financas"><Wallet /><span>Finanças<small>Mês, reserva e fila de compras</small></span><ChevronRight /></a></li>
          <li><a className="linha-botao" href="#/estudos"><BookOpen /><span>Estudos<small>Sessões, acertos e etapas do concurso</small></span><ChevronRight /></a></li>
          <li><a className="linha-botao" href="#/saude"><HeartPulse /><span>Saúde<small>Registro do dia, consultas e exames</small></span><ChevronRight /></a></li>
        </ul>
        <Secao titulo="Backup">
          <p>Seus dados ficam só neste aparelho. O arquivo de backup é a única cópia de segurança.</p>
          <p className="legenda">{ultimo ? `Último backup baixado em ${dataCompleta(ultimo)}.` : 'Nenhum backup baixado neste aparelho.'}</p>
          <div className="acoes">
            <button type="button" className="botao" disabled={!temDados} onClick={fazerBackup}><Download />Baixar backup</button>
            {podeCompartilhar() && <button type="button" className="botao claro" disabled={!temDados} onClick={() => navigator.share({ files: [arquivo()] }).then(() => { lembrar(); setUltimo(hojeLocal()); }, () => {})}><Share2 />Enviar arquivo</button>}
            <button type="button" className="botao claro" onClick={() => input.current?.click()}><Upload />Restaurar backup</button>
            <input ref={input} type="file" accept=".json,application/json" hidden onChange={escolher} data-testid="arquivo" />
          </div>
          {erro && <p className="erro" role="alert">{erro} Nada foi alterado.</p>}
        </Secao>
        <Secao titulo="Armazenamento">
          <p>{p === 'sim' ? 'O navegador garantiu manter os dados neste aparelho.' : p === 'nao' ? 'O navegador ainda não garantiu manter os dados. Instale o aplicativo na tela inicial, peça de novo e faça backup toda semana.' : 'A garantia de armazenamento será pedida quando você registrar algo.'}</p>
          {p !== 'sim' && <button type="button" className="botao claro" onClick={() => void pedirPersistencia(true)}>Pedir garantia</button>}
        </Secao>
        <Secao titulo="Aparência">
          <Segmentos rotulo="Tema" valor={tema} opcoes={[['auto', 'Do aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']]} mudar={(t) => { setTema(t); aplicarTema(t); }} />
        </Secao>
        <Secao titulo="Instalar no celular">
          <dl className="fatos">
            <div><dt>iPhone</dt><dd>Abra no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Depois, restaure o backup já no aplicativo instalado.</dd></div>
            <div><dt>Android</dt><dd>Abra no Chrome, toque no menu de três pontos e em "Instalar aplicativo" ou "Adicionar à tela inicial".</dd></div>
          </dl>
        </Secao>
        {temDados && (
          <Secao titulo="Apagar tudo">
            <p>Remove todos os dados deste aparelho. Só um backup pode trazê-los de volta.</p>
            <button type="button" className="botao claro" onClick={() => { setPalavra(''); setApagar(true); }}>Apagar tudo</button>
          </Secao>
        )}
      </div>
      {lido && (
        <Folha titulo="Restaurar este backup?" onFechar={() => setLido(null)} onSalvar={() => void restaurar()} rotuloSalvar={temDados ? 'Substituir e restaurar' : 'Restaurar'}>
          {dataLido && <p>Arquivo de {dataLido}.</p>}
          <ul className="lista resumo">{resumo(lido.dados).map((x) => <li key={x}>{x}</li>)}</ul>
          {temDados && <><p className="nota">Os dados atuais deste aparelho serão substituídos.</p><button type="button" className="botao claro" onClick={fazerBackup}><Download />Baixar os atuais antes</button></>}
        </Folha>
      )}
      {apagar && (
        <Folha titulo="Apagar todos os dados?" onFechar={() => setApagar(false)} rotuloSalvar="Apagar tudo"
          onSalvar={() => { if (palavra.trim().toUpperCase() === 'APAGAR') void substituirTudo({}, {}).then((ok) => { if (ok) { setApagar(false); avisar('Todos os dados foram apagados.'); } }); else setErro('digite'); }}>
          <p>Esta ação não pode ser desfeita.</p>
          <button type="button" className="botao claro" onClick={fazerBackup}><Download />Baixar backup antes</button>
          <Entrada rotulo="Digite APAGAR para confirmar" value={palavra} autoCapitalize="characters" erro={erro === 'digite' ? 'Digite a palavra APAGAR.' : null} onChange={(e) => { setPalavra(e.target.value); setErro(''); }} />
        </Folha>
      )}
    </>
  );
}
