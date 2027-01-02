export type Eixo = 'temperatura' | 'profundidade' | 'intensidade';
/** Cada par isola um eixo. `a` é quente, escuro ou limpo; `b` é frio, claro ou suave. */
export const PARES: { id: string; eixo: Eixo; a: [string, string]; b: [string, string] }[] = [
  { id: 't1', eixo: 'temperatura', a: ['Creme', '#f3e6c8'], b: ['Branco puro', '#fbfcfe'] },
  { id: 't2', eixo: 'temperatura', a: ['Ferrugem', '#a4502c'], b: ['Rosa frio', '#a84a72'] },
  { id: 't3', eixo: 'temperatura', a: ['Tomate', '#c5402b'], b: ['Cereja', '#b01c43'] },
  { id: 't4', eixo: 'temperatura', a: ['Chocolate', '#4b2e20'], b: ['Preto', '#141417'] },
  { id: 'p1', eixo: 'profundidade', a: ['Vinho', '#5b1a25'], b: ['Rosa antigo', '#d9a9a3'] },
  { id: 'p2', eixo: 'profundidade', a: ['Verde-floresta', '#26402f'], b: ['Sálvia clara', '#b9c5a8'] },
  { id: 'p3', eixo: 'profundidade', a: ['Marinho', '#1d2a44'], b: ['Azul-claro', '#b5cbe0'] },
  { id: 'p4', eixo: 'profundidade', a: ['Café', '#3a241b'], b: ['Areia', '#dcc8a8'] },
  { id: 'i1', eixo: 'intensidade', a: ['Turquesa limpo', '#0b8d8f'], b: ['Verde acinzentado', '#6f8a84'] },
  { id: 'i2', eixo: 'intensidade', a: ['Coral vivo', '#ec5f45'], b: ['Terracota suave', '#b98270'] },
  { id: 'i3', eixo: 'intensidade', a: ['Esmeralda', '#0d7a4e'], b: ['Oliva apagado', '#7c7f5c'] },
  { id: 'i4', eixo: 'intensidade', a: ['Mostarda viva', '#d99a14'], b: ['Trigo', '#c2a878'] },
];
const NOMES: Record<Eixo, [string, string]> = { temperatura: ['quente', 'fria'], profundidade: ['profunda', 'clara'], intensidade: ['limpa', 'suave'] };
export type Leitura = { eixo: Eixo; a: number; b: number; igual: number; lado: 'a' | 'b' | null; texto: string };
/** Exige três respostas no eixo e diferença de duas para falar em tendência. */
export function ler(respostas: Record<string, string>): { eixos: Leitura[]; familias: string[] } {
  const eixos = (Object.keys(NOMES) as Eixo[]).map((eixo): Leitura => {
    const r = PARES.filter((p) => p.eixo === eixo).map((p) => respostas[p.id]), n = (x: string) => r.filter((y) => y === x).length;
    const a = n('a'), b = n('b'), igual = n('igual'), lado = a + b + igual >= 3 && Math.abs(a - b) >= 2 ? (a > b ? 'a' : 'b') : null;
    return { eixo, a, b, igual, lado, texto: a + b + igual < 3 ? 'Faltam respostas' : lado ? `Tendência ${NOMES[eixo][lado === 'a' ? 0 : 1]}` : 'Neutra, sem preferência clara' };
  });
  const [t, p, i] = eixos.map((e) => e.lado), r: string[] = [];
  if (t === 'a' && p === 'a') r.push('Outono Profundo');
  if (t === 'a' && p !== 'a' && i !== 'a') r.push('Outono Quente');
  if (t === 'a' && p !== 'a' && i === 'a') r.push('Primavera Quente');
  if (t === 'a' && p === 'b') r.push('Primavera Clara');
  if (t === 'b' && p === 'a') r.push('Inverno Profundo');
  if (t === 'b' && p !== 'a') r.push(i === 'a' ? 'Inverno Frio' : 'Verão Frio');
  if (t === 'b' && p === 'b') r.push('Verão Claro');
  if (!t && p === 'a') r.push('Outono Profundo', 'Inverno Profundo');
  if (!t && p !== 'a' && i === 'b') r.push('Outono Suave', 'Verão Suave');
  return { eixos, familias: [...new Set(r)] };
}
type Cor = [nome: string, hex: string];
export const PALETAS: { id: string; nome: string; nota: string; grupos: [string, Cor[]][] }[] = [
  { id: 'outono-profundo', nome: 'Outono Profundo', nota: 'Quente e escura. Supõe que a pele aceite fundo dourado e sustente profundidade.', grupos: [
    ['Roupas', [['Espresso', '#3b2419'], ['Chocolate', '#5a3523'], ['Oliva', '#56582f'], ['Floresta', '#24402f'], ['Bordô', '#5e1b26'], ['Ferrugem', '#9a4526'], ['Petróleo', '#124b52'], ['Creme', '#f1e4c6'], ['Camelo', '#b88550'], ['Mostarda', '#bd8a1e']]],
    ['Maquiagem', [['Canela', '#a15a41'], ['Terracota', '#b0573b'], ['Vinho', '#6b2130'], ['Cobre', '#a4623a'], ['Pêssego', '#e0a07c']]], ['Cabelo', [['Chocolate', '#3f2619'], ['Chocolate canela', '#5f3520'], ['Acobreado', '#74391f']]], ['Acessórios', [['Ouro', '#c29a4b'], ['Bronze', '#8c6239'], ['Tartaruga', '#6e431f']]]] },
  { id: 'inverno-profundo', nome: 'Inverno Profundo', nota: 'Fria e escura. É a vizinha mais confundida com o Outono Profundo.', grupos: [
    ['Roupas', [['Preto', '#15151a'], ['Marinho', '#18233f'], ['Vinho frio', '#56152f'], ['Esmeralda', '#0c5a44'], ['Ameixa', '#45213f'], ['Cereja', '#a3183c'], ['Gelo', '#eef3f8'], ['Grafite', '#3b3e46'], ['Azul real', '#22409a'], ['Branco', '#fcfcfd']]],
    ['Maquiagem', [['Framboesa', '#9a2b50'], ['Vinho frio', '#601a35'], ['Rosa frio', '#c0708a'], ['Cacau frio', '#5a403d'], ['Cereja', '#a8193c']]], ['Cabelo', [['Café', '#2a1b17'], ['Castanho frio', '#3b2a25'], ['Ameixa', '#3a1f27']]], ['Acessórios', [['Prata', '#b9bdc4'], ['Ouro branco', '#d9d8d2'], ['Ônix', '#1b1b1f']]]] },
  { id: 'outono-quente', nome: 'Outono Quente', nota: 'Dourada e média. Pede calor acima de tudo, sem tanta profundidade.', grupos: [
    ['Roupas', [['Caramelo', '#a9672f'], ['Abóbora', '#c8692b'], ['Oliva', '#747436'], ['Tijolo', '#a5432c'], ['Turquesa quente', '#1f7f79'], ['Marfim', '#f4e8cc'], ['Mel', '#c98f36'], ['Musgo', '#4f5a2c'], ['Chocolate', '#623c25'], ['Salmão', '#dd8b6c']]],
    ['Maquiagem', [['Caramelo', '#b3714a'], ['Coral terroso', '#cf6a4b'], ['Tijolo', '#a0432f'], ['Dourado', '#c9a050'], ['Pêssego', '#e6a884']]], ['Cabelo', [['Castanho dourado', '#6b4526'], ['Acobreado', '#7f4022'], ['Mel', '#8d6034']]], ['Acessórios', [['Ouro', '#c9a04a'], ['Cobre', '#b06b3e'], ['Madeira', '#7c4d2b']]]] },
  { id: 'outono-suave', nome: 'Outono Suave', nota: 'Média e levemente acinzentada. Cores vivas passam à frente do rosto.', grupos: [
    ['Roupas', [['Cáqui', '#948565'], ['Sálvia', '#8c9a7b'], ['Terracota suave', '#b27a65'], ['Rosa antigo', '#bd8a83'], ['Petróleo suave', '#4b6e70'], ['Aveia', '#e6dac3'], ['Café com leite', '#a58769'], ['Vinho suave', '#7a4047'], ['Oliva suave', '#77764f'], ['Cacau', '#654a3c']]],
    ['Maquiagem', [['Rosa queimado', '#b3776c'], ['Nude rosado', '#c79384'], ['Canela suave', '#a66f58'], ['Taupe', '#8c7566'], ['Malva quente', '#9f6b6c']]], ['Cabelo', [['Castanho claro', '#6d5240'], ['Bege', '#8b6d51'], ['Cacau', '#54392c']]], ['Acessórios', [['Ouro fosco', '#bda06a'], ['Ouro rosé', '#c9937c'], ['Camurça', '#9a7b5d']]]] },
];
