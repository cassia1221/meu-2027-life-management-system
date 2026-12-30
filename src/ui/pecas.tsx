/* Usado pelo Menos Feed, Mais Vida. Os componentes do Meu 2027 ficam em elementos.tsx. */
import { Check } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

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
