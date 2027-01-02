import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';

/** Terceiro aplicativo do repositório. Sai em dist/glow-up, com manifesto e service worker próprios. */
// Nenhuma conexão para fora do próprio endereço: as fotos e o dossiê não têm por onde sair.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  root: 'glow-up', base: './',
  build: { outDir: '../dist/glow-up', emptyOutDir: true, assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  plugins: [
    react(),
    { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const }] },
    VitePWA({
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['**/obras/**'], cleanupOutdatedCaches: true,
        // As obras são guardadas quando vistas, para que a instalação seja leve.
        runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/obras/'), handler: 'CacheFirst', options: { cacheName: 'glow-up-obras', expiration: { maxEntries: 200 } } }],
      },
      manifest: {
        id: './', name: 'Glow Up', short_name: 'Glow Up', description: 'The Art of Becoming.', lang: 'pt-BR',
        start_url: './', scope: './', display: 'standalone', background_color: '#2a1b15', theme_color: '#2a1b15',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
