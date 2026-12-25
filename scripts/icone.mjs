// Gera os ícones a partir da própria cena da abertura: node scripts/icone.mjs
import { chromium } from '@playwright/test';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const root = '/opt/pw-browsers', dir = existsSync(root) && readdirSync(root).find(n => n.startsWith('chromium_headless_shell-'));
const server = await createServer({ server: { port: 4198 } }); await server.listen();
const browser = await chromium.launch(dir ? { executablePath: `${root}/${dir}/chrome-headless-shell-linux64/chrome-headless-shell` } : {});
const page = await browser.newPage(); await page.goto('http://localhost:4198/');
for (const size of [180, 192, 512]) {
  const data = await page.evaluate(async size => {
    const { createSky } = await import('/src/ui/sky.ts'), big = document.createElement('canvas'), out = document.createElement('canvas');
    big.width = big.height = 1536; const sky = createSky(big, -.07); sky.draw(4.4);
    out.width = out.height = size; const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; const crop = 1536 * .74, o = (1536 - crop) / 2; g.drawImage(big, o, o, crop, crop, 0, 0, size, size);
    return out.toDataURL('image/png').split(',')[1];
  }, size);
  writeFileSync(`public/icone-${size}.png`, Buffer.from(data, 'base64'));
}
await browser.close(); await server.close();
