import { useState } from 'react';
import { excluirRotina, mudarCarreira, mudarSemana, novoId, salvarRotina } from '../nucleo/acoes';
import { abertasNoDia, acaoDeCarreira, diaDoBloco, execucao, horaDoBloco, metaDeCarreira, revisaoSemanalFeita, tarefaVencida } from '../nucleo/calculos';
import { ANO, INICIAIS, SEMANAS, dataCurta, dataLonga, diaValido, diasDaSemana, intervaloSemana, mesDe, nomeDiaSemana, nomeMes, paraDate, segundaDe, somarDias, somarMeses } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { LIMITE, ehMinima, emPct, ligado, metas, rotina, semanaDe, tarefas, valor, type Dados, type ItemRotina, type Tarefa } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Entrada, Ir, Navegar, Secao, Segmentos, Vazio } from '../ui/elementos';
import { ir } from '../ui/rota';
import { LinhaTarefa, TarefaFolha, novaTarefa } from './Tarefa';

const VISOES = [['semana', 'Semana'], ['mes', 'Mês'], ['tarefas', 'Tarefas'], ['rotina', 'Rotina']] as const;
export function Agenda({ visao, arg }: { visao?: string; arg?: string }) {
  const hoje = useHoje();
  const v = VISOES.find((x) => x[0] === visao)?.[0] ?? 'semana';
  const [editando, setEditando] = useState<Tarefa | null>(null);
  return (
    <>
      <header className="topo"><h1>Agenda</h1>{v !== 'rotina' && <button type="button" className="texto" onClick={() => setEditando(novaTarefa(hoje))}>Nova tarefa</button>}</header>
      <Segmentos rotulo="Visão" valor={v} opcoes={VISOES} mudar={(x) => ir(`/agenda/${x}`)} />
      {v === 'semana' && <SemanaVisao arg={arg} editar={setEditando} />}
      {v === 'mes' && <Mes arg={arg} editar={setEditando} />}
      {v === 'tarefas' && <Lista editar={setEditando} />}
      {v === 'rotina' && <Rotina />}
      {editando && <TarefaFolha key={editando.id} tarefa={editando} fechar={() => setEditando(null)} />}
    </>
  );
}
type Editar = { editar: (t: Tarefa) => void };

/** Bloco fixo da sexta-feira: não conta no limite de tarefas do dia. */
function Bloco({ dia }: { dia: string }) {
  const d = useDados(), seg = segundaDe(dia), m = metaDeCarreira(d);
  const [hora, setHora] = useState(false);
  return (
    <>
      <Ir titulo={`${horaDoBloco(d)}, 60 minutos de carreira`} detalhe={m?.proxima?.trim() || 'Sem próxima ação'} valor={acaoDeCarreira(d, seg) ? 'Feito' : undefined} href="#/carreira" />
      <Ir titulo="Revisão semanal, 5 minutos" valor={revisaoSemanalFeita(d, seg) ? 'Feita' : undefined} href={`#/revisao/${seg}`} />
      <li className="linha"><button type="button" className="texto" onClick={() => setHora(true)}>Ajustar horário do bloco</button></li>
      {hora && <Folha titulo="Horário do bloco" onFechar={() => setHora(false)}><Entrada rotulo="Início, toda semana" type="time" value={horaDoBloco(d)} onChange={(e) => e.target.value && mudarCarreira({ blocoHora: e.target.value })} /></Folha>}
    </>
  );
}
function SemanaVisao({ arg, editar }: { arg?: string } & Editar) {
  const d = useDados(), hoje = useHoje();
  const atual = SEMANAS.includes(segundaDe(hoje)) ? segundaDe(hoje) : SEMANAS[0];
  const seg = arg && SEMANAS.includes(arg) ? arg : atual, i = SEMANAS.indexOf(seg), s = semanaDe(d, seg), ex = execucao(d, seg);
  const vai = (n: number) => (SEMANAS[i + n] ? () => ir(`/agenda/semana/${SEMANAS[i + n]}`) : undefined);
  return (
    <>
      <Navegar titulo={intervaloSemana(seg)} antes={vai(-1)} depois={vai(1)} />
      <Entrada rotulo="Foco único da semana" value={s.foco ?? ''} onChange={(e) => mudarSemana(seg, { foco: e.target.value })} />
      <Segmentos rotulo="Ritmo da semana" valor={ehMinima(d, seg) ? 'minima' : 'normal'} opcoes={[['normal', 'Semana normal'], ['minima', 'Semana mínima']]} mudar={(modo) => mudarSemana(seg, { modo })} />
      <p className="nota">{ex === null ? 'Semana sem registro.' : `Execução: ${emPct(ex)}.`}{ehMinima(d, seg) ? ' Cumprir o piso dos hábitos vale 100%.' : ''}</p>
      {diasDaSemana(seg).map((dia) => {
        const l = tarefas(d).filter((t) => t.data === dia), bloco = diaDoBloco(d, dia), n = abertasNoDia(d, dia);
        return (
          <section key={dia} className={'dia' + (dia === hoje ? ' hoje' : '')} aria-label={dataLonga(dia)}>
            <div className="topo"><h3>{nomeDiaSemana(dia)} <small>{dataCurta(dia)}{dia === hoje ? ', hoje' : ''}</small></h3><button type="button" className="texto" aria-label={`Incluir em ${dataLonga(dia)}`} onClick={() => editar(novaTarefa(dia))}>Incluir</button></div>
            {(bloco || l.length > 0) && <ul className="lista">{bloco && <Bloco dia={dia} />}{l.map((t) => <LinhaTarefa key={t.id} t={t} editar={editar} />)}</ul>}
            {n > LIMITE.tarefas && <p className="erro">{n} tarefas abertas. O limite sugerido é {LIMITE.tarefas}.</p>}
          </section>
        );
      })}
    </>
  );
}
const EXAME: Record<string, string> = { banca: 'Contratação da banca', edital: 'Edital', insc: 'Fim das inscrições', prova: 'Prova objetiva', disc: 'Prova discursiva' };
const outrasDatas = (d: Dados, dia: string) => [
  ...metas(d).filter((m) => m.status === 'ativa' && m.prazo === dia).map((m) => ({ texto: m.titulo, tipo: 'Prazo da meta' })),
  ...Object.entries(valor<Record<string, unknown>>(d, 'exam', {})).filter(([k, v]) => v === dia && EXAME[k]).map(([k]) => ({ texto: EXAME[k], tipo: 'Concurso' })),
  ...valor<{ texto: string; data: string }[]>(d, 'consult', []).filter((c) => c.data === dia).map((c) => ({ texto: c.texto, tipo: 'Saúde' })),
];
function Mes({ arg, editar }: { arg?: string } & Editar) {
  const d = useDados(), hoje = useHoje();
  const base = hoje.startsWith(ANO) ? hoje : `${ANO}-01-01`;
  const dia = diaValido(arg) && arg.startsWith(ANO) ? arg : base, mes = mesDe(dia);
  const abre = (x: string) => ir(`/agenda/mes/${x}`);
  const vai = (n: number) => { const m = somarMeses(mes, n); return m.startsWith(ANO) ? () => abre(m === mesDe(hoje) ? hoje : `${m}-01`) : undefined; };
  const dias: string[] = [];
  for (let x = `${mes}-01`; mesDe(x) === mes; x = somarDias(x, 1)) dias.push(x);
  const doDia = tarefas(d).filter((t) => t.data === dia), outras = outrasDatas(d, dia), bloco = diaDoBloco(d, dia);
  return (
    <>
      <Navegar titulo={nomeMes(mes)} antes={vai(-1)} depois={vai(1)} />
      <div className="mes">
        {INICIAIS.map((x, i) => <span key={i} className="inicial" aria-hidden="true">{x}</span>)}
        {dias.map((x, i) => {
          const n = tarefas(d).filter((t) => t.data === x).length + outrasDatas(d, x).length + (diaDoBloco(d, x) ? 1 : 0);
          return <button type="button" key={x} style={i ? undefined : { gridColumnStart: ((paraDate(x).getDay() + 6) % 7) + 1 }} className={x === hoje ? 'hoje' : ''} aria-pressed={x === dia} aria-label={`${dataLonga(x)}${n ? `, ${n} ${n === 1 ? 'item' : 'itens'}` : ''}`} onClick={() => abre(x)}>{i + 1}<i className={n ? 'tem' : ''} /></button>;
        })}
      </div>
      <Secao titulo={dataLonga(dia)} lado={<button type="button" className="texto" onClick={() => editar(novaTarefa(dia))}>Incluir</button>}>
        <ul className="lista">{bloco && <Bloco dia={dia} />}{doDia.map((t) => <LinhaTarefa key={t.id} t={t} editar={editar} />)}{outras.map((o, i) => <li key={i} className="linha correcao"><span className="corpo">{o.texto}<small>{o.tipo}</small></span></li>)}</ul>
        {!bloco && !doDia.length && !outras.length && <Vazio>Nada neste dia.</Vazio>}
      </Secao>
    </>
  );
}
const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function Lista({ editar }: Editar) {
  const d = useDados(), hoje = useHoje();
  const [busca, setBusca] = useState('');
  const l = tarefas(d).filter((t) => simples(t.texto).includes(simples(busca.trim()))).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
  const vencida = (t: Tarefa) => tarefaVencida(t, hoje), passou = (t: Tarefa) => t.feito || (ligado(t.evento) && !!t.data && t.data < hoje);
  const grupos: [string, Tarefa[]][] = [
    ['Atrasadas', l.filter(vencida)], ['Hoje', l.filter((t) => !passou(t) && t.data === hoje)], ['Próximas', l.filter((t) => !passou(t) && t.data > hoje)],
    ['Sem data', l.filter((t) => !passou(t) && !t.data)], ['Concluídas', l.filter(passou).reverse()],
  ];
  return (
    <>
      <Entrada rotulo="Buscar" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {!l.length && <Vazio>{busca ? 'Nada encontrado.' : 'Nenhuma tarefa. Inclua só o que tem data ou consequência.'}</Vazio>}
      {grupos.map(([nome, x]) => x.length > 0 && <Secao key={nome} titulo={nome} lado={<span className="valor">{x.length}</span>}><ul className="lista">{x.map((t) => <LinhaTarefa key={t.id} t={t} editar={editar} comData />)}</ul></Secao>)}
    </>
  );
}
function Rotina() {
  const d = useDados();
  const [aberto, setAberto] = useState<ItemRotina | null>(null);
  const l = [...rotina(d)].sort((a, b) => a.h.localeCompare(b.h));
  return (
    <>
      <p className="nota">O mínimo é o que permanece em dia difícil.</p>
      {l.length ? <ul className="lista rotina">{l.map((r) => <Ir key={r.id} titulo={<><b>{r.h}</b><span>{r.texto}</span></>} valor={ligado(r.min) ? 'mínimo' : undefined} onClick={() => setAberto(r)} />)}</ul> : <Vazio>Monte a sequência de um dia real.</Vazio>}
      <button type="button" className="botao claro largo" onClick={() => setAberto({ id: novoId('r'), h: '08:00', texto: '', min: '' })}>Incluir horário</button>
      {aberto && <RotinaFolha key={aberto.id} r={aberto} fechar={() => setAberto(null)} />}
    </>
  );
}
function RotinaFolha({ r, fechar }: { r: ItemRotina; fechar: () => void }) {
  const d = useDados();
  const [x, setX] = useState(r);
  const [erro, setErro] = useState('');
  const existe = rotina(d).some((y) => y.id === r.id);
  return (
    <Folha titulo={existe ? 'Editar horário' : 'Novo horário'} onFechar={fechar} sujo={x !== r} onSalvar={() => { if (!x.texto.trim() || !x.h) return setErro('Informe o horário e o que acontece.'); salvarRotina({ ...x, texto: x.texto.trim() }); fechar(); }}
      perigo={existe && <button type="button" className="botao claro" onClick={() => { excluirRotina(r.id); fechar(); }}>Excluir</button>}>
      <Entrada rotulo="Horário" type="time" value={x.h} onChange={(e) => setX({ ...x, h: e.target.value })} />
      <Entrada rotulo="O que acontece" value={x.texto} erro={erro} onChange={(e) => { setX({ ...x, texto: e.target.value }); setErro(''); }} />
      <Segmentos rotulo="Em dia difícil" valor={ligado(x.min) ? '1' : ''} opcoes={[['', 'Pode sair'], ['1', 'Permanece']]} mudar={(min) => setX({ ...x, min })} />
    </Folha>
  );
}
