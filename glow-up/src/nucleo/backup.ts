import type { Estado, Registro, Tipo } from './tipos';

export const APP = 'glow-up';
/** Campos de cada registro: s texto, n número, b sim ou não, l lista de textos, d data. Com "?" o campo pode vir vazio. */
const REGRAS: Record<Tipo, Record<string, string>> = {
  perfil: { nome: 's', cuidado: 's' }, secao: { area: 's', titulo: 's', ordem: 'n', itens: 'i' },
  foto: { url: 'f', tema: 's', dia: 'd', nota: 's' },
  peca: { nome: 's', categoria: 's', cor: 'c', tecido: 's', marca: 's', tamanho: 's', preco: 'n', ocasioes: 'l', foto: 's', obs: 's' },
  look: { nome: 's', pecas: 'l', ocasiao: 's', obs: 's', dias: 'l' },
  produto: { linha: 's', nome: 's', marca: 's', funcao: 's', ativos: 'l', composicao: 's', periodo: 's', frequencia: 's', preco: 'n', aberto: 'd?', meses: 'n', avaliacao: 's', obs: 's' },
  coloracao: { dia: 'd', marca: 's', numeracao: 's', oxidante: 's', profissional: 's', semanas: 'n', resultado: 's', foto: 's' },
  tecido: { r: 's' }, cor: { v: 's' }, rosto: { testa: 'n', macas: 'n', mandibula: 'n', comprimento: 'n' },
  treino: { dia: 'd', tipo: 's', min: 'n', km: 'n', obs: 's' }, medida: { dia: 'd', cintura: 'n', quadril: 'n', braco: 'n', coxa: 'n', obs: 's' },
  item: { titulo: 's', momento: 's', minimo: 'b', hora: 's', dias: 'l', ordem: 'n' }, dia: { feitos: 'l' }, lido: { dia: 'd' }, favorito: {}, nota: { texto: 's' }, passos: { feitos: 'l' },
  pratica: { dia: 'd', exercicio: 's', situacao: 's', fiz: 's', proxima: 's' },
  repertorio: { dia: 'd', titulo: 's', tema: 's', aprendi: 's', surpreendeu: 's', aprofundar: 's', aplicar: 's' },
  mes: { sentir: 's', construindo: 's', abandonando: 's', bem: 's', ajustar: 's' },
  evolucao: { dia: 'd', dimensao: 's', texto: 's', foto: 's' },
  meta: { titulo: 's', dimensao: 's', prazo: 'd?', porque: 's', passos: 's', feitos: 'l', concluida: 'b' },
};
const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const dia = (x: unknown) => { const m = typeof x === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(x); if (!m) return false; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]; };
function confere(r: string, x: unknown): boolean {
  switch (r) {
    case 's': return typeof x === 'string';
    case 'n': return typeof x === 'number' && Number.isFinite(x) && x >= 0;
    case 'b': return typeof x === 'boolean';
    case 'l': return Array.isArray(x) && x.every((y) => typeof y === 'string');
    case 'd': return dia(x);
    case 'd?': return x === '' || dia(x);
    case 'c': return typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
    case 'f': return typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
    case 'i': return Array.isArray(x) && x.every((y) => obj(y) && typeof y.x === 'string' && ['observado', 'declarado', 'hipotese', 'orientacao'].includes(y.t as string));
  }
  return false;
}
/** `comFotos` falso retira as imagens, para um arquivo que possa ficar em local menos reservado. */
export function montar(e: Estado, comFotos = true) {
  return { app: APP, tipo: 'backup', versao: 1, em: new Date().toISOString(), itens: Object.values(e).filter((r) => comFotos || !r.k.startsWith('foto:')) };
}
export type Leitura = { ok: true; itens: Registro[]; em: string; dossie: boolean } | { ok: false; erro: string };
/** Confere o arquivo inteiro antes de tocar nos dados. Um dossiê acrescenta; um backup substitui. */
export function lerArquivo(texto: string): Leitura {
  let x: unknown;
  try { x = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { return { ok: false, erro: 'O arquivo não é legível. Ele pode estar incompleto.' }; }
  if (!obj(x) || x.app !== APP) return { ok: false, erro: 'Este arquivo não é do Glow Up.' };
  if (x.versao !== 1) return { ok: false, erro: 'O arquivo é de uma versão mais nova. Atualize o aplicativo e tente de novo.' };
  if (!Array.isArray(x.itens)) return { ok: false, erro: 'O arquivo não contém os dados.' };
  const itens: Registro[] = [];
  for (const [n, i] of x.itens.entries()) {
    const erro = { ok: false as const, erro: `O registro ${n + 1} do arquivo está em formato inválido. Nada foi alterado.` };
    if (!obj(i) || typeof i.k !== 'string' || !obj(i.v)) return erro;
    const p = i.k.indexOf(':'), tipo = i.k.slice(0, p), v = i.v;
    if (p < 1 || !Object.hasOwn(REGRAS, tipo) || v.id !== i.k.slice(p + 1) || !v.id) return erro;
    if (!Object.entries(REGRAS[tipo as Tipo]).every(([c, r]) => confere(r, v[c]))) return erro;
    itens.push({ k: i.k, v });
  }
  return { ok: true, itens, em: typeof x.em === 'string' ? x.em : '', dossie: x.tipo === 'dossie' };
}
