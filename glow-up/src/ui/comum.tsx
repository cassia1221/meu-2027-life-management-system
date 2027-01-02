import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, ImagePlus, Plus } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { Folha } from '../../../src/ui/Folha';
import obras from '../conteudo/obras.json';
import { excluir, salvar, useEstado } from '../nucleo/loja';
import { novoId, um, type Mapa, type Tipo } from '../nucleo/tipos';

type Obra = { id: string; titulo: string; autor: string; ano: string; acervo: string; url: string; w: number; h: number };
const obra = (id: string) => (obras as Obra[]).find((o) => o.id === id);
export function Obra({ id, prioridade }: { id: string; prioridade?: boolean }) {
  const o = obra(id);
  return o ? <img className={`obra o-${id}`} src={`./obras/${id}.webp`} width={o.w} height={o.h} alt="" loading={prioridade ? 'eager' : 'lazy'} decoding="async" /> : null;
}
export function Credito({ id }: { id: string }) {
  const o = obra(id);
  return o ? <p className="credito"><cite>{o.titulo}</cite>, {o.autor}, {o.ano}. {o.acervo}. <a href={o.url} target="_blank" rel="noreferrer">Origem</a></p> : null;
}
export const Voltar = ({ para, nome }: { para: string; nome: string }) => <a className="voltar" href={`#${para}`}><ArrowLeft aria-hidden="true" />{nome}</a>;
export function Topo({ titulo, sub, voltar, children }: { titulo: string; sub?: string; voltar?: [string, string]; children?: ReactNode }) {
  return <header className="topo">{voltar && <Voltar para={voltar[0]} nome={voltar[1]} />}<h1>{titulo}</h1>{sub && <p className="lide">{sub}</p>}{children}</header>;
}
export const Linha = ({ href, titulo, sub, extra }: { href: string; titulo: string; sub?: string; extra?: ReactNode }) => (
  <li><a className="linha" href={`#${href}`}><span><strong>{titulo}</strong>{sub && <small>{sub}</small>}</span>{extra ?? <ArrowRight aria-hidden="true" />}</a></li>
);
export function Salvar({ id }: { id: string }) {
  const sim = !!um(useEstado(), 'favorito', id);
  return <button type="button" className="botao claro" aria-pressed={sim} onClick={() => { if (sim) excluir('favorito', id); else void salvar('favorito', { id }); }}>{sim ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}{sim ? 'Salvo' : 'Salvar'}</button>;
}
/** Campo de texto que guarda sozinho ao sair, sem gravar a cada tecla. */
export function TextoAuto({ rotulo, valor, onSalvar, linhas = 3, dica }: { rotulo: string; valor: string; onSalvar: (t: string) => void; linhas?: number; dica?: string }) {
  const [t, setT] = useState<string | null>(null);
  return (
    <label className="campo"><span className="rotulo">{rotulo}</span>{dica && <small>{dica}</small>}
      <textarea rows={linhas} value={t ?? valor} onChange={(e) => setT(e.target.value)} onBlur={() => { if (t !== null && t !== valor) onSalvar(t); setT(null); }} />
    </label>
  );
}
/** Reduz a foto no próprio aparelho. Redesenhar também descarta localização e outros dados do arquivo. */
export async function lerFoto(arquivo: File, lado = 1200): Promise<string> {
  const im = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
  im.close();
  return c.toDataURL('image/jpeg', 0.82);
}
export function EscolherFoto({ rotulo, onFoto, classe = 'botao claro' }: { rotulo: string; onFoto: (url: string) => void; classe?: string }) {
  const [lendo, setLendo] = useState(false);
  return (
    <label className={`${classe} arquivo`}><ImagePlus aria-hidden="true" />{lendo ? 'Preparando…' : rotulo}
      <input type="file" accept="image/*" onChange={async (e) => {
        const alvo = e.currentTarget, f = alvo.files?.[0];
        if (!f) return;
        setLendo(true);
        try { onFoto(await lerFoto(f)); } catch { avisar('Não foi possível abrir esta imagem. Tente uma foto em JPEG ou PNG.'); }
        setLendo(false); alvo.value = '';
      }} />
    </label>
  );
}
export function Foto({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const f = um(useEstado(), 'foto', id);
  return f ? <img className={className} src={f.url} alt={alt} /> : null;
}
export const numero = (s: string) => { const n = Number(s.trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* Formulários descritos por dados: cada cadastro do aplicativo informa só os campos. */
export type Campo<V> = { k: keyof V & string; r: string; t?: 'texto' | 'area' | 'numero' | 'data' | 'escolha' | 'varios' | 'foto' | 'cor' | 'hora' | 'sim'; op?: readonly string[]; obrig?: boolean; dica?: string; tema?: string; se?: (v: V) => boolean };
export function Formulario<V extends { id: string }>({ titulo, campos, inicial, onSalvar, onExcluir, onFechar }: { titulo: string; campos: Campo<V>[]; inicial: V; onSalvar: (v: V) => void; onExcluir?: () => void; onFechar: () => void }) {
  const [v, setV] = useState(inicial), [erro, setErro] = useState(''), base = useId();
  // Números ficam como texto enquanto se digita, para aceitar vírgula.
  const [num, setNum] = useState<Record<string, string>>(() => Object.fromEntries(campos.filter((c) => c.t === 'numero').map((c) => [c.k, inicial[c.k] ? String(inicial[c.k]).replace('.', ',') : ''])));
  const [foto, setFoto] = useState<{ k: string; url: string; tema: string } | null>(null);
  const por = (k: string, x: unknown) => setV((a) => ({ ...a, [k]: x }));
  const sujo = JSON.stringify(v) !== JSON.stringify(inicial) || !!foto || campos.some((c) => c.t === 'numero' && numero(num[c.k]) !== Number(inicial[c.k]));
  return (
    <Folha titulo={titulo} onFechar={onFechar} sujo={sujo} onSalvar={() => {
      const falta = campos.find((c) => c.obrig && (!c.se || c.se(v)) && !String(v[c.k] ?? '').trim());
      if (falta) { setErro(`Preencha: ${falta.r}.`); document.getElementById(`${base}${falta.k}`)?.focus(); return; }
      const final = { ...v, ...Object.fromEntries(campos.filter((c) => c.t === 'numero').map((c) => [c.k, numero(num[c.k])])) } as V;
      if (foto) { const id = novoId(); void salvar('foto', { id, url: foto.url, tema: foto.tema, dia: ((v as unknown as { dia?: string }).dia) || new Date().toLocaleDateString('en-CA'), nota: '' }); (final as Record<string, unknown>)[foto.k] = id; }
      onSalvar(final);
    }} perigo={onExcluir && <button type="button" className="botao perigo" onClick={onExcluir}>Excluir</button>}>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {campos.filter((c) => !c.se || c.se(v)).map((c) => {
        const id = base + c.k, x = v[c.k] as unknown;
        if (c.t === 'varios') { const l = x as string[]; return <fieldset key={c.k} className="campo"><legend className="rotulo">{c.r}</legend>{c.dica && <small>{c.dica}</small>}<div className="fichas">{c.op!.map((o) => <label key={o} className="ficha"><input type="checkbox" checked={l.includes(o)} onChange={() => por(c.k, l.includes(o) ? l.filter((y) => y !== o) : [...l, o])} /><span>{o}</span></label>)}</div></fieldset>; }
        if (c.t === 'sim') return <label key={c.k} className="marcar"><input type="checkbox" checked={x as boolean} onChange={(e) => por(c.k, e.target.checked)} /><span>{c.r}</span></label>;
        if (c.t === 'foto') return <div key={c.k} className="campo"><span className="rotulo">{c.r}</span>{foto?.k === c.k ? <img className="previa" src={foto.url} alt="Foto escolhida" /> : x ? <Foto id={x as string} alt="Foto atual" className="previa" /> : null}<div className="acoes"><EscolherFoto rotulo={x || foto ? 'Trocar foto' : 'Escolher foto'} onFoto={(url) => setFoto({ k: c.k, url, tema: c.tema ?? 'Look' })} />{(x || foto) && <button type="button" className="botao claro" onClick={() => { setFoto(null); por(c.k, ''); }}>Retirar</button>}</div></div>;
        return (
          <div key={c.k} className="campo"><label className="rotulo" htmlFor={id}>{c.r}</label>{c.dica && <small>{c.dica}</small>}
            {c.t === 'area' ? <textarea id={id} rows={3} value={x as string} onChange={(e) => por(c.k, e.target.value)} />
              : c.t === 'escolha' ? <select id={id} value={x as string} onChange={(e) => por(c.k, e.target.value)}>{!c.op!.includes(x as string) && <option value={x as string}>{(x as string) || 'Escolha'}</option>}{c.op!.map((o) => <option key={o}>{o}</option>)}</select>
              : c.t === 'numero' ? <input id={id} inputMode="decimal" value={num[c.k]} onChange={(e) => setNum({ ...num, [c.k]: e.target.value })} />
              : <input id={id} type={c.t === 'data' ? 'date' : c.t === 'cor' ? 'color' : c.t === 'hora' ? 'time' : 'text'} list={c.op ? `${id}l` : undefined} value={x as string} onChange={(e) => por(c.k, e.target.value)} />}
            {c.op && !c.t && <datalist id={`${id}l`}>{c.op.map((o) => <option key={o} value={o} />)}</datalist>}
          </div>
        );
      })}
    </Folha>
  );
}
/** Lista com cadastro, edição e exclusão reversível. */
export function Cadastro<T extends Tipo>({ tipo, itens, campos, novo, rotuloNovo, tituloForm, linha, vazio, children }: {
  tipo: T; itens: Mapa[T][]; campos: Campo<Mapa[T]>[]; novo: () => Mapa[T]; rotuloNovo: string; tituloForm: string; vazio: string; children?: ReactNode;
  linha: (v: Mapa[T]) => { titulo: string; sub?: string; foto?: string; cor?: string; alerta?: string };
}) {
  const [f, setF] = useState<Mapa[T] | null>(null);
  const existe = !!f && itens.some((i) => i.id === f.id);
  return (
    <>
      <div className="acoes"><button type="button" className="botao" onClick={() => setF(novo())}><Plus aria-hidden="true" />{rotuloNovo}</button></div>
      {children}
      {!itens.length ? <p className="vazio">{vazio}</p> : (
        <ul className="linhas">{itens.map((v) => { const l = linha(v); return (
          <li key={v.id}><button type="button" className="linha" onClick={() => setF(v)}>{l.foto ? <Foto id={l.foto} alt="" className="mini" /> : l.cor && <i className="mini" style={{ background: l.cor }} />}<span><strong>{l.titulo}</strong>{l.sub && <small>{l.sub}</small>}{l.alerta && <small className="alerta">{l.alerta}</small>}</span></button></li>
        ); })}</ul>
      )}
      {f && <Formulario titulo={existe ? `Editar: ${tituloForm}` : tituloForm} campos={campos as unknown as Campo<{ id: string }>[]} inicial={f} onFechar={() => setF(null)}
        onSalvar={(v) => { void salvar(tipo, v as Mapa[T]); setF(null); avisar('Salvo.'); }}
        onExcluir={existe ? () => { const d = excluir(tipo, f.id); setF(null); avisar('Excluído.', d); } : undefined} />}
    </>
  );
}
export function baixar(nome: string, conteudo: BlobPart, tipo: string) {
  const u = URL.createObjectURL(new Blob([conteudo], { type: tipo })), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
/** No celular abre o menu de compartilhar, que permite salvar em Arquivos. No computador, baixa. */
export async function entregar(nome: string, conteudo: BlobPart, tipo: string) {
  const f = new File([conteudo], nome, { type: tipo });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  baixar(nome, conteudo, tipo);
}
