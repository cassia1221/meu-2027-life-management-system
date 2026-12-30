import { Plus, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataCompleta, hojeLocal } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { Campo, Entrada } from '../../../src/ui/pecas';
import { item, semAcento } from '../conteudo';
import { excluir, ler, salvar, salvarVarios, useEstado } from '../nucleo/loja';
import { CATEGORIAS, novoId, todos, um, type Categoria, type Nota } from '../nucleo/tipos';
import { Topo, enviar } from '../ui/comum';

export function filtrar(notas: Nota[], f: { q: string; categoria: string; colecao: string; tag: string; favoritos: boolean }) {
  const q = semAcento(f.q.trim());
  return notas.filter((n) => (!f.categoria || n.categoria === f.categoria) && (!f.colecao || n.colecoes.includes(f.colecao)) && (!f.tag || n.tags.includes(f.tag)) && (!f.favoritos || n.favorito)
    && (!q || semAcento([n.titulo, n.texto, n.fonte, ...n.tags].join(' ')).includes(q))).sort((a, b) => b.dia.localeCompare(a.dia));
}
const LIMPO = { q: '', categoria: '', colecao: '', tag: '', favoritos: false };
export function Acervo({ secao, id }: { secao: string; id: string }) {
  const e = useEstado(), notas = todos(e, 'nota');
  const colecoes = [...todos(e, 'colecao')].sort((a, b) => a.nome.localeCompare(b.nome));
  const [f, setF] = useState(LIMPO);
  const [max, setMax] = useState(24);
  const [col, setCol] = useState<{ id: string; nome: string } | null>(null);
  const l = useMemo(() => filtrar(notas, f), [notas, f]);
  const tags = [...new Set(notas.flatMap((n) => n.tags))].sort();
  const m = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setMax(24); };
  const aberta = secao === 'nota' ? um(e, 'nota', id) : undefined, filtrado = JSON.stringify(f) !== JSON.stringify(LIMPO);
  return (
    <div className="conteudo">
      <Topo chapeu="Caderno de descobertas" titulo="Meu acervo" />
      <a className="botao largo" href="#/acervo/nova"><Plus aria-hidden="true" />Nova anotação</a>
      {notas.length > 0 && <div className="filtros">
        <div className="busca"><Search aria-hidden="true" /><input type="search" aria-label="Pesquisar no acervo" placeholder="Pesquisar no acervo" value={f.q} onChange={(x) => m({ q: x.target.value })} /></div>
        <select aria-label="Categoria" value={f.categoria} onChange={(x) => m({ categoria: x.target.value })}><option value="">Todas as categorias</option>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Tag" value={f.tag} onChange={(x) => m({ tag: x.target.value })}><option value="">Todas as tags</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
        <button type="button" className="botao claro" aria-pressed={f.favoritos} onClick={() => m({ favoritos: !f.favoritos })}><Star aria-hidden="true" />Favoritos</button>
        {filtrado && <button type="button" className="botao claro" onClick={() => m(LIMPO)}>Limpar filtros</button>}
      </div>}
      {notas.length === 0 ? <p className="vazio">Seu caderno está em branco. Guarde uma descoberta, uma frase que ouviu ou uma ideia que ainda não sabe explicar.</p>
        : l.length === 0 ? <p className="vazio">Nenhuma anotação corresponde aos filtros.</p>
        : <ul className="caderno" aria-label="Anotações">{l.slice(0, max).map((n) => { const img = n.imagem && um(e, 'imagem', n.imagem); return <li key={n.id} className={n.categoria === 'Frase' ? 'frase' : undefined}><a href={`#/acervo/nota/${n.id}`}>{img && <img src={img.url} alt="" />}<p className="chapeu">{n.categoria}{n.favorito && ' · favorito'}</p><h2>{n.titulo || 'Sem título'}</h2><p className="trecho">{n.texto}</p><p className="legenda">{dataCompleta(n.dia)}</p></a></li>; })}</ul>}
      {l.length > max && <button type="button" className="botao claro" onClick={() => setMax(max + 24)}>Mostrar mais {Math.min(24, l.length - max)}</button>}
      <section aria-labelledby="t-col"><div className="secao-topo"><h2 id="t-col">Coleções</h2><button type="button" className="icone" aria-label="Nova coleção" onClick={() => setCol({ id: '', nome: '' })}><Plus /></button></div>
        <ul className="colecoes">{colecoes.map((c) => <li key={c.id}><button type="button" aria-pressed={f.colecao === c.id} onClick={() => { m({ ...LIMPO, colecao: f.colecao === c.id ? '' : c.id }); scrollTo({ top: 0 }); }}>{c.nome}<span>{notas.filter((n) => n.colecoes.includes(c.id)).length}</span></button><button type="button" className="botao mini" aria-label={`Editar ${c.nome}`} onClick={() => setCol(c)}>Editar</button></li>)}</ul></section>
      {secao === 'nova' && <NotaFolha key="nova" />}
      {aberta && <NotaFolha key={aberta.id} nota={aberta} />}
      {col && <Folha titulo={col.id ? 'Editar coleção' : 'Nova coleção'} onFechar={() => setCol(null)} onSalvar={() => { const nome = col.nome.trim(); if (!nome) return; const i = col.id || novoId(); void salvar('colecao', i, { id: i, nome }); setCol(null); }}
        perigo={col.id && <button type="button" className="botao claro perigo-texto" onClick={() => { const c = col.id; const desfazer = excluir('colecao', c); if (f.colecao === c) setF(LIMPO); setCol(null); avisar('Coleção excluída. As anotações foram mantidas.', desfazer); }}>Excluir</button>}>
        <Entrada rotulo="Nome" required maxLength={80} value={col.nome} onChange={(x) => setCol({ ...col, nome: x.target.value })} /></Folha>}
    </div>
  );
}
/** Reduz a foto antes de guardar: cabe no aparelho e perde os metadados, inclusive a localização. */
async function reduzir(arq: File): Promise<string> {
  const url = URL.createObjectURL(arq);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
function NotaFolha({ nota }: { nota?: Nota }) {
  const e = useEstado();
  const [n, setN] = useState<Nota>(() => nota ?? { id: novoId(), titulo: '', texto: '', categoria: 'Ideia', tags: [], dia: hojeLocal(), fonte: '', favorito: false, colecoes: [] });
  const [tags, setTags] = useState(n.tags.join(', '));
  const [img, setImg] = useState<string | undefined>(() => (nota?.imagem ? um(ler(), 'imagem', nota.imagem)?.url : undefined));
  const [sujo, setSujo] = useState(false);
  const [erro, setErro] = useState('');
  const m = (p: Partial<Nota>) => { setN({ ...n, ...p }); setSujo(true); setErro(''); };
  const fechar = () => { if (location.hash.startsWith('#/acervo/')) enviar('/acervo'); }, origem = n.item ? item(n.item) : undefined;
  const antiga = nota?.imagem ? um(ler(), 'imagem', nota.imagem)?.url : undefined;
  function guardarNota() {
    if (!n.titulo.trim() && !n.texto.trim() && !img) return setErro('Escreva um título, um texto ou escolha uma imagem.');
    if (!n.dia) return;
    const nova: Nota = { ...n, titulo: n.titulo.trim(), tags: [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))] };
    const itens: Parameters<typeof salvarVarios>[0] = [];
    if (img !== antiga) {
      if (nota?.imagem) excluir('imagem', nota.imagem);
      delete nova.imagem;
      if (img) { nova.imagem = novoId(); itens.push({ tipo: 'imagem', id: nova.imagem, v: { id: nova.imagem, url: img } }); }
    }
    void salvarVarios([...itens, { tipo: 'nota', id: nova.id, v: nova }]).then((ok) => { if (ok) avisar('Guardado no acervo.'); });
    fechar();
  }
  return (
    <Folha titulo={nota ? 'Anotação' : 'Nova anotação'} sujo={sujo} onFechar={fechar} onSalvar={guardarNota}
      perigo={nota && <button type="button" className="botao claro perigo-texto" onClick={() => { const d1 = excluir('nota', nota.id), d2 = nota.imagem ? excluir('imagem', nota.imagem) : undefined; fechar(); avisar('Anotação excluída.', () => { d1(); d2?.(); }); }}>Excluir</button>}>
      {origem && <p>Sobre <a href={`#${origem.rota}`}>{origem.titulo}</a></p>}
      <Entrada rotulo="Título" value={n.titulo} erro={erro} maxLength={200} onChange={(x) => m({ titulo: x.target.value })} />
      <Campo rotulo="Texto">{(a) => <textarea {...a} rows={7} value={n.texto} onChange={(x) => m({ texto: x.target.value })} />}</Campo>
      <div className="par"><Campo rotulo="Categoria">{(a) => <select {...a} value={n.categoria} onChange={(x) => m({ categoria: x.target.value as Categoria })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>}</Campo><Entrada rotulo="Data" type="date" required value={n.dia} onChange={(x) => m({ dia: x.target.value })} /></div>
      {img ? <div className="imagem-nota"><img src={img} alt="Imagem da anotação" /><button type="button" className="botao mini" onClick={() => { setImg(undefined); setSujo(true); }}>Retirar imagem</button></div>
        : <Campo rotulo="Imagem">{(a) => <input {...a} type="file" accept="image/*" onChange={(x) => { const f = x.target.files?.[0]; if (f) reduzir(f).then((u) => { setImg(u); setSujo(true); setErro(''); }, () => setErro('Não foi possível ler esta imagem. Tente um arquivo JPG ou PNG.')); }} />}</Campo>}
      <Entrada rotulo="Tags" dica="Separe por vírgulas." value={tags} onChange={(x) => { setTags(x.target.value); setSujo(true); }} />
      <Entrada rotulo="Fonte" dica="Livro, página, endereço ou pessoa." value={n.fonte} onChange={(x) => m({ fonte: x.target.value })} />
      <fieldset><legend className="rotulo">Coleções</legend>{todos(e, 'colecao').map((c) => <label key={c.id} className="linha-check"><input type="checkbox" checked={n.colecoes.includes(c.id)} onChange={(x) => m({ colecoes: x.target.checked ? [...n.colecoes, c.id] : n.colecoes.filter((y) => y !== c.id) })} />{c.nome}</label>)}</fieldset>
      <label className="linha-check"><input type="checkbox" checked={n.favorito} onChange={(x) => m({ favorito: x.target.checked })} />Favorito</label>
      {n.categoria === 'Experiência' && <label className="linha-check"><input type="checkbox" checked={!!n.museu} onChange={(x) => m({ museu: x.target.checked })} />Foi uma visita a museu ou exposição</label>}
    </Folha>
  );
}
