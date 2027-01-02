// Gera os ícones PNG dos três aplicativos a partir de icone.svg. Só é preciso rodar se o desenho mudar.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const n = await chromium.launch();
for (const pasta of ['public', 'menos-feed/public', 'glow-up/public'].filter((p) => process.argv.length < 3 || process.argv.includes(p))) for (const [nome, t] of [['icone-192', 192], ['icone-512', 512], ['apple-touch-icon', 180]]) {
  const svg = readFileSync(`${pasta}/icone.svg`, 'utf8');
  const p = await n.newPage({ viewport: { width: t, height: t } });
  await p.setContent(`<style>body{margin:0}svg{display:block;width:${t}px}</style>${svg}`);
  await p.screenshot({ path: `${pasta}/${nome}.png` });
}
await n.close();
