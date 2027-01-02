import { existsSync, readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { AREAS, FONTES, GUIAS, guia } from '../../glow-up/src/conteudo';
import { ATIVOS_GUIAS } from '../../glow-up/src/conteudo/ativos';
import { ler, PALETAS, PARES } from '../../glow-up/src/conteudo/cores';
import { buscarGuias, responder } from '../../glow-up/src/nucleo/assistente';
import { lerArquivo, montar } from '../../glow-up/src/nucleo/backup';
import { neutra, sugerir } from '../../glow-up/src/nucleo/looks';
import { dossieEmPdf, latino } from '../../glow-up/src/nucleo/pdf';
import { alertas, ATIVOS, ordenar, vence } from '../../glow-up/src/nucleo/pele';
import { formato } from '../../glow-up/src/nucleo/rosto';
import { passosDe } from '../../glow-up/src/nucleo/texto';
import { ITENS_PADRAO, type Estado, type Mapa } from '../../glow-up/src/nucleo/tipos';
import { FIGURAS } from '../../glow-up/src/ui/Ilustra';

const E = (...r: [string, object][]): Estado => Object.fromEntries(r.map(([k, v]) => [k, { k, v: { id: k.slice(k.indexOf(':') + 1), ...v } }]));
const P = (p: Partial<Mapa['produto']>): Mapa['produto'] => ({ id: 'p', linha: 'pele', nome: 'x', marca: '', funcao: 'Hidratante', ativos: [], composicao: '', periodo: 'Noite', frequencia: '', preco: 0, aberto: '', meses: 0, avaliacao: '', obs: '', ...p });
const R = (id: string, categoria: string, cor: string, ocasioes = ['Gabinete']): Mapa['peca'] => ({ id, nome: id, categoria, cor, tecido: '', marca: '', tamanho: '', preco: 0, ocasioes, foto: '', obs: '' });

describe('conteúdo', () => {
  it('guias têm identificador único, área, resumo e corpo', () => {
    expect(new Set(GUIAS.map((g) => g.id)).size).toBe(GUIAS.length);
    for (const g of GUIAS) { expect(AREAS.some((a) => a.id === g.area), g.id).toBe(true); expect(g.resumo, g.id).not.toBe(''); expect(g.grupo, g.id).toBeTruthy(); expect(g.blocos.length, g.id).toBeGreaterThan(0); }
  });
  it('toda área tem guias ou ferramentas, e toda capa existe', () => {
    for (const a of AREAS) { if (a.id !== 'dossie') expect(GUIAS.some((g) => g.area === a.id), a.id).toBe(true); expect(existsSync(`glow-up/public/obras/${a.id}.webp`), a.id).toBe(true); }
  });
  it('ligações, figuras e fontes existem', () => {
    const json = JSON.stringify(GUIAS.map((g) => g.blocos));
    for (const [, d] of json.matchAll(/\[\[([^|\]]+)\|/g)) {
      if (d.startsWith('/a/')) { const [, , a, f] = d.split('/'); expect(AREAS.find((x) => x.id === a)?.ferramentas.some((x) => x[0] === f), d).toBe(true); } else expect(guia(d), d).toBeTruthy();
    }
    for (const g of GUIAS) { for (const b of g.blocos) if (b.t === 'fig') expect(FIGURAS, b.x).toContain(b.x); for (const f of g.fontes) expect(FONTES[f], f).toBeTruthy(); }
    const usadas = new Set(GUIAS.flatMap((g) => g.blocos.flatMap((b) => (b.t === 'fig' ? [b.x] : [])))); expect(FIGURAS.filter((f) => !usadas.has(f))).toEqual([]);
  });
  it('tabelas são regulares e não sobra marcação nem travessão', () => {
    for (const g of GUIAS) for (const b of g.blocos) { if (b.t === 'tabela') for (const l of b.linhas) expect(l.length, `${g.id}: ${l[0]}`).toBe(b.linhas[0].length); expect(JSON.stringify(b), g.id).not.toMatch(/—|–|=== |resumo:|fontes:/); }
  });
  it('dezesseis ativos com dez fichas cada, alinhados ao inventário', () => {
    expect(ATIVOS_GUIAS.map((a) => a.titulo)).toEqual(ATIVOS);
    for (const a of ATIVOS_GUIAS) expect(a.blocos.filter((b) => b.t === 'h'), a.id).toHaveLength(10);
    for (const id of ['retinol', 'retinal']) expect(JSON.stringify(guia(id)!.blocos)).toMatch(/Evite na gestação/);
  });
  it('as quatro maquiagens e as técnicas de cabelo têm passo a passo', () => { for (const id of ['office-glow', 'everyday-glow', 'dinner-glow', 'magnetic-glow', 'ondas-modelador', 'escova-movimento', 'ondas-sem-calor', 'quinze-minutos']) expect(passosDe(guia(id)!).length, id).toBeGreaterThan(5); });
  it('a soma dos tempos das maquiagens é a que o título promete', () => { for (const g of GUIAS.filter((x) => x.grupo === 'Maquiagens completas')) { const soma = passosDe(g).reduce((s, p) => s + Number(/\((\d+) min\)/.exec(p)?.[1] ?? 0), 0), dito = Number(/(\d+) minutos/.exec(g.titulo)![1]); expect(Math.abs(soma - dito), `${g.id}: ${soma}`).toBeLessThanOrEqual(2); } });
});
describe('pele', () => {
  it('ordena por função e não põe protetor à noite', () => {
    const l = [P({ id: '1', funcao: 'Protetor solar', periodo: 'Manhã e noite' }), P({ id: '2', funcao: 'Hidratante', periodo: 'Manhã e noite' }), P({ id: '3', funcao: 'Limpeza', periodo: 'Manhã e noite' })];
    expect(ordenar(l, 'Manhã').map((p) => p.id)).toEqual(['3', '2', '1']); expect(ordenar(l, 'Noite').map((p) => p.id)).toEqual(['3', '2']);
  });
  it('avisa sobre retinoide na gestação, pergunta quando não sabe e separa do ácido', () => {
    const ret = P({ id: 'r', nome: 'R', ativos: ['Retinol'] }), ac = P({ id: 'a', nome: 'A', ativos: ['Ácido glicólico'] }), fps = P({ id: 'f', funcao: 'Protetor solar', periodo: 'Manhã' });
    expect(alertas([ret, fps], 'sim').join()).toMatch(/Suspenda R/); expect(alertas([ret, fps], '').join()).toMatch(/Responda nos Ajustes/); expect(alertas([ret, fps], 'nao')).toEqual([]);
    expect(alertas([ret, ac, fps], 'nao').join()).toMatch(/noites diferentes/); expect(alertas([ac], 'nao').join()).toMatch(/Falta um protetor/);
  });
  it('calcula a validade após aberto, inclusive em fim de mês', () => { expect(vence(P({ aberto: '2026-08-31', meses: 6 }))).toBe('2027-02-28'); expect(vence(P({ aberto: '2027-01-10', meses: 12 }))).toBe('2028-01-10'); expect(vence(P({}))).toBeNull(); });
});
describe('looks', () => {
  it('reconhece neutros', () => { for (const c of ['#000000', '#ffffff', '#4b2e20', '#1d2a44', '#dcc8a8']) expect(neutra(c), c).toBe(true); for (const c of ['#c5402b', '#0d7a4e', '#ec5f45']) expect(neutra(c), c).toBe(false); });
  it('usa só peças da ocasião, explica e evita cores que brigam', () => {
    const ps = [R('camisa', 'Camisa', '#f3e6c8'), R('blusa', 'Blusa', '#ec5f45'), R('calca', 'Calça', '#3a241b'), R('saia', 'Saia', '#0d7a4e'), R('sapato', 'Sapato', '#3a241b'), R('festa', 'Vestido', '#6a1f2b', ['Evento'])], s = sugerir(ps, 'Gabinete');
    expect(s.length).toBeGreaterThan(1); expect(s.every((x) => x.porque.length && !x.pecas.some((p) => p.id === 'festa'))).toBe(true); expect(s.some((x) => x.pecas.some((p) => p.id === 'blusa') && x.pecas.some((p) => p.id === 'saia'))).toBe(false);
    expect(sugerir(ps, 'Viagem')).toEqual([]);
  });
});
describe('cores e rosto', () => {
  const todas = (t: string, p: string, i: string) => Object.fromEntries(PARES.map((x) => [x.id, { temperatura: t, profundidade: p, intensidade: i }[x.eixo]]));
  it('lê os eixos sem forçar resultado', () => {
    expect(ler({}).familias).toEqual([]); expect(ler(todas('a', 'a', 'igual')).familias).toEqual(['Outono Profundo']); expect(ler(todas('b', 'a', 'a')).familias).toEqual(['Inverno Profundo']);
    expect(ler(todas('igual', 'a', 'igual')).familias).toEqual(['Outono Profundo', 'Inverno Profundo']); expect(ler(todas('igual', 'igual', 'igual')).familias).toEqual([]);
  });
  it('cores das paletas são válidas', () => { for (const p of PALETAS) for (const [, cs] of p.grupos) for (const [n, h] of cs) expect(h, n).toMatch(/^#[0-9a-f]{6}$/); });
  it('formato do rosto depende das quatro medidas', () => {
    expect(formato({ testa: 12, macas: 0, mandibula: 10, comprimento: 18 })).toBeNull(); expect(formato({ testa: 12, macas: 13, mandibula: 11, comprimento: 18 })?.nome).toBe('Oval'); expect(formato({ testa: 12, macas: 14, mandibula: 11, comprimento: 16 })?.nome).toBe('Arredondado'); expect(formato({ testa: 12, macas: 13, mandibula: 11.5, comprimento: 21 })?.nome).toBe('Alongado');
  });
});
describe('assistente', () => {
  const abre = (q: string, e: Estado = {}) => responder(q, e).ligacoes.map((l) => l[1]).join(' ');
  it('responde aos exemplos do projeto', () => {
    expect(abre('Como posso finalizar meu cabelo hoje?')).toContain('ondas-modelador'); expect(abre('Qual maquiagem combina com meu vestido vinho para jantar?')).toContain('dinner-glow'); expect(abre('Como montar um look sofisticado para o gabinete?')).toContain('guarda-roupa');
    expect(abre('Qual a ordem dos meus produtos de skincare?')).toContain('/a/pele/produtos'); expect(abre('Como utilizar retinol?')).toContain('/guia/retinol'); expect(abre('Como utilizar vitamina C?')).toContain('/guia/vitamina-c'); expect(abre('Como me comportar em uma reunião se me interrompem?')).toContain('/guia/conversas'); expect(abre('Como montar uma rotina de beleza de 15 minutos?')).toContain('quinze-minutos');
    expect(abre('como esconder olheiras')).toMatch(/corretivo|olheiras/); expect(abre('receber crítica da juíza')).toContain('/guia/critica');
  });
  it('indica profissional quando precisa e admite o que não sabe', () => {
    expect(responder('posso usar retinol grávida?', {}).profissional).toMatch(/obstetra/); expect(responder('meu cabelo está com queda', {}).profissional).toMatch(/dermatologista/); expect(responder('qual fórmula de tinta e oxidante usar?', {}).profissional).toMatch(/colorista/);
    expect(responder('qual a capital da Mongólia?', {}).texto[0]).toMatch(/Não encontrei/); expect(responder('???', {}).texto[0]).toMatch(/Não encontrei/);
  });
  it('usa os cadastros', () => {
    const e = E(['produto:1', P({ id: '1', nome: 'Creme X', funcao: 'Hidratante', periodo: 'Manhã e noite' })], ['produto:2', P({ id: '2', nome: 'Sabonete Y', funcao: 'Limpeza', periodo: 'Manhã e noite' })]);
    expect(responder('qual a ordem dos meus produtos?', e).itens?.[0]).toBe('Manhã: Sabonete Y, depois Creme X.');
  });
  it('a busca encontra com e sem acento', () => { expect(buscarGuias('acido azelaico')[0].id).toBe('azelaico'); expect(buscarGuias('Ácido Azelaico')[0].id).toBe('azelaico'); });
});
describe('arquivos', () => {
  const e = E(['perfil:eu', { nome: 'Ana', cuidado: '' }], ['foto:f', { url: 'data:image/jpeg;base64,AAAA', tema: 'Rosto', dia: '2027-01-02', nota: '' }], ['secao:s', { area: 'cabelo', titulo: 'Cabelo', ordem: 1, itens: [{ t: 'hipotese', x: 'Ação “válida” 🙂 …' }] }], ...ITENS_PADRAO.map((i): [string, object] => [`item:${i.id}`, i]));
  it('o backup volta igual, com ou sem fotos', () => {
    const r = lerArquivo(JSON.stringify(montar(e))); expect(r.ok && r.itens).toEqual(Object.values(e)); expect(r.ok && r.dossie).toBe(false);
    const s = lerArquivo(JSON.stringify(montar(e, false))); expect(s.ok && s.itens.some((i) => i.k.startsWith('foto:'))).toBe(false);
  });
  it('recusa arquivo de outro aplicativo ou adulterado', () => {
    for (const x of ['{', '{}', '{"app":"menos-feed-mais-vida","versao":1,"itens":[]}', '{"app":"glow-up","versao":2,"itens":[]}']) expect(lerArquivo(x).ok).toBe(false);
    const ruim = (k: string, v: object) => lerArquivo(JSON.stringify({ app: 'glow-up', versao: 1, itens: [{ k, v }] })).ok;
    expect(ruim('foto:f', { id: 'f', url: 'https://fora.com/x.jpg', tema: '', dia: '2027-01-02', nota: '' })).toBe(false); expect(ruim('treino:a', { id: 'a', dia: '2027-02-30', tipo: '', min: 1, km: 1, obs: '' })).toBe(false); expect(ruim('constructor:a', { id: 'a' })).toBe(false); expect(ruim('favorito:a', { id: 'b' })).toBe(false); expect(ruim('favorito:a', { id: 'a' })).toBe(true);
  });
  it('gera um PDF válido mesmo com símbolos e texto longo', async () => {
    const grande = E(['secao:s', { area: 'cabelo', titulo: 'Seção', ordem: 1, itens: Array.from({ length: 60 }, (_, i) => ({ t: 'orientacao', x: `${i} ${'Ação com “aspas” e 🙂 '.repeat(8)}${'x'.repeat(200)}` })) }]);
    const d = await PDFDocument.load(await dossieEmPdf(grande)); expect(d.getPageCount()).toBeGreaterThan(3); expect(latino('“Ação” 🙂…')).toBe('"Ação" ...');
  });
  it.runIf(existsSync('dados/glow-up-dossie.json'))('o dossiê privado abre no aplicativo', async () => { const r = lerArquivo(readFileSync('dados/glow-up-dossie.json', 'utf8')); expect(r.ok && r.dossie).toBe(true); });
});
