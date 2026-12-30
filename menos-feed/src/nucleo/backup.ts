import { diaValido } from '../../../src/nucleo/datas';
import { ATIVIDADES, CATEGORIAS, todos, um, type Estado, type Tipo } from './tipos';

export const APP = 'menos-feed-mais-vida';
export type Itens = { k: string; v: unknown }[];
export const montar = (e: Estado) => ({ app: APP, versao: 1, em: new Date().toISOString(), itens: Object.values(e).filter((r) => !r.x).map(({ k, v }) => ({ k, v })) });

const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const txt = (x: unknown) => typeof x === 'string';
const lista = (x: unknown) => Array.isArray(x) && x.every(txt);
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
/** Confere os campos que as telas usam. Um arquivo adulterado é recusado antes de tocar nos dados. */
const REGRAS: Record<Tipo, (v: Record<string, unknown>) => boolean> = {
  perfil: (v) => txt(v.nome) && lista(v.interesses) && lista(v.objetivos) && ['leve', 'moderada', 'intensa'].includes(v.intensidade as string) && txt(v.hora) && diaValido(v.inicio),
  tarefa: (v) => txt(v.titulo) && diaValido(v.data) && txt(v.hora) && /^(\d{2}:\d{2})?$/.test(v.hora as string) && num(v.min) && txt(v.area) && txt(v.nota) && ['nenhuma', 'diaria', 'semanal', 'mensal'].includes(v.rep as string) && lista(v.feitas) && lista(v.puladas),
  sessao: (v) => diaValido(v.dia) && num(v.min) && (v.min as number) >= 0 && Object.hasOwn(ATIVIDADES, v.atividade as string) && txt(v.nota),
  estudo: (v) => diaValido(v.dia),
  nota: (v) => txt(v.titulo) && txt(v.texto) && (CATEGORIAS as string[]).includes(v.categoria as string) && lista(v.tags) && lista(v.colecoes) && diaValido(v.dia) && txt(v.fonte) && typeof v.favorito === 'boolean',
  colecao: (v) => txt(v.nome),
  mes: (v) => obj(v.troca) && Object.values(v.troca).every(txt) && lista(v.extras) && lista(v.feitos) && txt(v.reflexao) && txt(v.revisao),
  desafio: (v) => num(v.i) && typeof v.feito === 'boolean',
  imagem: (v) => txt(v.url) && /^data:image\/(jpeg|png|webp);base64,/.test(v.url as string),
};
export type Leitura = { ok: true; itens: Itens; em: string } | { ok: false; erro: string };
export function lerBackup(texto: string): Leitura {
  let x: unknown;
  try { x = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { return { ok: false, erro: 'O arquivo não é um backup legível. Ele pode estar incompleto.' }; }
  if (!obj(x) || x.app !== APP) return { ok: false, erro: 'Este arquivo não é um backup do Menos Feed, Mais Vida.' };
  if (x.versao !== 1) return { ok: false, erro: 'O backup foi feito em uma versão mais nova. Atualize o aplicativo e tente de novo.' };
  if (!Array.isArray(x.itens)) return { ok: false, erro: 'O arquivo não contém os dados.' };
  const itens: Itens = [];
  for (const [n, i] of x.itens.entries()) {
    const erro = { ok: false as const, erro: `O registro ${n + 1} do arquivo está em formato inválido. Nada foi alterado.` };
    if (!obj(i) || !txt(i.k) || !obj(i.v)) return erro;
    const [tipo, ...id] = (i.k as string).split(':');
    if (!Object.hasOwn(REGRAS, tipo) || !id.join(':')) return erro;
    // O perfil usa a chave fixa "eu"; nos demais, a chave precisa coincidir com o id do registro.
    if (tipo !== 'perfil' && i.v.id !== id.join(':')) return erro;
    if (!REGRAS[tipo as Tipo](i.v)) return erro;
    itens.push({ k: i.k as string, v: i.v });
  }
  return { ok: true, itens, em: txt(x.em) ? (x.em as string) : '' };
}
/** Caderno legível em qualquer editor, para que os seus textos não dependam deste aplicativo. */
export function emMarkdown(e: Estado): string {
  const notas = [...todos(e, 'nota')].sort((a, b) => b.dia.localeCompare(a.dia));
  return ['# Meu acervo', ...notas.map((n) => {
    const cols = n.colecoes.map((c) => um(e, 'colecao', c)?.nome).filter(Boolean);
    return [`## ${n.titulo || 'Sem título'}`, `${n.dia} · ${n.categoria}${n.favorito ? ' · Favorito' : ''}`, n.texto, n.fonte && `Fonte: ${n.fonte}`, n.tags.length > 0 && `Tags: ${n.tags.join(', ')}`, cols.length > 0 && `Coleções: ${cols.join(', ')}`].filter(Boolean).join('\n\n');
  })].join('\n\n') + '\n';
}
