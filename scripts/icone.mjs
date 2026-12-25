// Ícone do app: o sol da marca em branco sobre a brasa. node scripts/icone.mjs
import { chromium } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
const root = '/opt/pw-browsers', dir = existsSync(root) && readdirSync(root).find(n => n.startsWith('chromium_headless_shell-'));
const ring = (n, r, s, e) => Array.from({ length: n }, (_, i) => { const a = e + i * (Math.PI - 2 * e) / (n - 1); return `<circle cx="${60 + Math.cos(a) * r}" cy="${58 - Math.sin(a) * r}" r="${s}"/>`; }).join('');
const browser = await chromium.launch(dir ? { executablePath: `${root}/${dir}/chrome-headless-shell-linux64/chrome-headless-shell` } : {});
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: size / 512 });
  await page.setContent(`<style>body{margin:0;width:512px;height:512px;overflow:hidden;background:radial-gradient(86% 74% at 14% 4%,#ffc247,transparent 72%),radial-gradient(90% 80% at 96% 104%,#4a120a,transparent 74%),linear-gradient(155deg,#ff7a33,#ff3d17 64%,#a3270f)}svg{position:absolute;left:92px;top:146px;width:328px;overflow:visible;filter:drop-shadow(0 12px 22px #7a1c0880)}</style><svg viewBox="4 2 112 57"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffe0cc"/></linearGradient></defs><g fill="url(#g)"><path d="M35 58a25 25 0 0 1 50 0z"/>${ring(5, 37.5, 4.6, .42)}${ring(7, 50, 3.2, .22)}</g><rect x="22" y="64.500" width="76" height="4.200" rx="2.100" fill="#fff" opacity=".9"/></svg>`);
  await page.screenshot({ path: `public/icone-${size}.png` });
}
await browser.close();
