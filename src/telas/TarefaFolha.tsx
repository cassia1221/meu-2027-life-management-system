import { useState } from 'react';
import { avisoDiaCheio, excluirTarefa, novoId, salvarTarefa } from '../nucleo/acoes';
import { useDados } from '../nucleo/loja';
import { ligado, type Tarefa } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Entrada, Segmentos, SelPilar } from '../ui/pecas';

export const novaTarefa = (data: string): Tarefa => ({ id: novoId('t'), texto: '', data, pilar: 'pessoal', feito: false, evento: '' });

export function TarefaFolha({ tarefa, onFechar }: { tarefa: Tarefa; onFechar: () => void }) {
  const d = useDados();
  const [t, setT] = useState(tarefa);
  const [erro, setErro] = useState('');
  const nova = !tarefa.texto;
  const cheio = tarefa.data === t.data && !nova ? null : avisoDiaCheio(d, t);
  const por = (p: Partial<Tarefa>) => setT({ ...t, ...p });
  return (
    <Folha titulo={nova ? 'Nova tarefa' : 'Editar item'} onFechar={onFechar} sujo={t !== tarefa}
      onSalvar={() => {
        if (!t.texto.trim()) return setErro('Escreva o que precisa ser feito.');
        salvarTarefa({ ...t, texto: t.texto.trim() });
        onFechar();
      }}
      perigo={!nova && <button type="button" className="botao claro" onClick={() => { excluirTarefa(t.id); onFechar(); }}>Excluir</button>}>
      <Entrada rotulo="O que fazer" value={t.texto} erro={erro} onChange={(e) => { por({ texto: e.target.value }); setErro(''); }} />
      <Entrada rotulo="Data" type="date" value={t.data} dica="Opcional." onChange={(e) => por({ data: e.target.value })} />
      {cheio && <p className="nota" role="status">{cheio} Você pode salvar assim mesmo.</p>}
      <Segmentos rotulo="Tipo" valor={ligado(t.evento) ? '1' : ''} opcoes={[['', 'Tarefa'], ['1', 'Compromisso']]} mudar={(evento) => por({ evento })} />
      <p className="legenda">Compromissos aparecem na agenda, mas não contam na execução da semana.</p>
      <SelPilar valor={t.pilar} mudar={(pilar) => por({ pilar })} />
    </Folha>
  );
}
