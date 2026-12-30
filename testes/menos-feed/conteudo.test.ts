import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ITENS, VERBETES, buscar, daArea, item, verbete } from '../../menos-feed/src/conteudo';
import { DESFILES, FILMES } from '../../menos-feed/src/conteudo/cinema';
import { OBRAS } from '../../menos-feed/src/conteudo/obras';
import { MESES, TESES } from '../../menos-feed/src/conteudo/programa';

const textos = (x: unknown): string[] => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(textos) : x && typeof x === 'object' ? Object.values(x).flatMap(textos) : [];
describe('catálogo', () => {
  it('não repete identificadores e toda ligação aponta para algo existente', () => {
    expect(new Set(ITENS.map((i) => i.id)).size).toBe(ITENS.length);
    const quebradas = ITENS.flatMap((i) => i.ligacoes.filter((l) => !item(l) || l === i.id).map((l) => `${i.id} > ${l}`));
    expect(quebradas).toEqual([]);
  });
  it('cobre o que foi pedido em cada área', () => {
    expect(daArea('psicologia')).toHaveLength(17);
    expect(daArea('filosofia')).toHaveLength(18);
    expect(daArea('arte').length).toBeGreaterThanOrEqual(22);
    expect(daArea('artistas').length).toBeGreaterThanOrEqual(15);
    expect(new Set(daArea('curiosidades').map((v) => v.trilha)).size).toBe(14);
  });
  it('todo verbete tem fonte em https, pergunta e curiosidade', () => {
    for (const v of VERBETES) {
      expect(v.fontes.length, v.id).toBeGreaterThan(0);
      expect(v.perguntas.length, v.id).toBeGreaterThan(0);
      expect(v.partes.some((p) => p.n === 'curiosidade'), v.id).toBe(true);
      for (const [, u] of v.fontes) expect(u).toMatch(/^https?:\/\//);
      if (v.area === 'psicologia') expect(v.evidencia?.nota, v.id).toBeTruthy();
    }
  });
  it('não usa travessões nem linhas horizontais nos textos', () => {
    expect(textos([VERBETES, FILMES, DESFILES, MESES, TESES]).filter((t) => /[—–]|---/.test(t))).toEqual([]);
  });
  it('o programa tem doze meses completos', () => {
    expect(MESES.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const m of MESES) {
      expect(verbete(m.artista)?.area).toBe('artistas'); expect(verbete(m.movimento)?.area).toBe('arte');
      if (m.n < 12) expect(verbete(m.filosofo), m.nome).toBeTruthy();
      expect(item(`cinema:${m.filme}`), m.filme).toBeTruthy(); expect(item(`desfile:${m.desfile}`), m.desfile).toBeTruthy();
      expect(m.leituras.length).toBeGreaterThanOrEqual(3);
    }
    for (const t of TESES) expect(verbete(t.verbete), t.id).toBeTruthy();
  });
  it('toda imagem tem arquivo, crédito, licença e assunto', () => {
    for (const o of OBRAS) {
      expect(existsSync(`menos-feed/public/obras/${o.id}.webp`), o.id).toBe(true);
      expect(o.url).toMatch(/^https:/); expect(o.licenca).toMatch(/public domain|cc0|domínio público/i);
      expect(o.itens.length).toBeGreaterThan(0); for (const i of o.itens) expect(item(i), i).toBeTruthy();
    }
  });
  it('a pesquisa ignora acentos e põe títulos na frente', () => {
    expect(buscar('socrates')[0].id).toBe('socrates');
    expect(buscar('art deco')[0].id).toBe('art-deco');
    expect(buscar('x')).toEqual([]);
  });
});
