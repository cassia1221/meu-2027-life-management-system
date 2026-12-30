import { useState } from 'react';
import { alternarTarefa, excluirTarefa, novoId, salvarTarefa } from '../nucleo/acoes';
import { avisar } from '../nucleo/avisos';
import { abertasNoDia, tarefaVencida } from '../nucleo/calculos';
import { dataCurta } from '../nucleo/datas';
import { ler, useDados } from '../nucleo/loja';
import { LIMITE, ligado, nomePilar, type Tarefa } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Entrada, EscolhaPilar, Ir, Marcar, Segmentos } from '../ui/elementos';

export const novaTarefa = (data: string, p: Partial<Tarefa> = {}): Tarefa => ({ id: novoId('t'), texto: '', data, pilar: 'carreira', feito: false, evento: '', ...p });

export function LinhaTarefa({ t, editar, comData, acao }: { t: Tarefa; editar: (t: Tarefa) => void; comData?: boolean; acao?: React.ReactNode }) {
  const hoje = useHoje();
  const quando = t.data ? dataCurta(t.data) + (tarefaVencida(t, hoje) ? ', vencida' : '') : 'Sem data';
  const detalhe = [comData && quando, ligado(t.evento) ? 'Compromisso' : nomePilar(t.pilar)].filter(Boolean).join(' · ');
  if (ligado(t.evento)) return <Ir titulo={t.texto} detalhe={detalhe} onClick={() => editar(t)} />;
  return <Marcar marcado={!!t.feito} titulo={t.texto} detalhe={detalhe} aoMarcar={() => alternarTarefa(t)} aoAbrir={() => editar(t)} acao={acao} />;
}
export function TarefaFolha({ tarefa, fechar }: { tarefa: Tarefa; fechar: () => void }) {
  const d = useDados();
  const [t, setT] = useState(tarefa);
  const [erro, setErro] = useState('');
  const existe = ((d.tasks?.v as Tarefa[]) ?? []).some((x) => x.id === tarefa.id);
  const por = (p: Partial<Tarefa>) => { setT({ ...t, ...p }); setErro(''); };
  function salvar() {
    if (!t.texto.trim()) return setErro('Escreva o que será feito.');
    salvarTarefa({ ...t, texto: t.texto.trim() });
    fechar();
    if (t.data && !t.feito && !ligado(t.evento) && abertasNoDia(ler(), t.data) > LIMITE.tarefas) avisar(`Este dia passou de ${LIMITE.tarefas} tarefas. Veja qual pode mudar de data.`);
  }
  return (
    <Folha titulo={existe ? 'Editar' : 'Nova tarefa'} onFechar={fechar} onSalvar={salvar} sujo={t !== tarefa}
      perigo={existe && <button type="button" className="botao claro" onClick={() => { excluirTarefa(t.id); fechar(); }}>Excluir</button>}>
      <Segmentos rotulo="Tipo" valor={ligado(t.evento) ? '1' : ''} opcoes={[['', 'Tarefa'], ['1', 'Compromisso ou prazo']]} mudar={(evento) => por({ evento })} />
      <Entrada rotulo="O que será feito" value={t.texto} erro={erro} onChange={(e) => por({ texto: e.target.value })} />
      <Entrada rotulo="Data" type="date" value={t.data} onChange={(e) => por({ data: e.target.value })} />
      <EscolhaPilar valor={t.pilar} mudar={(pilar) => por({ pilar })} />
    </Folha>
  );
}
