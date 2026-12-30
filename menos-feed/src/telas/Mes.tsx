import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { hojeLocal, somarDias } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { Campo, Entrada, Marcador } from '../../../src/ui/pecas';
import { daArea, item } from '../conteudo';
import { DESFILES, FILMES } from '../conteudo/cinema';
import { obrasDe } from '../conteudo/obras';
import { MESES } from '../conteudo/programa';
import { excluir, ler, salvar, useEstado } from '../nucleo/loja';
import { mesPessoal } from '../nucleo/recomendar';
import { novoId, perfil, um, type MesPessoal } from '../nucleo/tipos';
import { Credito, Figura, Fontes, TextoAuto, Topo } from '../ui/comum';
import { guardar } from './TarefaFolha';

export function Mes({ n }: { n: number }) {
  const e = useEstado();
  const [editar, setEditar] = useState(false);
  const [extra, setExtra] = useState('');
  const base = MESES[n - 1];
  if (!base) return <div className="conteudo"><Topo titulo="Mês não encontrado" voltar="/jornada" /></div>;
  const id = String(n), p: MesPessoal = um(e, 'mes', id) ?? { id, troca: {}, extras: [], feitos: [], reflexao: '', revisao: '' };
  const m = mesPessoal(n, p), muda = (x: Partial<MesPessoal>) => void salvar('mes', id, { ...(um(ler(), 'mes', id) ?? p), ...x });
  const marca = (k: string) => muda({ feitos: p.feitos.includes(k) ? p.feitos.filter((f) => f !== k) : [...p.feitos, k] });
  const filme = item(`cinema:${m.filme}`), desfile = item(`desfile:${m.desfile}`), capa = obrasDe(m.artista)[0] ?? obrasDe(m.movimento)[0];
  // Função, e não componente: um componente criado aqui seria remontado a cada gravação.
  const linha = (k: string, rotulo: string, corpo: React.ReactNode) => <li key={k}><Marcador redondo marcado={p.feitos.includes(k)} rotulo={`Concluir: ${rotulo}`} onClick={() => marca(k)} /><div><p className="chapeu">{rotulo}</p>{corpo}</div></li>;
  const ref = (k: string, rotulo: string, i: ReturnType<typeof item>) => i && linha(k, rotulo, <><a href={`#${i.rota}`}>{i.titulo}</a><span className="legenda">{i.sub}</span></>);
  return (
    <div className="conteudo mes-pagina">
      <Topo chapeu={m.nome} titulo={m.tema} voltar="/jornada" />
      {capa && <figure className="capa"><Figura obra={capa} prioridade /><Credito o={capa} /></figure>}
      <ul className="programa">
        {ref('artista', 'Artista', item(m.artista))}{ref('movimento', 'Movimento', item(m.movimento))}
        {m.filosofo ? ref('filosofo', 'Pensamento', item(m.filosofo)) : linha('filosofo', 'Revisão anual', <><a href="#/acervo">Releia o seu acervo</a><span className="legenda">Escolha as três ideias que mais mudaram o seu modo de ver.</span></>)}
        {linha('personalidade', 'Personalidade', <><strong>{m.personalidade.nome}</strong><span className="legenda">{m.personalidade.porque}</span><Fontes fontes={[m.personalidade.fonte]} /></>)}
        {ref('filme', 'Filme', filme)}{ref('desfile', 'Desfile histórico', desfile)}
        {linha('experiencia', 'Fora da tela', <><span>{m.experiencia}</span><button type="button" className="botao mini" onClick={() => {
          const t = novoId(), dia = somarDias(hojeLocal(), 1);
          void guardar([{ id: t, titulo: `Experiência de ${m.nome.toLowerCase()}`, data: dia, hora: '', min: 60, area: 'offline', nota: m.experiencia, rep: 'nenhuma', feitas: [], puladas: [] }]);
          avisar('Marcada para amanhã. Ajuste o dia na sua jornada.', () => void excluir('tarefa', t));
        }}>Pôr no calendário</button></>)}
        {m.leituras.map((l, i) => linha(`leitura${i}`, l.startsWith('Pesquisa') ? 'Pesquisa' : 'Leitura', <span>{l.replace(/^Pesquisa: (.)/, (_, c: string) => c.toUpperCase())}</span>))}
        {p.extras.map((x) => linha(`x:${x}`, 'Assunto seu', <><span>{x}</span><button type="button" className="botao mini" onClick={() => muda({ extras: p.extras.filter((y) => y !== x), feitos: p.feitos.filter((f) => f !== `x:${x}`) })}>Retirar</button></>))}
      </ul>
      <form className="adicionar" onSubmit={(ev) => { ev.preventDefault(); const t = extra.trim(); if (t && !p.extras.includes(t)) muda({ extras: [...p.extras, t] }); setExtra(''); }}>
        <Entrada rotulo="Acrescentar um assunto" value={extra} maxLength={120} onChange={(ev) => setExtra(ev.target.value)} /><button className="icone" aria-label="Acrescentar"><Plus /></button>
      </form>
      <button type="button" className="botao claro" onClick={() => setEditar(true)}>Trocar os temas deste mês</button>
      <section><h2>Reflexão</h2><TextoAuto rotulo={m.reflexao} valor={p.reflexao} onSalvar={(reflexao) => muda({ reflexao })} /></section>
      <section><h2>{n === 12 ? 'Revisão do ano' : 'Revisão do mês'}</h2>{!!perfil(e)?.objetivos.length && <p>Seus objetivos: {perfil(e)!.objetivos.join('; ').toLowerCase()}.</p>}
        <TextoAuto rotulo="O que ficou, o que surpreendeu e o que continua" linhas={6} valor={p.revisao} onSalvar={(revisao) => muda({ revisao })} /></section>
      <div className="navegar">{n > 1 ? <a className="com-icone" href={`#/mes/${n - 1}`}><ChevronLeft aria-hidden="true" />{MESES[n - 2].nome}</a> : <span />}{n < 12 && <a className="com-icone" href={`#/mes/${n + 1}`}>{MESES[n].nome}<ChevronRight aria-hidden="true" /></a>}</div>
      {editar && <Trocar p={p} n={n} onFechar={() => setEditar(false)} onSalvar={(troca) => { muda({ troca }); setEditar(false); avisar('Temas atualizados.'); }} />}
    </div>
  );
}
function Trocar({ p, n, onFechar, onSalvar }: { p: MesPessoal; n: number; onFechar: () => void; onSalvar: (t: MesPessoal['troca']) => void }) {
  const m = mesPessoal(n, p), base = MESES[n - 1];
  const [t, setT] = useState({ tema: m.tema, artista: m.artista, movimento: m.movimento, filosofo: m.filosofo, filme: m.filme, desfile: m.desfile, experiencia: m.experiencia });
  const sel = (k: keyof typeof t, rotulo: string, op: { id: string; titulo: string }[]) => <Campo rotulo={rotulo}>{(a) => <select {...a} value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })}>{k === 'filosofo' && <option value="">Revisão, sem autor</option>}{op.map((o) => <option key={o.id} value={o.id}>{o.titulo}</option>)}</select>}</Campo>;
  return (
    <Folha titulo={`Temas de ${m.nome.toLowerCase()}`} onFechar={onFechar} sujo={JSON.stringify(t) !== JSON.stringify({ tema: m.tema, artista: m.artista, movimento: m.movimento, filosofo: m.filosofo, filme: m.filme, desfile: m.desfile, experiencia: m.experiencia })}
      onSalvar={() => onSalvar(Object.fromEntries(Object.entries(t).filter(([k, v]) => v !== base[k as keyof typeof base])))}
      perigo={Object.keys(p.troca).length > 0 && <button type="button" className="botao claro" onClick={() => onSalvar({})}>Voltar ao original</button>}>
      <Entrada rotulo="Título do mês" required value={t.tema} onChange={(e) => setT({ ...t, tema: e.target.value })} />
      {sel('artista', 'Artista', daArea('artistas'))}{sel('movimento', 'Movimento', daArea('arte'))}{sel('filosofo', 'Pensamento', [...daArea('filosofia'), ...daArea('psicologia')])}{sel('filme', 'Filme', FILMES)}{sel('desfile', 'Desfile', DESFILES)}
      <Campo rotulo="Experiência fora da tela">{(a) => <textarea {...a} rows={3} value={t.experiencia} onChange={(e) => setT({ ...t, experiencia: e.target.value })} />}</Campo>
    </Folha>
  );
}
