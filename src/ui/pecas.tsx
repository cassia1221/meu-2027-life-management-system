import { Check } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { emPct } from '../nucleo/tipos';
import { PILARES } from '../nucleo/tipos';

export function Campo({ rotulo, dica, erro, children }: { rotulo: string; dica?: string; erro?: string | null; children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode }) {
  const id = useId();
  const temNota = !!(dica || erro);
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children({ id, 'aria-describedby': temNota ? id + 'd' : undefined, 'aria-invalid': erro ? true : undefined })}
      {temNota && <p id={id + 'd'} className={erro ? 'erro' : 'legenda'}>{erro || dica}</p>}
    </div>
  );
}
export function Entrada({ rotulo, dica, erro, ...p }: { rotulo: string; dica?: string; erro?: string | null } & InputHTMLAttributes<HTMLInputElement>) {
  return <Campo rotulo={rotulo} dica={dica} erro={erro}>{(a) => <input autoComplete="off" {...p} {...a} />}</Campo>;
}
export function SelPilar({ valor, mudar }: { valor: string; mudar: (v: string) => void }) {
  return (
    <Campo rotulo="Pilar">{(a) => (
      <select {...a} value={valor} onChange={(e) => mudar(e.target.value)}>
        {!PILARES.some((p) => p.id === valor) && <option value={valor}>Sem pilar</option>}
        {PILARES.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
    )}</Campo>
  );
}
export function Segmentos<T extends string>({ rotulo, valor, opcoes, mudar }: { rotulo: string; valor: T; opcoes: [T, string][]; mudar: (v: T) => void }) {
  return (
    <div className="segmentos" role="group" aria-label={rotulo}>
      {opcoes.map(([v, t]) => <button type="button" key={v} aria-pressed={v === valor} onClick={() => mudar(v)}>{t}</button>)}
    </div>
  );
}
export function Marcador({ marcado, rotulo, onClick, children, redondo }: { marcado: boolean; rotulo?: string; onClick: () => void; children?: ReactNode; redondo?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={marcado} aria-label={rotulo} className={'marcador' + (redondo ? ' redondo' : '')} onClick={onClick}>
      <span className="caixa">{marcado && <Check strokeWidth={3} />}</span>
      {children != null && <span className="marcador-texto">{children}</span>}
    </button>
  );
}
export function Barra({ valor, esperado, rotulo }: { valor: number; esperado?: number; rotulo: string }) {
  return (
    <div className="barra" role="img" aria-label={`${rotulo}: ${emPct(valor)}${esperado ? `, ponto esperado ${emPct(esperado)}` : ''}`}>
      <span className="barra-cheia" style={{ width: emPct(valor) }} />
      {!!esperado && <span className="barra-esperado" style={{ left: emPct(esperado) }} />}
    </div>
  );
}
export const Vazio = ({ children }: { children: ReactNode }) => <p className="vazio">{children}</p>;
export function Secao({ titulo, acao, children, className }: { titulo: string; acao?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <div className="secao-topo"><h2 id={id}>{titulo}</h2>{acao}</div>
      {children}
    </section>
  );
}
