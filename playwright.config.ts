import { existsSync, readdirSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Chromium em medidas de iPhone. Não substitui o Safari real: validar também no aparelho.
const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 15 Pro'];

// Usa o navegador já presente na máquina quando o do Playwright não pode ser baixado.
function localChromium(): string | undefined {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const root = '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  return readdirSync(root)
    .filter(name => name.startsWith('chromium_headless_shell-'))
    .map(name => `${root}/${name}/chrome-headless-shell-linux64/chrome-headless-shell`)
    .find(path => existsSync(path));
}
const executablePath = localChromium();
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: './tests',
  testMatch: process.env.NUVEM ? '**/*.pw.ts' : '**/*.e2e.ts',
  reporter: 'list',
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: false },
  use: { baseURL: 'http://localhost:4173', browserName: 'chromium', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', launchOptions },
  projects: [
    { name: 'iphone', use: { ...iphone } },
    ...(process.env.NUVEM ? [] : [{ name: 'iphone-movimento-reduzido', use: { ...iphone, contextOptions: { reducedMotion: 'reduce' as const } } }]),
  ],
});
