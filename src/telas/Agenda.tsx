import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { excluirRotina, mudarSemana, novoId, salvarRotina } from '../nucleo/acoes';
import { execucaoSemana, tarefaAtrasada } from '../nucleo/calculos';
import { INICIAIS, SEMANAS, dataCompleta, dataCurta, dataLonga, diaValido, diasDaSemana, intervaloSemana, mesDe, nomeDiaSemana, nomeMes, segundaDe, somarDias, somarMeses } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { emPct, ligado, modoDa, nomePilar, rotina, semana, tarefas, type Dados, type ItemRotina, type Tarefa } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Campo, Entrada, Marcador, Secao, Segmentos, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { ir } from '../ui/rota';
import { LinhaTarefa } from './LinhaTarefa';
import { TarefaFolha, novaTarefa } from './TarefaFolha';

type Visao = 'semana' | 'mes' | 'tarefas' | 'rotina';
const VISOES: [Visao, string][] = [['semana', 'Semana'], ['mes', 'Mês'], ['tarefas', 'Tarefas'], ['rotina', 'Rotina']];

export function Agenda({ visao, arg }: { visao?: string; arg?: string }) {
  const d = useDados();
  const hoje = useHoje();
  const [editando, setEditando] = useState<Tarefa | null>(null);
  const v = (VISOES.some((x) => x[0] === visao) ? visao : 'semana') as Visao;
  const p = { d, hoje, editar: setEditando };
  return (
    <>
      <header className="titulo"><h1>Agenda</h1></header>
      <div className="conteudo estreito">
        <Segmentos rotulo="Visão da agenda" valor={v} opcoes={VISOES} mudar={(x) => ir(`/agenda/${x}`)} />
        {v === 'semana' && <SemanaV {...p} segunda={segundaDe(diaValido(arg) ? arg : hoje)} />}
        {v === 'mes' && <MesV {...p} />}
        {v === 'tarefas' && <TarefasV {...p} />}
        {v === 'rotina' && <RotinaV d={d} hoje={hoje} />}
      </div>
      {editando && <TarefaFolha key={editando.id} tarefa={editando} onFechar={() => setEditando(null)} />}
    </>
  );
}
type P = { d: Dados; hoje: string; editar: (t: Tarefa) => void };

export function Navegar({ titulo, sub, antes, depois, inicio, fim }: { titulo: string; sub?: string; antes: () => void; depois: () => void; inicio?: boolean; fim?: boolean }) {
  return (
    <div className="navegar">
      <button type="button" className="icone" aria-label="Anterior" disabled={inicio} onClick={antes}><ChevronLeft /></button>
      <p aria-live="polite"><strong>{titulo}</strong>{sub && <small>{sub}</small>}</p>
      <button type="button" className="icone" aria-label="Seguinte" disabled={fim} onClick={depois}><ChevronRight /></button>
    </div>
  );
}
export const tituloSemana = (s: string, hoje: string) => {
  const n = SEMANAS.indexOf(s) + 1;
  return `${n ? `Semana ${n}` : 'Fora do período'}${s === segundaDe(hoje) ? ', atual' : ''}`;
};

function SemanaV({ d, hoje, editar, segunda }: P & { segunda: string }) {
  const s = semana(d, segunda);
  const modo = modoDa(d, segunda);
  const exec = execucaoSemana(d, segunda);
  return (
    <>
      <Navegar titulo={tituloSemana(segunda, hoje)} sub={intervaloSemana(segunda)} antes={() => ir(`/agenda/semana/${somarDias(segunda, -7)}`)} depois={() => ir(`/agenda/semana/${somarDias(segunda, 7)}`)} />
      <Campo rotulo="Foco único da semana">{(a) => <input {...a} autoComplete="off" value={s.foco ?? ''} onChange={(e) => mudarSemana(segunda, { foco: e.target.value })} />}</Campo>
      <div className="campo">
        <p className="rotulo">Ritmo</p>
        <Segmentos rotulo="Ritmo da semana" valor={modo} opcoes={[['normal', 'Normal'], ['minima', 'Mínima']]} mudar={(m) => mudarSemana(segunda, { modo: m })} />
        <p className="legenda">{modo === 'minima' ? 'Só os hábitos contam, e cumprir o piso vale 100%.' : 'Hábitos valem 70% e tarefas, 30%.'} {segunda <= hoje && (exec === null ? 'Ainda sem registro.' : `Execução: ${emPct(exec)}.`)}</p>
      </div>
      <div className="dias">
        {diasDaSemana(segunda).map((dia) => {
          const ts = tarefas(d).filter((t) => t.data === dia);
          return (
            <section key={dia} className={'dia' + (dia === hoje ? ' e-hoje' : '')} aria-label={dataLonga(dia)}>
              <div className="dia-topo">
                <h2>{nomeDiaSemana(dia)}<small>{dataCurta(dia)}{dia === hoje ? ', hoje' : ''}</small></h2>
                <button type="button" className="icone" aria-label={`Nova tarefa em ${dataLonga(dia)}`} onClick={() => editar(novaTarefa(dia))}><Plus /></button>
              </div>
              {ts.length > 0 && <ul className="lista">{ts.map((t) => <LinhaTarefa key={t.id} t={t} onEditar={editar} />)}</ul>}
            </section>
          );
        })}
      </div>
    </>
  );
}

function MesV({ d, hoje, editar }: P) {
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);
  const inicio = segundaDe(mes + '-01');
  const dias = Array.from({ length: 42 }, (_, i) => somarDias(inicio, i)).filter((_, i, l) => i < 35 || mesDe(l[35]) === mes);
  const mudarMes = (n: number) => { const m = somarMeses(mes, n); setMes(m); setDia(m === mesDe(hoje) ? hoje : m + '-01'); };
  const doDia = tarefas(d).filter((t) => t.data === dia);
  return (
    <>
      <Navegar titulo={nomeMes(mes)} antes={() => mudarMes(-1)} depois={() => mudarMes(1)} />
      <div className="mes">
        {INICIAIS.map((x, i) => <span key={i} className="mes-inicial" aria-hidden="true">{x}</span>)}
        {dias.map((x) => {
          const ts = tarefas(d).filter((t) => t.data === x);
          const abertas = ts.filter((t) => !t.feito).length;
          return (
            <button type="button" key={x} aria-pressed={x === dia} aria-label={`${dataLonga(x)}${ts.length ? `, ${ts.length} ${ts.length === 1 ? 'item' : 'itens'}` : ''}`}
              className={'mes-dia' + (mesDe(x) !== mes ? ' fora' : '') + (x === hoje ? ' e-hoje' : '')} onClick={() => { setDia(x); if (mesDe(x) !== mes) setMes(mesDe(x)); }}>
              {Number(x.slice(8))}
              <span className="pontos">{ts.slice(0, 3).map((t, i) => <i key={t.id} className={i < abertas ? 'aberta' : ''} />)}</span>
            </button>
          );
        })}
      </div>
      <Secao titulo={dataLonga(dia)} acao={<button type="button" className="icone" aria-label={`Nova tarefa em ${dataLonga(dia)}`} onClick={() => editar(novaTarefa(dia))}><Plus /></button>}>
        {doDia.length ? <ul className="lista">{doDia.map((t) => <LinhaTarefa key={t.id} t={t} onEditar={editar} />)}</ul> : <Vazio>Nada neste dia.</Vazio>}
      </Secao>
    </>
  );
}

const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function TarefasV({ d, hoje, editar }: P) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'abertas' | 'feitas' | 'todas'>('abertas');
  const alvo = plano(busca.trim());
  const achadas = tarefas(d)
    .filter((t) => (filtro === 'todas' || t.feito === (filtro === 'feitas')) && (!alvo || plano(`${t.texto} ${nomePilar(t.pilar)}`).includes(alvo)))
    .sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
  if (filtro === 'feitas') achadas.reverse();
  const grupos: [string, Tarefa[]][] = filtro === 'feitas' ? [['Concluídas', achadas]] : [
    ['Atrasadas', achadas.filter((t) => tarefaAtrasada(t, hoje))],
    ['Hoje', achadas.filter((t) => t.data === hoje)],
    ['Próximas', achadas.filter((t) => t.data > hoje)],
    ['Sem data', achadas.filter((t) => !t.data)],
    ['Anteriores', achadas.filter((t) => t.data && t.data < hoje && !tarefaAtrasada(t, hoje))],
  ];
  return (
    <>
      <div className="busca"><Search aria-hidden="true" /><input type="search" aria-label="Buscar tarefas" placeholder="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
      <Segmentos rotulo="Filtro" valor={filtro} opcoes={[['abertas', 'Abertas'], ['feitas', 'Concluídas'], ['todas', 'Todas']]} mudar={setFiltro} />
      <button type="button" className="botao largo" onClick={() => editar(novaTarefa(''))}><Plus />Nova tarefa</button>
      {!achadas.length && <Vazio>{alvo ? 'Nenhuma tarefa encontrada.' : 'Nenhuma tarefa aqui.'}</Vazio>}
      {grupos.filter((g) => g[1].length).map(([nome, l]) => (
        <Secao key={nome} titulo={nome}><ul className="lista">{l.map((t) => <LinhaTarefa key={t.id} t={t} onEditar={editar} detalhe={t.data ? dataCompleta(t.data) : ''} />)}</ul></Secao>
      ))}
    </>
  );
}

function RotinaV({ d, hoje }: { d: Dados; hoje: string }) {
  const minima = modoDa(d, segundaDe(hoje)) === 'minima';
  const [so, setSo] = useState<boolean | null>(null);
  const [item, setItem] = useState<ItemRotina | null>(null);
  const soMinimo = so ?? minima;
  const todos = [...rotina(d)].sort((a, b) => a.h.localeCompare(b.h));
  const lista = todos.filter((r) => !soMinimo || ligado(r.min));
  return (
    <>
      {todos.length > 0 && <Segmentos rotulo="Rotina exibida" valor={soMinimo ? 'min' : 'tudo'} opcoes={[['tudo', 'Completa'], ['min', 'Semana mínima']]} mudar={(x) => setSo(x === 'min')} />}
      {lista.length ? (
        <ol className="lista rotina">
          {lista.map((r) => (
            <li key={r.id}><button type="button" className="linha-botao" onClick={() => setItem(r)}><time className="num">{r.h}</time><span>{r.texto}{!soMinimo && ligado(r.min) && <small>Mantido na semana mínima</small>}</span></button></li>
          ))}
        </ol>
      ) : <Vazio>{todos.length ? 'Nenhum horário marcado para a semana mínima.' : 'Nenhum horário cadastrado. Comece pelo que já acontece todo dia.'}</Vazio>}
      <button type="button" className="botao largo" onClick={() => setItem({ id: novoId('r'), h: '', texto: '', min: '' })}><Plus />Novo horário</button>
      {item && <RotinaFolha key={item.id} item={item} onFechar={() => setItem(null)} />}
    </>
  );
}
function RotinaFolha({ item, onFechar }: { item: ItemRotina; onFechar: () => void }) {
  const [r, setR] = useState(item);
  const [erro, setErro] = useState<{ h?: string; texto?: string }>({});
  const novo = !item.texto;
  return (
    <Folha titulo={novo ? 'Novo horário' : 'Editar horário'} onFechar={onFechar} sujo={r !== item}
      onSalvar={() => {
        const e = { h: r.h ? undefined : 'Informe o horário.', texto: r.texto.trim() ? undefined : 'Descreva a atividade.' };
        if (e.h || e.texto) return setErro(e);
        salvarRotina({ ...r, texto: r.texto.trim() });
        onFechar();
      }}
      perigo={!novo && <button type="button" className="botao claro" onClick={() => { excluirRotina(r.id); onFechar(); }}>Excluir</button>}>
      <Entrada rotulo="Horário" type="time" value={r.h} erro={erro.h} onChange={(e) => setR({ ...r, h: e.target.value })} />
      <Entrada rotulo="Atividade" value={r.texto} erro={erro.texto} onChange={(e) => setR({ ...r, texto: e.target.value })} />
      <Marcador marcado={ligado(r.min)} onClick={() => setR({ ...r, min: ligado(r.min) ? '' : '1' })}>Manter na semana mínima</Marcador>
    </Folha>
  );
}
