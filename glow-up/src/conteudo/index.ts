import { lerGuias, textoDe, type Artigo } from '../nucleo/texto';
import { ATIVOS_GUIAS } from './ativos';
import beleza from './beleza.md?raw';
import cabelo from './cabelo.md?raw';
import cores from './cores.md?raw';
import corpo from './corpo.md?raw';
import diario from './diario.md?raw';
import estilo from './estilo.md?raw';
import intelecto from './intelecto.md?raw';
import pele from './pele.md?raw';
import presenca from './presenca.md?raw';
import rotina from './rotina.md?raw';
import visagismo from './visagismo.md?raw';

export type Ferramenta = [id: string, nome: string, descricao: string];
export type Area = { id: string; en: string; pt: string; intro: string; ferramentas: Ferramenta[] };
export const AREAS: Area[] = [
  { id: 'dossie', en: 'My Dossier', pt: 'Meu dossiê pessoal', intro: 'O retrato completo: o que as fotos mostram, o que você declarou, o que ainda precisa ser validado e o que fazer com isso.', ferramentas: [] },
  { id: 'visagismo', en: 'Face & Visagism', pt: 'Rosto e visagismo', intro: 'Proporções, linhas e volumes do rosto, e o que eles sugerem para corte, sobrancelha, brinco e decote.', ferramentas: [['medidas', 'Medidas do rosto', 'Quatro medidas para ver a tendência de formato']] },
  { id: 'cores', en: 'Color Analysis', pt: 'Colorimetria', intro: 'Hipótese se testa com tecido e luz natural. Aqui você registra o que viu e compara paletas.', ferramentas: [['tecidos', 'Teste de tecidos', 'Doze pares, três respostas'], ['espelho', 'Espelho de cores', 'Veja uma foto sua cercada por cada cor'], ['paletas', 'Paletas', 'Quatro cartelas para comparar e marcar']] },
  { id: 'cabelo', en: 'Hair Studio', pt: 'Consultoria capilar', intro: 'Técnicas desde o primeiro passo, cor com segurança e tratamento conforme o fio.', ferramentas: [['tratamento', 'Que tratamento usar hoje', 'Cinco perguntas sobre o estado do fio'], ['coloracoes', 'Histórico de coloração', 'Fórmula aprovada, data e retoque'], ['produtos', 'Produtos de cabelo', 'Inventário']] },
  { id: 'beleza', en: 'Beauty & Makeup', pt: 'Escola de maquiagem', intro: 'Da preparação ao retoque, para uma maquiagem discreta e sensual que caiba em quinze minutos.', ferramentas: [['necessaire', 'Minha nécessaire', 'Inventário de maquiagem e validades']] },
  { id: 'pele', en: 'Skincare Lab', pt: 'Cuidados com a pele', intro: 'O que cada ativo faz, em que ordem usar e quando a resposta é o dermatologista.', ferramentas: [['ordem', 'Minha rotina na ordem', 'Seus produtos ordenados, com alertas'], ['produtos', 'Meus produtos', 'Inventário, composição e validade']] },
  { id: 'estilo', en: 'Style & Wardrobe', pt: 'Estilo e guarda-roupa', intro: 'Clássico, estruturado e sensual na medida, com o corpo e as peças que você tem hoje.', ferramentas: [['vestir', 'What to wear', 'Looks para a ocasião, com o motivo'], ['looks', 'Montador de looks', 'Combine, salve e planeje a semana'], ['guarda-roupa', 'Guarda-roupa', 'Catálogo das suas peças']] },
  { id: 'corpo', en: 'Body & Fitness', pt: 'Corpo e movimento', intro: 'Força, corrida e mobilidade para ter disposição. Nenhum número aqui mede o seu valor.', ferramentas: [['treinos', 'Treinos e corridas', 'Registro e constância semanal'], ['medidas', 'Medidas, se quiser', 'Opcional e sem meta']] },
  { id: 'presenca', en: 'Presence & Behavior', pt: 'Presença e comportamento', intro: 'Elegância e segurança traduzidas em comportamentos que alguém poderia ver.', ferramentas: [['pratica', 'Prática', 'Uma situação por semana, com o que fazer na próxima']] },
  { id: 'intelecto', en: 'Intellectual Glow Up', pt: 'Repertório', intro: 'Um tema por vez, com obra, experiência e quatro perguntas. Cultura não é cobrança.', ferramentas: [['trilhas', 'Trilhas', 'Onde você está em cada tema'], ['repertorio', 'Diário de repertório', 'O que aprendi e como aplico']] },
  { id: 'rotina', en: 'My Routine', pt: 'Minha rotina', intro: 'Uma versão mínima para todo dia e uma completa para quando couber.', ferramentas: [['itens', 'Organizar a rotina', 'Itens, dias, horários e calendário']] },
  { id: 'diario', en: 'Progress Journal', pt: 'Diário de evolução', intro: 'Fatos, fotografias reservadas e uma página por mês.', ferramentas: [['mes', 'The woman I’m becoming', 'Cinco perguntas por mês'], ['evolucao', 'Registros de evolução', 'Dez dimensões, em texto e foto'], ['fotos', 'Antes e depois', 'Álbum reservado e comparação'], ['metas', 'Planejador de metas', 'Objetivo, motivo e passos']] },
];
export const area = (id: string) => AREAS.find((a) => a.id === id);

export const GUIAS: Artigo[] = [
  ...lerGuias('visagismo', visagismo), ...lerGuias('cores', cores), ...lerGuias('cabelo', cabelo), ...lerGuias('beleza', beleza), ...lerGuias('pele', pele), ...ATIVOS_GUIAS,
  ...lerGuias('estilo', estilo), ...lerGuias('corpo', corpo), ...lerGuias('presenca', presenca), ...lerGuias('intelecto', intelecto), ...lerGuias('rotina', rotina), ...lerGuias('diario', diario),
];
const POR_ID = new Map(GUIAS.map((g) => [g.id, g]));
export const guia = (id: string) => POR_ID.get(id);
export const corpoDe = (a: Artigo) => a.blocos.map(textoDe).join(' ');
/** Guias de uma área reunidos por módulo, na ordem do módulo. */
export function grupos(id: string): [string, Artigo[]][] {
  const m = new Map<string, Artigo[]>();
  for (const g of GUIAS) if (g.area === id) m.set(g.grupo, [...(m.get(g.grupo) ?? []), g]);
  const l = [...m];
  return l.every(([n]) => n.startsWith('Módulo') || n === 'Maquiagens completas' || n === 'Ferramentas') ? l.sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')) : l;
}
export const FONTES: Record<string, [string, string]> = {
  protetor: ['American Academy of Dermatology: como aplicar protetor', 'https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen'],
  olheiras: ['Revisão sobre hiperpigmentação periorbital', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4756872/'],
  'olheiras-tratamento': ['Revisão sistemática dos tratamentos de olheiras', 'https://pubmed.ncbi.nlm.nih.gov/32740208/'],
  gestacao: ['Produtos de pele na gestação: revisão', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3114665/'],
  acog: ['ACOG: condições de pele na gravidez', 'https://www.acog.org/womens-health/faqs/skin-conditions-during-pregnancy'],
  retinoide: ['DermNet: tratamento tópico do fotodano', 'https://dermnetnz.org/cme/lesions/topical-treatment-of-photodamage'],
  niacinamida: ['DermNet: nicotinamida', 'https://dermnetnz.org/topics/nicotinamide'],
  azelaico: ['DermNet: ácido azelaico', 'https://dermnetnz.org/topics/azelaic-acid'],
  pigmento: ['DermNet: alterações de pigmentação', 'https://dermnetnz.org/topics/pigmentation-disorders'],
  calor: ['Calor e dano ao fio: eficácia e riscos', 'https://pubmed.ncbi.nlm.nih.gov/21635843/'],
  'calor-protetor': ['Pré-tratamentos e proteção térmica', 'https://pubmed.ncbi.nlm.nih.gov/21635854/'],
  anvisa: ['Anvisa: informe de segurança sobre alisantes', 'https://www.gov.br/anvisa/pt-br/assuntos/fiscalizacao-e-monitoramento/informes-de-seguranca/informe-de-seguranca-ggmon-no-03-2025-cosmetovigilancia'],
  oms: ['OMS e OPAS: diretrizes de atividade física', 'https://www.paho.org/pt/noticias/26-11-2020-oms-lanca-novas-diretrizes-sobre-atividade-fisica-e-comportamento-sedentario'],
};
