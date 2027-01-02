import { Fragment, type ReactNode } from 'react';
import type { Bloco } from '../nucleo/texto';
import { Ilustra } from './Ilustra';

/** Trechos com **negrito**, *itálico* e [[destino|texto]]. Destino sem barra inicial é um guia. */
export function inline(s: string): ReactNode {
  return s.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[\[[^\]]+\]\])/).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('[[')) { const [d, t] = p.slice(2, -2).split('|'); return <a key={i} href={`#${d.startsWith('/') ? d : `/guia/${d}`}`}>{t}</a>; }
    if (p.length > 2 && p.startsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
export function Blocos({ blocos }: { blocos: Bloco[] }) {
  return blocos.map((b, i) => {
    switch (b.t) {
      case 'h': return <h2 key={i}>{b.x}</h2>;
      case 'p': return <p key={i}>{inline(b.x)}</p>;
      case 'aviso': return <p key={i} className="atencao"><strong>Atenção.</strong> {inline(b.x)}</p>;
      case 'exemplo': return <blockquote key={i}>{inline(b.x)}</blockquote>;
      case 'fig': return <Ilustra key={i} nome={b.x} />;
      case 'ul': return <ul key={i} className="pontos">{b.itens.map((x) => <li key={x}>{inline(x)}</li>)}</ul>;
      case 'ol': return <ol key={i} className="passos">{b.itens.map((x) => <li key={x}><span>{inline(x)}</span></li>)}</ol>;
      case 'tabela': {
        const [cab, ...linhas] = b.linhas;
        return <div key={i} className="tabela" tabIndex={0} role="region" aria-label={`Tabela: ${cab.join(', ')}`}><table><thead><tr>{cab.map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead><tbody>{linhas.map((l, k) => <tr key={k}>{l.map((c, j) => (j ? <td key={j}>{inline(c)}</td> : <th key={j} scope="row">{inline(c)}</th>))}</tr>)}</tbody></table></div>;
      }
    }
  });
}
