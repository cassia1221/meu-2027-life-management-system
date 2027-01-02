import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Impede que a página envie ou busque qualquer coisa fora do próprio endereço.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base: './',
  build: { modulePreload: { polyfill: false } },
  plugins: [
    react(),
    { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] },
    VitePWA({
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], cleanupOutdatedCaches: true, navigateFallbackDenylist: [/\/(menos-feed|glow-up)(\/|$)/] },
      manifest: {
        id: './', name: 'Meu 2027', short_name: 'Meu 2027', description: 'Aplicativo pessoal de planejamento.', lang: 'pt-BR',
        start_url: './', scope: './', display: 'standalone', background_color: '#0f3d42', theme_color: '#0f3d42',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['testes/**/*.test.ts'] },
});
