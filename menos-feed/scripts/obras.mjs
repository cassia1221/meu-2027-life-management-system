// Baixa as obras de lista-obras.json (Metropolitan Museum e Wikimedia Commons), confere pela API de cada
// acervo se a peça está em domínio público, converte para WebP e grava a ficha em src/conteudo/obras.json.
// Uso: node menos-feed/scripts/obras.mjs [id...]   (sem ids, baixa apenas o que ainda falta)
// Para outro aplicativo do repositório: APP=glow-up node menos-feed/scripts/obras.mjs
// Atrás de proxy, use NODE_USE_ENV_PROXY=1.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const raiz = new URL(`../../${process.env.APP ?? 'menos-feed'}/`, import.meta.url).pathname, destino = `${raiz}src/conteudo/obras.json`, LADO = 1200;
const lista = JSON.parse(readFileSync(`${raiz}scripts/lista-obras.json`, 'utf8')), so = process.argv.slice(2);
const feitas = new Map(JSON.parse(readFileSync(destino, 'utf8')).map((o) => [o.id, o]));
const caminho = (id) => `${raiz}public/obras/${id}.webp`;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, corpo, n = 0) {
  const r = await fetch(url, { headers: { 'User-Agent': 'acervo-educativo-obras/1.0' }, ...(corpo && { method: 'POST', body: corpo }), signal: AbortSignal.timeout(40000) }).catch((e) => ({ ok: false, status: e.message, headers: new Headers() }));
  if (r.ok) return r;
  if (n >= 3 || r.status === 404) throw new Error(`${r.status} em ${new URL(url).hostname}`);
  await pausa(Math.min(30, Number(r.headers.get('retry-after')) || 2 * (n + 1)) * 1000);
  return pedir(url, corpo, n + 1);
}

const falta = lista.filter((x) => (so.length ? so.includes(x.id) : !feitas.has(x.id) || !existsSync(caminho(x.id))));
const nav = await chromium.launch(), pag = await nav.newPage();

async function guardar(x, imagem, licenca, url) {
  const b64 = Buffer.from(await (await pedir(imagem)).arrayBuffer()).toString('base64');
  const r = await pag.evaluate(async ([u, lado, aparar]) => {
    const im = new Image(); im.src = u; await im.decode();
    const c = document.createElement('canvas');
    let e = 0, d = 0, a = 0, b = 0; // recorte, em fração: esquerda, direita, alto e baixo
    if (aparar) { // só a moldura preta do estúdio, no máximo 7% por lado
      const N = 600, m = document.createElement('canvas'); m.width = m.height = N;
      const q = m.getContext('2d'); q.drawImage(im, 0, 0, N, N);
      const p = q.getImageData(0, 0, N, N).data;
      const preta = (i, linha) => { let n = 0; for (let j = 0; j < N; j++) { const o = 4 * (linha ? i * N + j : j * N + i); if (Math.max(p[o], p[o + 1], p[o + 2]) > 48) n++; } return n < N * 0.12; };
      const conta = (f) => { let n = 0; while (n < N * 0.07 && f(n)) n++; return n ? (n + 2) / N : 0; };
      a = conta((n) => preta(n, true)); b = conta((n) => preta(N - 1 - n, true)); e = conta((n) => preta(n, false)); d = conta((n) => preta(N - 1 - n, false));
    }
    const W = im.width * (1 - e - d), H = im.height * (1 - a - b), k = Math.min(1, lado / Math.max(W, H));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, im.width * e, im.height * a, W, H, 0, 0, c.width, c.height);
    return { d: c.toDataURL('image/webp', 0.76), w: c.width, h: c.height };
  }, [`data:image/jpeg;base64,${b64}`, LADO, !!x.aparar]);
  writeFileSync(caminho(x.id), Buffer.from(r.d.split(',')[1], 'base64'));
  feitas.set(x.id, { licenca, url, w: r.w, h: r.h });
  gravar();
}
function gravar() {
  writeFileSync(destino, JSON.stringify(lista.filter((x) => feitas.has(x.id)).map(({ met, commons, aparar, ...x }) => { const { licenca, url, w, h } = feitas.get(x.id); return { ...x, licenca, url, w, h }; }), null, 1) + '\n');
}
const tentar = async (x, f) => { try { await f(); console.log('ok', x.id); } catch (e) { console.log('FALHA', x.id, e.message); process.exitCode = 1; } };

async function doMet() {
  const fila = falta.filter((x) => x.met);
  await Promise.all([0, 1, 2].map(async () => {
    for (let x; (x = fila.shift());) await tentar(x, async () => {
      const o = await (await pedir(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${x.met}`)).json();
      if (!o.isPublicDomain || !o.primaryImage) throw new Error('o museu não libera a imagem');
      await guardar(x, o.primaryImage, 'CC0', `https://www.metmuseum.org/art/collection/search/${x.met}`);
    });
  }));
}
async function doCommons() {
  const fila = falta.filter((x) => x.commons);
  if (!fila.length) return;
  const { query } = await (await pedir('https://commons.wikimedia.org/w/api.php', new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|extmetadata', iiextmetadatafilter: 'LicenseShortName', iiurlwidth: '1280', titles: fila.map((x) => `File:${x.commons}`).join('|') }))).json();
  const fichas = new Map(query.pages.map((p) => [p.title, p.imageinfo?.[0]]));
  for (const x of fila) await tentar(x, async () => {
    const i = fichas.get(`File:${x.commons}`), licenca = i?.extmetadata?.LicenseShortName?.value ?? '';
    if (!/^(public domain|cc0)$/i.test(licenca)) throw new Error(`licença “${licenca}” não é livre`);
    await guardar(x, i.thumburl ?? i.url, licenca, i.descriptionurl);
    await pausa(700);
  });
}
await Promise.all([doMet().catch((e) => console.log('Met:', e.message)), doCommons().catch((e) => { console.log('Commons:', e.message); process.exitCode = 1; })]);
await nav.close();
gravar();
