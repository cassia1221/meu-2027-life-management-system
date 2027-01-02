/** Formato de texto dos guias: um Markdown reduzido, lido aqui e mostrado por ui/Texto.tsx. */
export type Bloco =
  | { t: 'h' | 'p' | 'aviso' | 'exemplo' | 'fig'; x: string }
  | { t: 'ul' | 'ol'; itens: string[] }
  | { t: 'tabela'; linhas: string[][] };
export type Artigo = { id: string; area: string; titulo: string; grupo: string; resumo: string; fontes: string[]; blocos: Bloco[]; minutos: number };

export function blocos(md: string): Bloco[] {
  const r: Bloco[] = [];
  for (const bruta of md.split('\n')) {
    const l = bruta.trim();
    if (!l) { r.push({ t: 'p', x: '' }); continue; }
    const ult = r.at(-1);
    let m: RegExpExecArray | null;
    if (l.startsWith('## ')) r.push({ t: 'h', x: l.slice(3) });
    else if (l.startsWith('! ')) r.push({ t: 'aviso', x: l.slice(2) });
    else if (l.startsWith('> ')) r.push({ t: 'exemplo', x: l.slice(2) });
    else if ((m = /^\{(.+)\}$/.exec(l))) r.push({ t: 'fig', x: m[1] });
    else if (l.startsWith('- ')) { if (ult?.t === 'ul') ult.itens.push(l.slice(2)); else r.push({ t: 'ul', itens: [l.slice(2)] }); }
    else if ((m = /^\d+\. (.+)/.exec(l))) { if (ult?.t === 'ol') ult.itens.push(m[1]); else r.push({ t: 'ol', itens: [m[1]] }); }
    else if (l.startsWith('|')) { const c = l.slice(1, -1).split('|').map((s) => s.trim()); if (ult?.t === 'tabela') ult.linhas.push(c); else r.push({ t: 'tabela', linhas: [c] }); }
    else r.push({ t: 'p', x: l });
  }
  return r.filter((b) => !('x' in b) || b.x);
}
/** Texto sem marcação, para busca, assistente e PDF. */
export const limpo = (s: string) => s.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2').replace(/\*+/g, '');
export const textoDe = (b: Bloco): string => 'x' in b ? (b.t === 'fig' ? '' : limpo(b.x)) : b.t === 'tabela' ? b.linhas.map((l) => l.map(limpo).join(': ')).join('. ') : b.itens.map(limpo).join(' ');

/** Cada arquivo de área traz vários guias, separados por linhas "=== id | Título | Grupo". */
export function lerGuias(area: string, md: string): Artigo[] {
  return md.split(/^=== /m).slice(1).map((trecho) => {
    const [cab, ...linhas] = trecho.split('\n');
    const [id, titulo, grupo] = cab.split('|').map((s) => s.trim());
    const campo = (n: string) => { const i = linhas.findIndex((l) => l.startsWith(n + ': ')); return i < 0 ? '' : linhas.splice(i, 1)[0].slice(n.length + 2).trim(); };
    const resumo = campo('resumo'), fontes = campo('fontes').split(',').map((s) => s.trim()).filter(Boolean);
    const b = blocos(linhas.join('\n'));
    return { id, area, titulo, grupo, resumo, fontes, blocos: b, minutos: Math.max(1, Math.round(b.map(textoDe).join(' ').split(/\s+/).length / 190)) };
  });
}
/** Os passos de um guia: a lista numerada mais longa, se houver ao menos quatro itens. */
export const passosDe = (a: Artigo): string[] => a.blocos.reduce<string[]>((m, b) => (b.t === 'ol' && b.itens.length > m.length ? b.itens : m), []).filter((_, __, l) => l.length >= 4);
