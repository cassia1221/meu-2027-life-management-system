import type { Mapa } from './tipos';
type Peca = Mapa['peca'];
export type Sugestao = { pecas: Peca[]; porque: string[]; nota: number };

export function hsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
/** Neutros de guarda-roupa: cinzas, preto, branco, marinho muito escuro, beges e marrons. */
export function neutra(hex: string): boolean {
  const [h, s, l] = hsl(hex);
  return s < 0.16 || l < 0.13 || l > 0.9 || (h >= 15 && h <= 55 && (s < 0.45 || l < 0.25)) || (h >= 200 && h <= 250 && l < 0.22);
}
const dist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

function avaliar(ps: Peca[], ocasiao: string): Sugestao {
  const porque: string[] = [], roupa = ps.filter((p) => !['Bolsa', 'Acessório', 'Sapato'].includes(p.categoria)), cores = [...new Set(roupa.filter((p) => !neutra(p.cor)).map((p) => p.cor))];
  let nota = 0;
  if (!cores.length) { nota += 3; porque.push('Base inteira em neutros: o interesse vem do tecido e do caimento, e qualquer joia dourada aparece.'); }
  else if (cores.length === 1) { nota += 4; porque.push('Uma só cor sobre neutros: o olhar tem um ponto de chegada, e o conjunto fica deliberado.'); }
  else {
    const hs = cores.map((c) => hsl(c)[0]), d = Math.max(...hs.flatMap((a) => hs.map((b) => dist(a, b))));
    if (d <= 40) { nota += 3; porque.push('Cores vizinhas no círculo cromático: a passagem entre as peças é suave e alonga a linha do corpo.'); }
    else if (d >= 140 && cores.length === 2) { nota += ['Gabinete', 'Audiência ou reunião'].includes(ocasiao) ? -6 : 1; porque.push('Cores opostas: contraste forte. Funciona melhor quando uma delas ocupa bem menos área.'); }
    else { nota -= 3; porque.push('Há cores que competem entre si. Troque uma delas por um neutro.'); }
  }
  const ls = roupa.map((p) => hsl(p.cor)[2]);
  if (roupa.length > 1 && Math.max(...ls) - Math.min(...ls) < 0.15) { nota += 1; porque.push('Tons de profundidade parecida formam uma coluna contínua, sem corte na cintura.'); }
  const cima = roupa.find((p) => ['Blusa', 'Camisa'].includes(p.categoria));
  if (cima && roupa.some((p) => ['Calça', 'Saia'].includes(p.categoria))) porque.push('Parte de cima por dentro do cós marca a cintura e divide a silhueta em um terço e dois terços.');
  if (ps.some((p) => p.categoria === 'Blazer')) porque.push('O blazer dá linha de ombro e, aberto, cria duas verticais que alongam o tronco.');
  const sap = ps.find((p) => p.categoria === 'Sapato'), baixo = roupa.find((p) => ['Calça', 'Saia', 'Vestido'].includes(p.categoria));
  if (sap && baixo && Math.abs(hsl(sap.cor)[2] - hsl(baixo.cor)[2]) < 0.2) { nota += 1; porque.push('O sapato acompanha a profundidade da parte de baixo e prolonga a perna.'); }
  nota += ps.filter((p) => p.ocasioes.includes(ocasiao)).length * 0.5;
  return { pecas: ps, porque, nota };
}
export const analisar = avaliar;
/** Combina apenas peças cadastradas e marcadas para a ocasião. */
export function sugerir(pecas: Peca[], ocasiao: string, max = 4): Sugestao[] {
  const da = (...c: string[]) => pecas.filter((p) => c.includes(p.categoria) && p.ocasioes.includes(ocasiao)).slice(0, 14);
  const bases: Peca[][] = [...da('Blusa', 'Camisa').flatMap((a) => da('Calça', 'Saia').map((b) => [a, b])), ...da('Vestido').map((v) => [v])];
  const formal = ['Gabinete', 'Audiência ou reunião'].includes(ocasiao);
  const melhor = (base: Peca[], extras: Peca[], obrig: boolean) => {
    const op = extras.map((x) => avaliar([...base, x], ocasiao)).sort((a, b) => b.nota - a.nota)[0];
    return op && (obrig || op.nota > avaliar(base, ocasiao).nota + 0.5) ? op.pecas : base;
  };
  const todas = bases.map((b) => avaliar(melhor(melhor(melhor(b, da('Blazer'), formal), da('Sapato'), true), da('Bolsa'), true), ocasiao)).sort((a, b) => b.nota - a.nota);
  // Evita quatro sugestões com a mesma peça principal.
  const usos = new Map<string, number>(), r: Sugestao[] = [];
  for (const s of todas) {
    const k = s.pecas[0].id;
    if ((usos.get(k) ?? 0) >= 2 || s.nota < 0) continue;
    usos.set(k, (usos.get(k) ?? 0) + 1); r.push(s);
    if (r.length === max) break;
  }
  return r;
}
