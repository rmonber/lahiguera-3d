// Genera los iconos PNG desde web/public/icon.svg. Uso (en un contenedor de Playwright, con web/public montado en /pub): node icono.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const svg = readFileSync('/pub/icon.svg', 'utf8');
const browser = await chromium.launch();
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: `/pub/${name}.png` });
}
await browser.close();
