import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { Folha } from './Folha';
import { PILARES, emPct } from '../nucleo/tipos';

type Rotulo = { rotulo: string; dica?: string; erro?: string };
export function Campo({ rotulo, dica, erro, children }: Rotulo & { children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode }) {
  const id = useId(), nota = erro || dica;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children({ id, 'aria-describedby': nota ? `${id}n` : undefined, 'aria-invalid': erro ? true : undefined })}
      {nota && <p id={`${id}n`} className={erro ? 'erro' : 'nota'}>{nota}</p>}
    </div>
  );
}
export const Entrada = ({ rotulo, dica, erro, ...p }: Rotulo & InputHTMLAttributes<HTMLInputElement>) =>
  <Campo {...{ rotulo, dica, erro }}>{(a) => <input autoComplete="off" {...p} {...a} />}</Campo>;
export const Texto = ({ rotulo, dica, erro, ...p }: Rotulo & TextareaHTMLAttributes<HTMLTextAreaElement>) =>
  <Campo {...{ rotulo, dica, erro }}>{(a) => <textarea rows={2} {...p} {...a} />}</Campo>;
export const Escolha = ({ rotulo, dica, valor, opcoes, mudar }: Rotulo & { valor: string; opcoes: readonly (readonly [string, string])[]; mudar: (v: string) => void }) =>
  <Campo rotulo={rotulo} dica={dica}>{(a) => <select {...a} value={valor} onChange={(e) => mudar(e.target.value)}>{!opcoes.some((o) => o[0] === valor) && <option value={valor}>Escolher</option>}{opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}</Campo>;
export const EscolhaPilar = (p: { valor: string; mudar: (v: string) => void }) => <Escolha rotulo="Pilar" opcoes={PILARES} {...p} />;

export function Segmentos<T extends string>({ rotulo, valor, opcoes, mudar }: { rotulo: string; valor: T | undefined; opcoes: readonly (readonly [T, string])[]; mudar: (v: T) => void }) {
  return <div className="segmentos" role="group" aria-label={rotulo}>{opcoes.map(([v, t]) => <button type="button" key={v} aria-pressed={v === valor} onClick={() => mudar(v)}>{t}</button>)}</div>;
}
/** Linha com círculo de marcar. `aoAbrir` torna o texto um botão separado. */
export function Marcar({ marcado, aoMarcar, titulo, detalhe, aoAbrir, acao }: { marcado: boolean; aoMarcar: () => void; titulo: string; detalhe?: ReactNode; aoAbrir?: () => void; acao?: ReactNode }) {
  const circulo = <span className="circulo">{marcado && <Check strokeWidth={3} aria-hidden="true" />}</span>;
  const corpo = <span className="corpo">{titulo}{detalhe && <small>{detalhe}</small>}</span>;
  return (
    <li className={'linha' + (marcado ? ' feita' : '')}>
      {aoAbrir ? (
        <><button type="button" className="so-circulo" role="checkbox" aria-checked={marcado} aria-label={titulo} onClick={aoMarcar}>{circulo}</button>
          <button type="button" className="abrir" aria-label={`Editar: ${titulo}`} onClick={aoAbrir}>{corpo}</button></>
      ) : <button type="button" className="abrir marcar" role="checkbox" aria-checked={marcado} aria-label={titulo} onClick={aoMarcar}>{circulo}{corpo}</button>}
      {acao}
    </li>
  );
}
/** Linha que leva a outra tela ou abre uma janela. */
export function Ir({ titulo, detalhe, valor, href, onClick }: { titulo: ReactNode; detalhe?: ReactNode; valor?: ReactNode; href?: string; onClick?: () => void }) {
  const x = <><span className="corpo">{titulo}{detalhe && <small>{detalhe}</small>}</span>{valor != null && <span className="valor">{valor}</span>}<ChevronRight className="seta" aria-hidden="true" /></>;
  return <li className="linha">{href ? <a className="abrir" href={href}>{x}</a> : <button type="button" className="abrir" onClick={onClick}>{x}</button>}</li>;
}
/** Linha que se abre no lugar. */
export function Dobra({ titulo, valor, children, destaque }: { titulo: string; valor?: ReactNode; children: ReactNode; destaque?: boolean }) {
  const [aberta, setAberta] = useState(false), id = useId();
  return (
    <div className="dobra">
      <button type="button" className="abrir" aria-expanded={aberta} aria-controls={id} onClick={() => setAberta(!aberta)}>
        <span className="corpo">{titulo}</span>{valor != null && <span className={'valor' + (destaque ? ' grande' : '')}>{valor}</span>}<ChevronRight className="seta" aria-hidden="true" />
      </button>
      <div id={id} hidden={!aberta} className="dobra-corpo">{aberta && children}</div>
    </div>
  );
}
export const Barra = ({ valor, esperado = 0 }: { valor: number; esperado?: number }) => (
  <div className="barra" role="img" aria-label={`${emPct(valor)} realizado${esperado ? `, ${emPct(esperado)} esperado até hoje` : ''}`}>
    <i style={{ width: emPct(valor) }} />{esperado > 0 && <b style={{ left: emPct(esperado) }} />}
  </div>
);
export const Vazio = ({ children }: { children: ReactNode }) => <p className="vazio">{children}</p>;
export const Voltar = ({ href, children }: { href: string; children: string }) => <a className="voltar" href={href}><ChevronLeft aria-hidden="true" />{children}</a>;
export function Secao({ titulo, lado, children }: { titulo: string; lado?: ReactNode; children: ReactNode }) {
  const id = useId();
  return <section aria-labelledby={id}><div className="topo"><h2 id={id}>{titulo}</h2>{lado}</div>{children}</section>;
}
export function Navegar({ titulo, antes, depois }: { titulo: string; antes?: () => void; depois?: () => void }) {
  return (
    <div className="navegar">
      <button type="button" className="icone" aria-label="Anterior" disabled={!antes} onClick={antes}><ChevronLeft /></button>
      <p aria-live="polite">{titulo}</p>
      <button type="button" className="icone" aria-label="Próximo" disabled={!depois} onClick={depois}><ChevronRight /></button>
    </div>
  );
}
/** Para entrar uma, sai uma: pergunta qual será pausada. */
export function Troca({ motivo, opcoes, titulo, escolher, fechar }: { titulo: string; motivo: string; opcoes: { id: string; nome: string }[]; escolher: (id: string) => void; fechar: () => void }) {
  return (
    <Folha titulo={titulo} onFechar={fechar}>
      <p>{motivo}</p>
      <ul className="lista">{opcoes.map((o) => <Ir key={o.id} titulo={o.nome} onClick={() => escolher(o.id)} />)}</ul>
      <button type="button" className="botao claro" onClick={fechar}>Deixar como está</button>
    </Folha>
  );
}
