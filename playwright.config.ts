import { defineConfig } from '@playwright/test';
const celular = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, timeout: 30000, reporter: 'line',
  use: { baseURL: 'http://localhost:4173', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', trace: 'off' },
  projects: [
    { name: 'celular', use: celular, grepInvert: /@largo/ },
    // WebKit é o motor do Safari no iPhone.
    { name: 'iphone', use: { ...celular, browserName: 'webkit' }, grepInvert: /@largo/, testMatch: 'fluxos.spec.ts' },
    { name: 'computador', use: { viewport: { width: 1280, height: 800 } }, grep: /@largo/ },
  ],
  webServer: { command: 'npm run preview -- --strictPort', port: 4173, reuseExistingServer: true },
});
