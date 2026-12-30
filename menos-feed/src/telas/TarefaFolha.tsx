import { CalendarPlus, Timer } from 'lucide-react';
import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataLonga, type Dia } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { Campo, Entrada } from '../../../src/ui/pecas';
import { AREAS, item } from '../conteudo';
import { alternar, editar, encerrar, reagendar } from '../nucleo/agenda';
import { comecar } from '../nucleo/foco';
import { linkGoogle } from '../nucleo/ics';
import { excluir, ler, salvar, salvarVarios } from '../nucleo/loja';
import { mesDoDia, mesPessoal, proximoDaArea } from '../nucleo/recomendar';
import { novoId, todos, um, type AreaAgenda, type Repeticao, type Tarefa } from '../nucleo/tipos';

const REP: Record<Repeticao, string> = { nenhuma: 'Não repete', diaria: 'Todos os dias', semanal: 'Toda semana', mensal: 'Todo mês' };
export const iniciarTarefa = (t: Tarefa, dia: Dia) => {
  const n = mesDoDia(dia), i = t.item ? item(t.item) : proximoDaArea(t.area, todos(ler(), 'estudo'), mesPessoal(n, um(ler(), 'mes', String(n))));
  comecar({ modo: t.area === 'offline' ? 'offline' : 'estudo', min: t.min, titulo: i?.titulo ?? t.titulo, item: i?.id, tarefa: t.id, dia });
};
export const guardar = (ts: Tarefa[]) => salvarVarios(ts.map((t) => ({ tipo: 'tarefa' as const, id: t.id, v: t })));

export function TarefaFolha({ tarefa, dia, onFechar }: { tarefa?: Tarefa; dia: Dia; onFechar: () => void }) {
  const [f, setF] = useState<Tarefa>(() => tarefa ? { ...tarefa, data: dia } : { id: novoId(), titulo: '', data: dia, hora: '', min: 20, area: 'livre', nota: '', rep: 'nenhuma', feitas: [], puladas: [] });
  const [sujo, setSujo] = useState(false);
  const [erro, setErro] = useState('');
  const [mover, setMover] = useState(false);
  const [para, setPara] = useState(dia);
  const [apagar, setApagar] = useState(false);
  const serie = !!tarefa && tarefa.rep !== 'nenhuma', feita = !!tarefa?.feitas.includes(dia);
  const m = (p: Partial<Tarefa>) => { setF({ ...f, ...p }); setSujo(true); };

  function salvarTudo() {
    if (!f.titulo.trim()) return setErro('Dê um nome à atividade.');
    if (!f.data) return setErro('');
    const novo: Tarefa = { ...f, titulo: f.titulo.trim(), min: Math.min(1440, Math.max(5, Math.round(f.min) || 20)) };
    if (f.rep === 'nenhuma') delete novo.ate;
    if (!tarefa) void guardar([novo]);
    // Sem mudança de data, uma série editada desde o primeiro dia conserva o seu início.
    else {
      if (f.data !== dia || f.rep !== tarefa.rep) { novo.feitas = novo.feitas.filter((d) => d !== dia); novo.puladas = []; }
      void guardar(editar(tarefa, novo, dia, novoId()));
    }
    avisar(serie ? 'Alteração salva deste dia em diante.' : 'Atividade salva.');
    onFechar();
  }
  if (apagar && tarefa) return (
    <Folha titulo="Excluir atividade" onFechar={onFechar}>
      <p>{serie ? 'Esta atividade se repete. O que já foi concluído será mantido.' : 'A atividade sairá do calendário.'}</p>
      <div className="acoes coluna">
        {serie && <button type="button" className="botao claro" onClick={() => { void guardar([{ ...tarefa, puladas: [...tarefa.puladas, dia] }]); avisar('Retirada só deste dia.', () => void guardar([tarefa])); onFechar(); }}>Só em {dataLonga(dia).toLowerCase()}</button>}
        <button type="button" className="botao perigo" onClick={() => {
          const resto = encerrar(tarefa, dia);
          if (resto) { void guardar([resto]); avisar('Repetição encerrada.', () => void guardar([tarefa])); } else avisar('Atividade excluída.', excluir('tarefa', tarefa.id));
          onFechar();
        }}>{serie ? 'Deste dia em diante' : 'Excluir'}</button>
      </div>
    </Folha>
  );
  if (mover && tarefa) return (
    <Folha titulo="Reagendar" onFechar={onFechar} rotuloSalvar="Reagendar" onSalvar={() => { if (para === dia) return onFechar(); void guardar(reagendar(tarefa, dia, para, novoId())); avisar(`Reagendada para ${dataLonga(para).toLowerCase()}.`); onFechar(); }}>
      <Entrada rotulo="Novo dia" type="date" required value={para} onChange={(e) => setPara(e.target.value)} />
      {serie && <p className="legenda">Só esta ocorrência muda. As demais continuam como estão.</p>}
    </Folha>
  );
  return (
    <Folha titulo={tarefa ? tarefa.titulo : 'Nova atividade'} onFechar={onFechar} sujo={sujo} onSalvar={salvarTudo} perigo={tarefa && <button type="button" className="botao claro perigo-texto" onClick={() => setApagar(true)}>Excluir</button>}>
      {tarefa && <div className="acoes">
        {!feita && <button type="button" className="botao" onClick={() => { onFechar(); iniciarTarefa(tarefa, dia); }}><Timer aria-hidden="true" />Começar</button>}
        <button type="button" className="botao claro" onClick={() => { void salvar('tarefa', tarefa.id, alternar(tarefa, dia)); onFechar(); }}>{feita ? 'Reabrir' : 'Concluir'}</button>
        <button type="button" className="botao claro" onClick={() => setMover(true)}>Reagendar</button>
      </div>}
      <Entrada rotulo="Atividade" value={f.titulo} erro={erro} maxLength={120} onChange={(e) => { setErro(''); m({ titulo: e.target.value }); }} />
      <div className="par"><Entrada rotulo={serie ? 'A partir de' : 'Dia'} type="date" required value={f.data} min={serie ? dia : undefined} onChange={(e) => m({ data: e.target.value })} /><Entrada rotulo="Horário" type="time" value={f.hora} onChange={(e) => m({ hora: e.target.value })} /></div>
      <div className="par"><Entrada rotulo="Duração, em minutos" type="number" inputMode="numeric" min={5} max={1440} required value={f.min || ''} onChange={(e) => m({ min: Number(e.target.value) })} />
        <Campo rotulo="Repetição">{(a) => <select {...a} value={f.rep} onChange={(e) => m({ rep: e.target.value as Repeticao })}>{(Object.keys(REP) as Repeticao[]).map((r) => <option key={r} value={r}>{REP[r]}</option>)}</select>}</Campo></div>
      <Campo rotulo="Área" dica="Define o assunto sugerido quando você começar.">{(a) => <select {...a} value={f.area} onChange={(e) => m({ area: e.target.value as AreaAgenda, item: undefined })}>
        <option value="livre">Livre</option><option value="offline">Experiência fora da tela</option><option value="revisao">Cultura, arte e revisão</option>
        {Object.entries(AREAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}</select>}</Campo>
      <Campo rotulo="Anotações">{(a) => <textarea {...a} rows={3} value={f.nota} onChange={(e) => m({ nota: e.target.value })} />}</Campo>
      {tarefa && <a className="com-icone" href={linkGoogle(tarefa, dia)} target="_blank" rel="noreferrer"><CalendarPlus aria-hidden="true" />Abrir no Google Calendar</a>}
    </Folha>
  );
}
