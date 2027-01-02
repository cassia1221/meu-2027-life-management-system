import type { Mapa } from './tipos';
/** Tendência de formato a partir de quatro medidas. São faixas de referência de visagismo, não uma classificação anatômica. */
export function formato(m: Pick<Mapa['rosto'], 'testa' | 'macas' | 'mandibula' | 'comprimento'>): { nome: string; porque: string; ideia: string } | null {
  const { testa: t, macas: z, mandibula: j, comprimento: c } = m;
  if (![t, z, j, c].every((x) => x > 0)) return null;
  const larg = Math.max(t, z, j), r = c / larg, pct = (a: number, b: number) => Math.abs(a - b) / larg;
  const razao = `O comprimento equivale a ${r.toFixed(2).replace('.', ',')} vez a maior largura`;
  if (r >= 1.55) return { nome: 'Alongado', porque: `${razao}, acima da faixa de 1,25 a 1,5 em que o rosto costuma parecer oval.`, ideia: 'Volume lateral na altura das maçãs e franja longa aberta reduzem a leitura vertical. Evite muito volume no topo.' };
  if (t > j && pct(t, j) > 0.14 && z <= t * 1.03) return { nome: 'Triângulo invertido', porque: 'A testa é visivelmente mais larga que a mandíbula.', ideia: 'Ondas que começam abaixo das maçãs equilibram o terço inferior. Evite volume alto nas têmporas.' };
  if (j > t && pct(j, t) > 0.1) return { nome: 'Triangular', porque: 'A mandíbula é mais larga que a testa.', ideia: 'Volume na raiz e nas têmporas equilibra a base. Evite pontas que terminem na linha da mandíbula.' };
  if (z > t && z > j && pct(z, t) > 0.12 && pct(z, j) > 0.12 && r >= 1.25) return { nome: 'Losango', porque: 'As maçãs são mais largas que a testa e a mandíbula.', ideia: 'Franja longa lateral e volume abaixo do queixo suavizam a largura central.' };
  if (r < 1.25) return pct(z, j) < 0.08 ? { nome: 'Quadrado', porque: `${razao}, e a mandíbula tem largura próxima à das maçãs.`, ideia: 'Camadas longas e ondas abertas quebram os ângulos. Comprimento abaixo dos ombros alonga.' } : { nome: 'Arredondado', porque: `${razao}, e a largura diminui na mandíbula.`, ideia: 'Altura na raiz, risca levemente lateral e mechas frontais longas criam linhas verticais.' };
  return { nome: 'Oval', porque: `${razao}, e as larguras diminuem de modo gradual.`, ideia: 'Quase todo corte funciona. Escolha pelo fio, pela rotina e pelo traço que quer destacar.' };
}
