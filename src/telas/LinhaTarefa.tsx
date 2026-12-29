import { CalendarClock } from 'lucide-react';
import type { ReactNode } from 'react';
import { alternarTarefa } from '../nucleo/acoes';
import { ligado, nomePilar, type Tarefa } from '../nucleo/tipos';
import { Marcador } from '../ui/pecas';

export function LinhaTarefa({ t, onEditar, detalhe, acao }: { t: Tarefa; onEditar: (t: Tarefa) => void; detalhe?: string; acao?: ReactNode }) {
  const evento = ligado(t.evento);
  return (
    <li className={'linha' + (t.feito ? ' feita' : '')}>
      {evento ? <span className="marcador-vago" aria-hidden="true"><CalendarClock /></span>
        : <Marcador redondo marcado={t.feito} rotulo={`Concluir: ${t.texto}`} onClick={() => alternarTarefa(t.id)} />}
      <button type="button" className="linha-texto" onClick={() => onEditar(t)}>
        <span>{t.texto}</span>
        <small>{[detalhe, evento ? 'Compromisso' : '', nomePilar(t.pilar)].filter(Boolean).join(' · ')}</small>
      </button>
      {acao}
    </li>
  );
}
