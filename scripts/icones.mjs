// Gera os ícones PNG a partir de public/icone.svg. Só é preciso rodar se o desenho mudar.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icone.svg', 'utf8');
const n = await chromium.launch();
for (const [nome, t] of [['icone-192', 192], ['icone-512', 512], ['apple-touch-icon', 180]]) {
  const p = await n.newPage({ viewport: { width: t, height: t } });
  await p.setContent(`<style>body{margin:0}svg{display:block;width:${t}px}</style>${svg}`);
  await p.screenshot({ path: `public/${nome}.png` });
}
await n.close();
