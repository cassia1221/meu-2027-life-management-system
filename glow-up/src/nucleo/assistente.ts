import { GUIAS } from '../conteudo';
import { ordenar, alertas } from './pele';
import { sugerir } from './looks';
import { limpo, textoDe, type Artigo, type Bloco } from './texto';
import { ORIGENS, todos, um, type Estado } from './tipos';

/* Respostas locais: busca nos guias, no dossiê e nos cadastros. Nada é enviado para fora e nada é inventado. */
export type Resposta = { texto: string[]; blocos?: Bloco[]; itens?: string[]; passos?: boolean; ligacoes: [nome: string, rota: string][]; dossie?: string[]; profissional?: string };

const PARADAS = new Set('a o e as os um uma de da do das dos em no na nos nas para pra por com sem que qual quais como quando onde quem se me meu minha meus minhas eu ao aos ou mais muito ser estar ter fazer posso devo quero usar uso usa utilizar hoje determinado sobre isso esse essa este esta e sao foi melhor tem nao ja so combina combinam'.split(' '));
const SINONIMOS: Record<string, string> = { make: 'maquiagem', maquiar: 'maquiagem', filtro: 'protetor', fps: 'protetor', solar: 'protetor', babyliss: 'modelador', cacho: 'onda', arrepiado: 'frizz', roupa: 'look', vestir: 'look', roupas: 'look', trabalho: 'gabinete', forum: 'gabinete', escritorio: 'gabinete', treinar: 'treino', academia: 'musculacao', correr: 'corrida', chefe: 'chefia', juiza: 'chefia', juiz: 'chefia', gravida: 'gestacao', gravidez: 'gestacao', amamentando: 'amamentacao', amamentar: 'amamentacao', tintura: 'coloracao', pintar: 'coloracao', tinta: 'coloracao', talher: 'mesa', talheres: 'mesa', restaurante: 'mesa', batom: 'labio', boca: 'labio', olheiras: 'olheira', falo: 'falar', acido: 'acido', nao: '' };
export const norma = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Radical aproximado: singular e sete primeiras letras, para que interrompida encontre interrompem. */
const raiz = (w: string) => { const s = SINONIMOS[w] ?? w; return (s.length > 4 ? s.replace(/(oes|aos|aes)$/, 'ao').replace(/(ais)$/, 'al').replace(/([^s])s$/, '$1') : s).slice(0, 7); };
export const termos = (s: string) => norma(s).match(/[a-z0-9]+/g)?.filter((w) => !PARADAS.has(w) && w.length > 1).map(raiz).filter(Boolean) ?? [];

type Trecho = { g: Artigo; h: string; blocos: Bloco[]; t: Map<string, number>; n: number };
let indice: Trecho[] | null = null;
const freq = (l: string[]) => l.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map<string, number>());
function montar(): Trecho[] {
  if (indice) return indice;
  indice = GUIAS.flatMap((g) => {
    const partes: { h: string; blocos: Bloco[] }[] = [{ h: '', blocos: [] }];
    for (const b of g.blocos) if (b.t === 'h') partes.push({ h: b.x, blocos: [] }); else partes.at(-1)!.blocos.push(b);
    return partes.filter((p) => p.blocos.some((b) => b.t !== 'fig')).map((p) => { const l = [...termos(p.blocos.map(textoDe).join(' ')), ...termos(p.h), ...termos(p.h)]; return { g, ...p, t: freq(l), n: l.length }; });
  });
  return indice;
}
/** BM25 por trecho, com peso extra para o título do guia. */
export function buscar(q: string, max = 8): { g: Artigo; h: string; blocos: Bloco[]; nota: number; cobre: number }[] {
  const qs = [...new Set(termos(q))], ts = montar();
  if (!qs.length) return [];
  const media = ts.reduce((s, t) => s + t.n, 0) / ts.length;
  const idf = new Map(qs.map((w) => { const d = ts.filter((t) => t.t.has(w)).length; return [w, Math.log(1 + (ts.length - d + 0.5) / (d + 0.5))]; }));
  const titulos = new Map(GUIAS.map((g) => [g.id, { titulo: new Set(termos(g.titulo)), resumo: new Set(termos(`${g.resumo} ${g.grupo}`)) }]));
  return ts.map((t) => {
    let nota = 0, cobre = 0;
    const tt = titulos.get(t.g.id)!;
    for (const w of qs) {
      const f = t.t.get(w) ?? 0, p = idf.get(w)!;
      if (f || tt.titulo.has(w) || tt.resumo.has(w)) cobre++;
      nota += p * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (t.n / media)))) + (tt.titulo.has(w) ? p * 1.8 : 0) + (tt.resumo.has(w) ? p * 0.7 : 0);
    }
    return { g: t.g, h: t.h, blocos: t.blocos, nota: nota * (cobre / qs.length), cobre: cobre / qs.length };
  }).filter((r) => r.nota > 0).sort((a, b) => b.nota - a.nota).slice(0, max);
}
export function buscarGuias(q: string): Artigo[] {
  const r = new Map<string, Artigo>();
  for (const t of buscar(q, 60)) if (!r.has(t.g.id)) r.set(t.g.id, t.g);
  return [...r.values()].slice(0, 20);
}
const AREA_DOSSIE: Record<string, string[]> = { visagismo: ['visagismo'], cores: ['cores'], cabelo: ['cabelo'], beleza: ['beleza', 'pele'], pele: ['pele'], estilo: ['estilo'], corpo: ['corpo'], presenca: ['presenca'], intelecto: ['intelecto'], rotina: ['rotina'], diario: [] };
export function doDossie(e: Estado, area: string, qs: string[] = [], max = 2): string[] {
  const itens = todos(e, 'secao').filter((s) => (AREA_DOSSIE[area] ?? [area]).includes(s.area)).flatMap((s) => s.itens).filter((i) => i.t !== 'declarado');
  return itens.map((i) => ({ i, n: qs.filter((w) => termos(i.x).includes(w)).length + (i.t === 'orientacao' ? 0.5 : 0) })).sort((a, b) => b.n - a.n).slice(0, max).map(({ i }) => `${ORIGENS[i.t]}: ${i.x}`);
}
const MEDICO: [RegExp, string][] = [
  [/gestac|gravid|amament|engravid/, 'Gestação, tentativa de engravidar e amamentação mudam o que pode ser usado na pele. Confirme cada ativo com o obstetra ou o dermatologista.'],
  [/queda|calvic|falha|afin(a|o)|ralo|couro cabeludo/, 'Queda ou afinamento dos fios precisa de exame com dermatologista. O conteúdo abaixo não substitui a consulta.'],
  [/alerg|inchac|inchad|ferida|sangr|pinta|ardor|queima|coceira|bolha|tretino|melasma|rosacea|acne/, 'Este sintoma ou tratamento pede avaliação de dermatologista.'],
  [/dor |dores|lesao|tontura|emagrec|dieta|remedio|ansiedade|insonia|depress/, 'Este ponto merece um profissional de saúde. O aplicativo traz orientação geral, não avaliação.'],
  [/formula|oxidante|descolor|numeracao/, 'Fórmula de coloração só pode ser definida por colorista, depois de ver a base, o histórico químico e um teste de mecha.'],
];
const OCAS: [RegExp, string][] = [[/audienc|reuniao/, 'Audiência ou reunião'], [/gabinete|trabalho|forum|escritorio/, 'Gabinete'], [/jantar|restaurante/, 'Jantar'], [/evento|festa|casamento|formatura/, 'Evento'], [/viag|mala/, 'Viagem'], [/fim de semana|passeio|almoco/, 'Fim de semana'], [/casual/, 'Casual sofisticado']];

export function responder(pergunta: string, e: Estado): Resposta {
  const q = norma(pergunta), profissional = MEDICO.find(([r]) => r.test(q + ' '))?.[1], tem = (r: RegExp) => r.test(q);
  const produtos = todos(e, 'produto').filter((p) => p.linha === 'pele');
  const maquiagem = tem(/maquia|make|batom|sombra|base\b/);
  if (tem(/ordem|sequencia|rotina de pele|meus produtos|skincare/) && tem(/produto|skincare|pele|creme|serum/)) {
    if (!produtos.length) return { texto: ['Você ainda não cadastrou produtos de pele, então mostro a ordem geral. Cadastrando, a lista passa a ter os nomes dos seus.'], itens: ['Manhã: limpeza suave, antioxidante opcional, hidratante, protetor solar.', 'Noite: removedor, limpeza, um único tratamento, hidratante, região dos olhos.'], ligacoes: [['Cadastrar produtos', '/a/pele/produtos'], ['Rotina da manhã', '/guia/manha'], ['Rotina da noite', '/guia/noite']], profissional };
    const cuidado = um(e, 'perfil', 'eu')?.cuidado ?? '', l = (t: 'Manhã' | 'Noite') => `${t}: ${ordenar(produtos, t).map((p) => p.nome).join(', depois ') || 'nenhum produto marcado para este turno'}.`;
    return { texto: ['Esta é a ordem dos produtos que você cadastrou.'], itens: [l('Manhã'), l('Noite'), ...alertas(produtos, cuidado)], ligacoes: [['Ver a rotina na ordem', '/a/pele/ordem']], profissional };
  }
  if (!maquiagem && tem(/look|vestir|roupa|usar para|o que uso|montar um look/) && !tem(/rotina|cuidar|lavar/)) {
    const oc = OCAS.find(([r]) => r.test(q))?.[1] ?? 'Gabinete', s = sugerir(todos(e, 'peca'), oc, 1)[0];
    return s
      ? { texto: [`Para ${oc.toLowerCase()}, com peças do seu guarda-roupa: ${s.pecas.map((p) => p.nome).join(', ')}.`], itens: s.porque, ligacoes: [['Ver outras opções', `/a/estilo/vestir/${encodeURIComponent(oc)}`], ['O que vestir em cada ambiente', '/guia/vestir-ocasiao']], dossie: doDossie(e, 'estilo', termos(pergunta)), profissional }
      : { texto: [`Ainda não há peças suficientes marcadas para ${oc.toLowerCase()} no seu guarda-roupa. São necessários ao menos um vestido, ou uma parte de cima e uma de baixo.`, 'Enquanto isso, a fórmula geral está no guia.'], ligacoes: [['Cadastrar peças', '/a/estilo/guarda-roupa'], ['O que vestir em cada ambiente', '/guia/vestir-ocasiao']], dossie: doDossie(e, 'estilo', termos(pergunta)), profissional };
  }
  if (maquiagem && tem(/vestido|blusa|roupa|look/)) {
    const cor = ([[/preto|chumbo|marinho/, 'Roupa escura e neutra aceita boca presente. Use canela, vinho ou vermelho profundo, com olho simples.'], [/vermelh|vinho|bordo/, 'Roupa vermelha ou vinho já é o centro. Use boca nude rosada ou no mesmo tom exato da roupa, nunca um vermelho próximo e diferente.'], [/verde|oliva/, 'Com verde, marrom acobreado nos olhos e boca terracota ou canela criam contraste quente.'], [/bege|creme|branco|off/, 'Com claros, o rosto precisa de cor: blush mais evidente e boca rosa queimado.'], [/estampa|florid/, 'Com estampa, repita no lábio a cor menos presente dela e deixe o olho neutro.']] as [RegExp, string][]).find(([r]) => r.test(q))?.[1];
    return { texto: [cor ?? 'Diga a cor da roupa para eu ser mais específica. A regra geral: roupa chamativa pede rosto simples, e roupa lisa e escura aceita um ponto de destaque, olho ou boca.'], ligacoes: [['Lábios e ocasiões', '/guia/labios'], [tem(/jantar|noite|evento|festa/) ? 'Dinner Glow' : 'Office Glow', tem(/jantar|noite|evento|festa/) ? '/guia/dinner-glow' : '/guia/office-glow']], dossie: doDossie(e, 'beleza', termos(pergunta)), profissional };
  }
  if (tem(/15 min|quinze min/) || (tem(/rotina/) && tem(/beleza|manha/))) return { texto: ['Uma sequência de quinze minutos, que aproveita o tempo de secagem do protetor:'], blocos: GUIAS.find((g) => g.id === 'quinze-minutos')!.blocos, ligacoes: [['Abrir com cronômetro', '/passo/quinze-minutos'], ['Office Glow', '/guia/office-glow']], profissional };
  if (tem(/cabelo/) && tem(/finaliz|arrum|hoje|pentea/)) return { texto: ['Depende de quanto tempo você tem e de o cabelo estar limpo.'], itens: ['Cinco minutos: refaça com modelador só as duas mechas da frente e prenda o resto baixo.', 'Vinte e cinco minutos: escova com movimento, que também controla o frizz.', 'Trinta minutos, com cabelo lavado ontem: ondas largas com modelador.', 'À noite, para amanhã: faixa de cetim, sem calor.'], ligacoes: [['Ondas largas', '/guia/ondas-modelador'], ['Escova com movimento', '/guia/escova-movimento'], ['Ondas sem calor', '/guia/ondas-sem-calor']], dossie: doDossie(e, 'cabelo', termos(pergunta)), profissional };

  const r = buscar(pergunta, 6), m = r[0];
  if (!m || m.cobre < 0.34 || m.nota < 2.2) return { texto: ['Não encontrei isso no conteúdo do aplicativo, e prefiro dizer a inventar. Tente com outras palavras, por exemplo o nome da técnica, do ativo ou da situação.'], ligacoes: r.slice(0, 2).map((x) => [x.g.titulo, `/guia/${x.g.id}`]), profissional };
  const outros = [...new Map(r.slice(1).filter((x) => x.g.id !== m.g.id).map((x) => [x.g.id, x.g])).values()].slice(0, 2);
  // Um ativo é curto: vale mostrar como usar, frequência e restrições, e não só o trecho que pontuou.
  const ativo = m.g.grupo === 'Módulo 2. Ingredientes';
  const blocos = ativo ? m.g.blocos.filter((_, i, l) => { const h = l[i].t === 'h' ? l[i] : l[i - 1]; return h && 'x' in h && ['Como usar', 'Frequência', 'Combinações a evitar', 'Quem deve evitar ou consultar'].includes(h.x); }) : m.blocos.filter((b) => b.t !== 'fig').slice(0, 4);
  return { texto: [m.h && !ativo ? `${m.g.titulo}: ${limpo(m.h).toLowerCase()}.` : `${m.g.titulo}. ${m.g.resumo}`], blocos, ligacoes: [[`Abrir: ${m.g.titulo}`, `/guia/${m.g.id}`], ...outros.map((g): [string, string] => [g.titulo, `/guia/${g.id}`])], dossie: doDossie(e, m.g.area, termos(pergunta)), profissional };
}
