import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

type Props = {
  titulo: string; onFechar: () => void; children: ReactNode; sujo?: boolean;
  /** Com `onSalvar`, a folha vira formulário com botões no rodapé. */
  onSalvar?: () => void; rotuloSalvar?: string; perigo?: ReactNode;
};
export function Folha({ titulo, onFechar, children, sujo, onSalvar, rotuloSalvar = 'Salvar', perigo }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [descartar, setDescartar] = useState(false);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  const tentarFechar = () => (sujo && !descartar ? setDescartar(true) : onFechar());
  const corpo = <div className="folha-corpo">{children}</div>;
  return (
    <dialog ref={ref} className="folha" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); tentarFechar(); }}
      onClose={(e) => { if (e.target === ref.current) onFechar(); }}>
      <div className="folha-topo">
        <h2 id={id} tabIndex={-1} autoFocus>{titulo}</h2>
        <button type="button" className="icone" aria-label="Fechar" onClick={tentarFechar}><X /></button>
      </div>
      {onSalvar ? (
        <form onSubmit={(e) => { e.preventDefault(); onSalvar(); }}>
          {corpo}
          <div className="folha-rodape">
            {descartar ? (
              <>
                <p role="alert">Há alterações não salvas.</p>
                <button type="button" className="botao claro" onClick={onFechar}>Descartar</button>
                <button type="button" className="botao" onClick={() => setDescartar(false)}>Continuar</button>
              </>
            ) : (
              <>
                {perigo}
                <button type="submit" className="botao">{rotuloSalvar}</button>
              </>
            )}
          </div>
        </form>
      ) : corpo}
    </dialog>
  );
}
