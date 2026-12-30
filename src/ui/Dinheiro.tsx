import { useState } from 'react';
import { numero } from '../nucleo/tipos';
import { Entrada } from './pecas';

const exibir = (v: unknown) => (v == null || v === '' ? '' : numero(v).toLocaleString('pt-BR', { minimumFractionDigits: numero(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }));
/** Guarda a cada tecla; ao sair do campo, mostra o valor formatado. */
export function Dinheiro({ rotulo, valor, mudar, dica, placeholder }: { rotulo: string; valor: unknown; mudar: (n: number | null) => void; dica?: string; placeholder?: string }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <Entrada rotulo={rotulo} dica={dica} placeholder={placeholder} inputMode="decimal" value={texto ?? exibir(valor)}
      onFocus={() => setTexto(exibir(valor))} onBlur={() => setTexto(null)}
      onChange={(e) => { setTexto(e.target.value); mudar(/\d/.test(e.target.value) ? Math.abs(numero(e.target.value)) : null); }} />
  );
}
