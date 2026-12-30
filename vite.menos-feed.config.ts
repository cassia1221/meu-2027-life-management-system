import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, loadEnv } from 'vite';

/** Segundo aplicativo do repositório. Sai em dist/menos-feed, com manifesto e service worker próprios. */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  const api = env.VITE_SUPABASE_URL ? ' ' + new URL(env.VITE_SUPABASE_URL).origin : '';
  const CSP = `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'${api}; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'`;
  return {
    root: 'menos-feed', envDir: import.meta.dirname, base: './',
    build: { outDir: '../dist/menos-feed', emptyOutDir: true, modulePreload: { polyfill: false } },
    plugins: [
      react(),
      { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const }] },
      VitePWA({
        registerType: 'prompt',
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['**/obras/**'], cleanupOutdatedCaches: true,
          // As obras são guardadas quando vistas, para que a instalação seja leve.
          runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/obras/'), handler: 'CacheFirst', options: { cacheName: 'menos-feed-obras', expiration: { maxEntries: 200 } } }],
        },
        manifest: {
          id: './', name: 'Menos Feed, Mais Vida', short_name: 'Menos Feed', description: 'Cultura, conhecimento e vida fora da tela.', lang: 'pt-BR',
          start_url: './', scope: './', display: 'standalone', background_color: '#f5f1e9', theme_color: '#f5f1e9',
          icons: [
            { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
  };
});
