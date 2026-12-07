import { defineConfig, devices } from '@playwright/test';

/* Testes de tela: rodam contra o build de produção (npm run build), servido com a CSP do Netlify.
   Localmente usa o Chrome instalado; no CI (GitHub Actions) usa o Chromium do Playwright. */
const ci = !!process.env['CI'];

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000, // a consulta completa digita muito; em máquina lenta passa de 30 s
  retries: ci ? 1 : 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4300',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    serviceWorkers: 'block', // o service worker é testado à parte; aqui evita cache entre testes
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...(ci ? {} : { channel: 'chrome' }) } },
    { name: 'celular', use: { ...devices['Pixel 7'], ...(ci ? {} : { channel: 'chrome' }) } },
  ],
  webServer: { command: 'node e2e/servidor.mjs 4300', url: 'http://localhost:4300', reuseExistingServer: !ci },
});
