// Procura no código e no pacote final qualquer texto do arquivo pessoal em dados/.
// Mostra só o nome do arquivo encontrado, nunca o conteúdo.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const pessoais = existsSync('dados') ? readdirSync('dados').filter((f) => f.endsWith('.json')) : [];
if (!pessoais.length) { console.log('Sem arquivo pessoal em dados/: nada a comparar.'); process.exit(0); }
const plano = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const ESTRUTURA = new Set(['pilar', 'status', 'tipo', 'fonte', 'modo', 'id', 'data', 'inicio', 'prazo', 'h', 'off', 'min', 'evento', 'unidade', 'fimResidencia', 'blocoDia', 'blocoHora']);
const COMUNS = new Set(['saúde', 'finanças']);
const alvos = new Set(), inteiros = new Set();
const visitar = (x, k) => {
  if (Array.isArray(x)) x.forEach((y) => visitar(y, k));
  else if (x && typeof x === 'object') Object.entries(x).forEach(([c, y]) => visitar(y, c));
  else if (typeof x === 'string' && !ESTRUTURA.has(k)) {
    const p = plano(x).split(' ');
    if (p.length >= 3) inteiros.add(plano(x));
    if (p.length < 4 && plano(x).length >= 10) alvos.add(plano(x));
    for (let i = 0; i + 4 <= p.length; i++) alvos.add(p.slice(i, i + 4).join(' '));
    // Palavras com maiúscula no meio da frase: nomes próprios e siglas.
    for (const m of x.matchAll(/(?<=[\p{L}\p{N},] )\p{Lu}\p{L}{2,}/gu)) if (!COMUNS.has(plano(m[0]))) alvos.add(plano(m[0]));
    for (const m of x.matchAll(/\d+\.\d{3}/g)) alvos.add(plano(m[0]));
  }
};
for (const f of pessoais) {
  const j = JSON.parse(readFileSync(join('dados', f), 'utf8'));
  if (j.app !== 'glow-up') { visitar(j.dados, ''); continue; }
  // O dossiê do Glow Up fala dos mesmos temas dos guias, que são públicos: vale o texto inteiro de cada seção e meta.
  for (const { k, v } of j.itens) for (const s of k.startsWith('secao:') ? v.itens.map((i) => i.x) : k.startsWith('meta:') ? [v.porque] : []) if (plano(s).split(' ').length >= 3) inteiros.add(plano(s));
}

const andar = (d) => readdirSync(d).flatMap((f) => { const c = join(d, f); return statSync(c).isDirectory() ? andar(c) : [c]; });
const rastreados = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f));
const arquivos = [...new Set([...rastreados, ...(existsSync('dist') ? andar('dist') : [])])].filter((f) => !/\.(woff2|png|webp)$|package-lock\.json$/.test(f));
let falhas = 0;
for (const f of arquivos) {
  const t = ` ${plano(readFileSync(f, 'utf8'))} `;
  // Menos Feed e Glow Up têm textos de arte e filosofia: palavras soltas e nomes comuns coincidem. Ali vale o texto inteiro.
  const n = [...(/(^|\/)(menos-feed|glow-up)\//.test(f) ? inteiros : alvos)].filter((a) => t.includes(` ${a} `));
  if (n.length) { falhas++; console.error(`Dado pessoal em ${f}: ${n.length} ocorrência(s)${process.argv.includes('--detalhe') ? ' ' + n.join(' | ') : ''}`); }
}
if (rastreados.some((f) => f.startsWith('dados/'))) { falhas++; console.error('A pasta dados/ não está fora do repositório.'); }
console.log(falhas ? 'Verificação reprovada.' : `Verificação aprovada: ${alvos.size + inteiros.size} trechos pessoais procurados em ${arquivos.length} arquivos, nenhum encontrado.`);
process.exit(falhas ? 1 : 0);
