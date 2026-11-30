// Renders the social preview image, docs/img/og-image.png (1200 x 630), from
// the site's own mark, font and photos. Run it when any of those change:
// `npm run build:og` (needs Python 3 with Pillow for the last step). The name and mark sit in the centre, so the image still
// reads when an app crops it to a centred square (WhatsApp sometimes does);
// two photo tiles stand either side.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const docs = (p) => new URL(`../docs/${p}`, import.meta.url);
const data = (p, type) => `data:${type};base64,${readFileSync(docs(p)).toString('base64')}`;
const font = data('fonts/outfit-latin-700-normal.woff2', 'font/woff2');
const mark = data('img/mark-plain.svg', 'image/svg+xml');
const photo = (name, pos) => `<div class="tile" style="background-image:url(${data(`img/${name}`, 'image/jpeg')});background-position:${pos}"></div>`;

const html = `<!doctype html><html><head><style>
@font-face { font-family: Outfit; font-weight: 700; src: url(${font}) format("woff2"); }
html, body { margin: 0; width: 1200px; height: 630px; background: #1E2A36; overflow: hidden; }
.page { display: grid; grid-template-columns: 240px 1fr 240px; gap: 28px; padding: 36px; box-sizing: border-box; height: 630px; }
.side { display: grid; grid-template-rows: 1fr 1fr; gap: 14px; }
.tile { border-radius: 14px; background-size: cover; }
.centre { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.centre img { height: 132px; margin-bottom: 30px; }
.name { font-family: Outfit; font-weight: 700; color: #fff; line-height: 1.02; letter-spacing: -0.02em; }
.l1 { font-size: 78px; } .l2 { font-size: 50px; margin-top: 6px; }
.bar { width: 120px; height: 9px; border-radius: 5px; margin-top: 34px;
  background: linear-gradient(90deg, #FF2E88 0 25%, #FFE41F 25% 50%, #22F2A0 50% 75%, #1EBEFF 75% 100%); }
</style></head><body><div class="page">
  <div class="side">${photo('members-tyne-bridge.jpg', '55% 55%')}${photo('members-dinner.jpg', '40% 58%')}</div>
  <div class="centre"><img src="${mark}" alt=""><div class="name"><div class="l1">Tech for Good</div><div class="l2">Organisers Network</div></div><div class="bar"></div></div>
  <div class="side">${photo('members-studio-group.jpg', '50% 45%')}${photo('members-table.jpg', '42% 50%')}</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: docs('img/og-image.png').pathname, type: 'png' });
await browser.close();
// Reduce to a 256-colour palette so the file stays well under 300 KB
// (needs Python 3 with Pillow).
const out = docs('img/og-image.png').pathname;
execFileSync('python3', ['-c', `from PIL import Image\nim = Image.open(${JSON.stringify(out)}).convert('RGB')\nim.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(${JSON.stringify(out)}, optimize=True)`]);
console.log(`og-image.png: 1200×630, ${Math.round(readFileSync(out).length / 1024)} KB`);
