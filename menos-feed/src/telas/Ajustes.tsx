import { useRef, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataCompleta, hojeLocal } from '../../../src/nucleo/datas';
import { Entrada, Segmentos } from '../../../src/ui/pecas';
import { AREAS, type Area } from '../conteudo';
import { OBJETIVOS } from '../conteudo/programa';
import { cai, encerrar, minutosDoDia, NOMES_DIAS, ORDEM_DIAS, SEMANA_PADRAO, editar, tituloDaArea, areaDoDia } from '../nucleo/agenda';
import { emMarkdown, lerBackup, montar, type Itens } from '../nucleo/backup';
import { gerarIcs } from '../nucleo/ics';
import { pedirPermissao, permissao } from '../nucleo/lembretes';
import { apagarAparelho, ler, salvar, salvarVarios, substituirTudo, useEstado } from '../nucleo/loja';
import { cadastrar, contaDisponivel, entrar, sair, sincronizar, useConta } from '../nucleo/sincronizar';
import { novoId, perfil, todos, type Intensidade, type Perfil, type Tarefa } from '../nucleo/tipos';
import { baixar, Confirmar, Topo, enviar } from '../ui/comum';
import { Escolhas, INTENSIDADES } from './Inicio';
import { paraDate, somarDias } from '../../../src/nucleo/datas';

export function Ajustes() {
  const e = useEstado(), p = perfil(e);
  return (
    <div className="conteudo ajustes">
      <Topo titulo="Ajustes" voltar="/home" />
      {p && <><Preferencias p={p} /><Semana p={p} /><Lembretes p={p} /></>}
      <Conta /><Dados temPerfil={!!p} />
      <section><h2>Sobre o conteúdo</h2><p>Os textos foram escritos para este aplicativo e indicam a fonte de consulta. Fatos, interpretações, críticas e curiosidades vêm identificados. As teses filosóficas são paráfrases. As imagens são de obras em domínio público, com crédito e página de origem.</p></section>
    </div>
  );
}
function Preferencias({ p }: { p: Perfil }) {
  const m = (x: Partial<Perfil>) => void salvar('perfil', 'eu', { ...p, ...x });
  const intensidade = (i: Intensidade) => {
    const hoje = hojeLocal();
    // O novo ritmo vale para o plano semanal de hoje em diante e respeita durações alteradas à mão.
    const novas = todos(ler(), 'tarefa').filter((t) => t.plano && t.rep === 'semanal' && !t.ate && t.area !== 'cinema').flatMap((t) => {
      const d = paraDate(t.data).getDay(), k = d === 6 ? 5 : d;
      if (t.min !== minutosDoDia(k, p.intensidade)) return [];
      return editar(t, { ...t, min: minutosDoDia(k, i) }, proximaData(t, hoje), novoId());
    });
    void salvarVarios([...novas.map((t) => ({ tipo: 'tarefa' as const, id: t.id, v: t })), { tipo: 'perfil', id: 'eu', v: { ...p, intensidade: i } }]);
  };
  return (
    <section><h2>Preferências</h2>
      <Entrada rotulo="Nome" value={p.nome} maxLength={40} onChange={(x) => m({ nome: x.target.value })} />
      <p className="rotulo">Ritmo</p><Segmentos rotulo="Intensidade" valor={p.intensidade} opcoes={INTENSIDADES} mudar={intensidade} />
      <p className="rotulo">Interesses</p><Escolhas rotulo="Interesses" opcoes={(Object.keys(AREAS) as Area[]).map((a) => [a, AREAS[a].nome])} valor={p.interesses} mudar={(interesses) => m({ interesses })} />
      <p className="rotulo">Objetivos</p><Escolhas rotulo="Objetivos" opcoes={OBJETIVOS.map((o) => [o, o])} valor={p.objetivos} mudar={(objetivos) => m({ objetivos })} />
    </section>
  );
}
const proximaData = (t: Tarefa, hoje: string) => { for (let d = hoje; d < somarDias(hoje, 8); d = somarDias(d, 1)) if (cai({ ...t, puladas: [] }, d)) return d; return t.data; };
/** Mostra e altera o plano semanal; desligar um dia o transforma em descanso. */
function Semana({ p }: { p: Perfil }) {
  const hoje = hojeLocal(), plano = todos(useEstado(), 'tarefa').filter((t) => t.plano && t.rep === 'semanal' && (!t.ate || t.ate >= hoje));
  const guardar = (ts: Tarefa[]) => void salvarVarios(ts.map((t) => ({ tipo: 'tarefa' as const, id: t.id, v: t })));
  return (
    <section><h2>Semana de estudos</h2><p>Mudanças valem de hoje em diante. Para alterar título ou duração, abra a atividade na sua jornada.</p>
      <ul className="grade-dias">{ORDEM_DIAS.map((d) => {
        const t = plano.find((x) => paraDate(x.data).getDay() === d);
        return <li key={d}><label><input type="checkbox" checked={!!t} onChange={() => {
          if (t) { const dia = proximaData(t, hoje), r = encerrar(t, dia); if (r) guardar([r]); else guardar([{ ...t, ate: somarDias(t.data, -1) }]); }
          else { const area = areaDoDia(d, p.interesses), falta = (d - paraDate(hoje).getDay() + 7) % 7; guardar([{ id: novoId(), titulo: tituloDaArea(area) || SEMANA_PADRAO[d].titulo, data: somarDias(hoje, falta), hora: p.hora, min: area === 'cinema' ? 90 : minutosDoDia(d === 6 ? 5 : d, p.intensidade), area, nota: '', rep: 'semanal', feitas: [], puladas: [], plano: true }]); }
        }} />{NOMES_DIAS[d]}</label>
          {t ? <input type="time" aria-label={`Horário de ${NOMES_DIAS[d]}`} value={t.hora} onChange={(x) => { if (x.target.value) guardar(editar(t, { ...t, hora: x.target.value }, proximaData(t, hoje), novoId())); }} /> : <span className="legenda">Descanso</span>}</li>;
      })}</ul></section>
  );
}
function Lembretes({ p }: { p: Perfil }) {
  const [st, setSt] = useState(permissao());
  const exportar = async () => {
    const ics = gerarIcs(todos(ler(), 'tarefa').filter((t) => (t.rep === 'nenhuma' ? t.data >= hojeLocal() : !t.ate || (t.ate >= t.data && t.ate >= hojeLocal())))), arq = new File([ics], 'menos-feed.ics', { type: 'text/calendar' });
    // No iPhone instalado, compartilhar é o caminho mais confiável para o arquivo chegar ao Calendário.
    if (navigator.canShare?.({ files: [arq] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [arq] }); return; } catch (er) { if ((er as Error).name === 'AbortError') return; } }
    baixar('menos-feed.ics', ics, 'text/calendar');
  };
  return (
    <section><h2>Lembretes e calendário</h2>
      <p>Para ser avisada 10 minutos antes mesmo com o aplicativo fechado, leve a sua semana para o calendário do aparelho. O arquivo já inclui os alertas e as repetições.</p>
      <button type="button" className="botao" onClick={() => void exportar()}>Exportar para o calendário</button>
      <details><summary>Como importar</summary><ul><li>Calendário da Apple: escolha Calendário na folha de compartilhamento ou abra o arquivo e toque em Adicionar Todos.</li><li>Google Calendar: no computador, abra Configurações, Importar e exportar, e selecione o arquivo. Uma atividade isolada pode ser enviada pelo link que há nela.</li><li>Lembretes da Apple: não aceita envio de aplicativos web. Use o calendário.</li><li>O arquivo é uma cópia. Se mudar os horários aqui, exporte de novo e apague os eventos antigos.</li></ul></details>
      <label className="linha-check"><input type="checkbox" checked={p.lembretes} onChange={(x) => void salvar('perfil', 'eu', { ...p, lembretes: x.target.checked })} />Avisar 10 minutos antes enquanto o aplicativo estiver aberto</label>
      {p.lembretes && st === 'default' && <button type="button" className="botao claro" onClick={() => void pedirPermissao().then((r) => setSt(r))}>Permitir notificações</button>}
      {p.lembretes && st === 'granted' && <p className="legenda">Notificações permitidas neste aparelho.</p>}
      {p.lembretes && st === 'denied' && <p className="legenda">As notificações estão bloqueadas. Libere-as nos ajustes do aparelho; até lá, o aviso aparece dentro do aplicativo.</p>}
      {p.lembretes && st === 'indisponivel' && <p className="legenda">Este navegador não oferece notificações. No iPhone, instale o aplicativo na Tela de Início.</p>}
    </section>
  );
}
function Conta() {
  const c = useConta();
  const [email, setEmail] = useState(''), [senha, setSenha] = useState(''), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false);
  if (!contaDisponivel) return <section><h2>Conta e sincronização</h2><p>Esta instalação guarda tudo só neste aparelho, sem conta. Para usar em mais de um aparelho, é preciso ligar um projeto Supabase seu, conforme o guia do repositório. Até lá, o backup cumpre essa função.</p></section>;
  if (c.user) return <section><h2>Conta e sincronização</h2><p>Você entrou como {c.user.email}. {c.fase === 'em dia' ? 'Tudo sincronizado.' : c.fase === 'sincronizando' ? 'Sincronizando.' : ''}</p>{c.mensagem && <p className="erro" role="alert">{c.mensagem}</p>}<div className="acoes"><button type="button" className="botao claro" onClick={() => void sincronizar()}>Sincronizar agora</button><button type="button" className="botao claro" onClick={() => void sair().then(() => avisar('Você saiu. Os dados continuam neste aparelho.'))}>Sair</button></div></section>;
  const agir = async (f: typeof entrar) => { setOcupado(true); setMsg(''); const r = await f(email.trim(), senha).catch(() => ({ ok: false, mensagem: 'Sem conexão com o serviço de contas.' })); setMsg(r.mensagem); if (r.ok) setSenha(''); setOcupado(false); };
  return (
    <section><h2>Conta e sincronização</h2><p>Opcional. Com uma conta, o que está neste aparelho é reunido ao que estiver na nuvem.</p>
      <form className="ficha" onSubmit={(x) => { x.preventDefault(); void agir(entrar); }}><Entrada rotulo="E-mail" type="email" required autoComplete="email" value={email} onChange={(x) => setEmail(x.target.value)} /><Entrada rotulo="Senha" type="password" required minLength={8} autoComplete="current-password" value={senha} onChange={(x) => setSenha(x.target.value)} />
        {msg && <p role="status">{msg}</p>}<div className="acoes"><button className="botao" disabled={ocupado}>Entrar</button><button type="button" className="botao claro" disabled={ocupado} onClick={(x) => { if (x.currentTarget.form!.reportValidity()) void agir(cadastrar); }}>Criar conta</button></div></form></section>
  );
}
function Dados({ temPerfil }: { temPerfil: boolean }) {
  const arq = useRef<HTMLInputElement>(null);
  const [lido, setLido] = useState<{ itens: Itens; em: string } | null>(null), [apagar, setApagar] = useState(false), [erro, setErro] = useState('');
  const conta = useConta();
  const n = (t: string) => lido?.itens.filter((i) => i.k.startsWith(t + ':')).length ?? 0;
  return (
    <section><h2>Seus dados</h2><p>Limpar os dados do navegador ou trocar de aparelho apaga os registros locais. Baixe um backup de tempos em tempos e guarde-o em lugar seu.</p>
      <div className="acoes">{temPerfil && <><button type="button" className="botao" onClick={() => baixar(`menos-feed-backup-${hojeLocal()}.json`, JSON.stringify(montar(ler())), 'application/json')}>Baixar backup</button><button type="button" className="botao claro" onClick={() => baixar(`meu-acervo-${hojeLocal()}.md`, emMarkdown(ler()), 'text/markdown')}>Exportar acervo em texto</button></>}
        <button type="button" className="botao claro" onClick={() => arq.current?.click()}>Restaurar backup</button>{temPerfil && <button type="button" className="botao claro perigo-texto" onClick={() => setApagar(true)}>Apagar tudo deste aparelho</button>}</div>
      <input ref={arq} hidden type="file" accept=".json,application/json" data-testid="arquivo" onChange={async (x) => { const f = x.target.files?.[0]; x.target.value = ''; if (!f) return; const r = lerBackup(await f.text()); if (r.ok) { setErro(''); setLido(r); } else setErro(r.erro); }} />
      {erro && <p className="erro" role="alert">{erro}</p>}
      {lido && <Confirmar titulo="Restaurar este backup?" acao="Restaurar" onFechar={() => setLido(null)} texto={`O arquivo ${lido.em ? `de ${dataCompleta(lido.em.slice(0, 10))} ` : ''}tem ${n('nota')} anotações, ${n('tarefa')} atividades e ${n('sessao')} registros de tempo. Ele substituirá tudo o que há neste aparelho${conta.user ? ' e na sua conta' : ''}.`}
        onSim={() => { void substituirTudo(lido.itens).then((ok) => { if (ok) avisar('Backup restaurado.'); }); setLido(null); enviar('/home'); }} />}
      {apagar && <Confirmar titulo="Apagar tudo deste aparelho?" acao="Apagar tudo" onFechar={() => setApagar(false)} texto={`Anotações, calendário e registros serão apagados daqui. ${conta.user ? 'A sua conta será desconectada, e a cópia na nuvem será mantida.' : 'Sem um backup, não há como recuperá-los.'}`} onSim={async () => { setApagar(false); if (conta.user) await sair(); await apagarAparelho(); enviar('/home'); }} />}
    </section>
  );
}
