import { ArrowLeft, ArrowUpRight, Bookmark, BookmarkCheck } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { hojeLocal } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { AREAS, type Area, type Fonte, type Item } from '../conteudo';
import { obrasDe, type Obra } from '../conteudo/obras';
import { useEstado, salvar } from '../nucleo/loja';
import { novoId, todos, type Categoria } from '../nucleo/tipos';

/** Sem imagem livre de direitos, a página recebe uma prancha tipográfica, e não uma foto genérica. */
export function Prancha({ titulo, area, className = '' }: { titulo: string; area: Area | 'livre'; className?: string }) {
  const limpo = titulo.replace(/^(A|O|As|Os|O que é o?)\s+/i, '');
  return <div className={`prancha p-${area} ${className}`} aria-hidden="true"><span>{limpo.charAt(0).toLocaleUpperCase('pt-BR')}</span><i /></div>;
}
export function Figura({ obra, prioridade, className = '' }: { obra: Obra; prioridade?: boolean; className?: string }) {
  return (
    <img className={`${className}${obra.h > obra.w ? ' em-pe' : ''}`} src={`./obras/${obra.id}.webp`} width={obra.w} height={obra.h} alt={`${obra.titulo}, de ${obra.autor}`}
      loading={prioridade ? 'eager' : 'lazy'} decoding="async" />
  );
}
export const Credito = ({ o }: { o: Obra }) => <figcaption><cite>{o.titulo}</cite>, {o.autor}, {o.ano}. {o.acervo}. <a href={o.url} target="_blank" rel="noreferrer">Ver a origem</a></figcaption>;
export function Capa({ item, prioridade, className = '' }: { item: Item; prioridade?: boolean; className?: string }) {
  const o = obrasDe(item.id)[0];
  return o ? <Figura obra={o} prioridade={prioridade} className={className} /> : <Prancha titulo={item.titulo} area={item.area} className={className} />;
}
export function Cartao({ item, motivo, visto }: { item: Item; motivo?: string; visto?: boolean }) {
  return (
    <a className="cartao" href={`#${item.rota}`}>
      <Capa item={item} />
      <div><p className="chapeu">{AREAS[item.area].curto}{visto && ' · estudado'}</p><h3>{item.titulo}</h3><p className="legenda">{motivo ?? item.sub}</p></div>
    </a>
  );
}
export function Topo({ chapeu, titulo, children, voltar }: { chapeu?: string; titulo: string; children?: ReactNode; voltar?: string }) {
  return (
    <header className="topo">
      {voltar && <a className="voltar" href={`#${voltar}`}><ArrowLeft aria-hidden="true" />Voltar</a>}
      {chapeu && <p className="chapeu">{chapeu}</p>}
      <h1>{titulo}</h1>
      {children}
    </header>
  );
}
export const Fontes = ({ fontes }: { fontes: Fonte[] }) => (
  <ul className="fontes">{fontes.map(([n, u]) => <li key={u + n}><a href={u} target="_blank" rel="noreferrer">{n}<ArrowUpRight aria-hidden="true" /></a></li>)}</ul>
);
/** Guarda uma referência no acervo ligada ao item. Se já estiver lá, leva até ela. */
export function BotaoAcervo({ item, categoria, fonte }: { item: Item; categoria: Categoria; fonte: string }) {
  const e = useEstado();
  const nota = todos(e, 'nota').find((n) => n.item === item.id && n.categoria === categoria);
  if (nota) return <a className="botao claro" href={`#/acervo/nota/${nota.id}`}><BookmarkCheck aria-hidden="true" />No seu acervo</a>;
  return (
    <button type="button" className="botao claro" onClick={() => {
      const id = novoId();
      void salvar('nota', id, { id, titulo: item.titulo, texto: item.sub, categoria, tags: [AREAS[item.area].curto.toLowerCase()], dia: hojeLocal(), fonte, favorito: false, colecoes: [], item: item.id });
      avisar('Guardado no acervo.');
    }}><Bookmark aria-hidden="true" />Salvar no acervo</button>
  );
}
/** Confirmação para o que não se desfaz facilmente. */
export function Confirmar({ titulo, texto, acao, onSim, onFechar }: { titulo: string; texto: string; acao: string; onSim: () => void; onFechar: () => void }) {
  return <Folha titulo={titulo} onFechar={onFechar}><p>{texto}</p><div className="acoes"><button type="button" className="botao perigo" onClick={onSim}>{acao}</button><button type="button" className="botao claro" onClick={onFechar}>Cancelar</button></div></Folha>;
}
/** Campo de texto que guarda sozinho ao sair, sem gravar a cada tecla. */
export function TextoAuto({ rotulo, valor, onSalvar, linhas = 4, dica }: { rotulo: string; valor: string; onSalvar: (t: string) => void; linhas?: number; dica?: string }) {
  const [t, setT] = useState<string | null>(null);
  return (
    <label className="campo"><span className="rotulo">{rotulo}</span>{dica && <span className="legenda">{dica}</span>}
      <textarea rows={linhas} value={t ?? valor} onChange={(e) => setT(e.target.value)} onBlur={() => { if (t !== null && t !== valor) onSalvar(t); setT(null); }} />
    </label>
  );
}
export function baixar(nome: string, conteudo: string, tipo: string) {
  const u = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export const enviar = (rota: string) => { location.hash = '#' + rota; };
