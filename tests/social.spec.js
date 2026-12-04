// The social preview (Ed, 2026-11-30: "Please improve the social preview").
// Open Graph and Twitter tags, a 1200 x 630 share image, and an opaque
// touch icon. Expected values are written by hand.
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('fs');
const path = require('path');

const DOCS = path.join(__dirname, '..', 'docs');
const html = readFileSync(path.join(DOCS, 'index.html'), 'utf8');
const SITE = (html.match(/<!-- site-url: (\S+) -->/) || [])[1];
const TITLE = 'Tech for Good Organisers Network';

function pngSize(file) {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}
const meta = (page, attr, key) => page.locator(`head meta[${attr}="${key}"]`).getAttribute('content');

test('the site address is written once, as a marked line, and every absolute URL uses it', async () => {
  expect(SITE).toBe('https://www.techforgoodorganisers.uk/');
  // absolute addresses in the head's tags (not comments, not the form's placeholder)
  const head = html.slice(0, html.indexOf('</head>')).replace(/<!--[\s\S]*?-->/g, '');
  const absolute = [...head.matchAll(/(?:content|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  expect(absolute.length).toBe(4); // canonical, og:url, og:image, twitter:image
  for (const u of absolute) expect(u.startsWith(SITE), u).toBe(true);
});

test('the Open Graph and Twitter tags are all present', async ({ page }) => {
  await page.goto('/');
  const description = await page.locator('head meta[name="description"]').getAttribute('content');
  expect(description.length).toBeGreaterThan(20);
  expect(description.length).toBeLessThanOrEqual(110);
  expect(await meta(page, 'property', 'og:type')).toBe('website');
  expect(await meta(page, 'property', 'og:site_name')).toBe(TITLE);
  expect(await meta(page, 'property', 'og:title')).toBe(TITLE);
  expect(await meta(page, 'property', 'og:description')).toBe(description);
  expect(await meta(page, 'property', 'og:url')).toBe(SITE);
  expect(await page.locator('head link[rel="canonical"]').getAttribute('href')).toBe(SITE);
  expect(await meta(page, 'property', 'og:image')).toBe(SITE + 'img/og-image.png');
  expect(await meta(page, 'property', 'og:image:width')).toBe('1200');
  expect(await meta(page, 'property', 'og:image:height')).toBe('630');
  expect((await meta(page, 'property', 'og:image:alt')).length).toBeGreaterThan(20);
  expect(await meta(page, 'name', 'twitter:card')).toBe('summary_large_image');
  expect(await meta(page, 'name', 'twitter:title')).toBe(TITLE);
  expect(await meta(page, 'name', 'twitter:description')).toBe(description);
  expect(await meta(page, 'name', 'twitter:image')).toBe(SITE + 'img/og-image.png');
});

test('the share image is a 1200 x 630 PNG under 300 KB in /docs', async () => {
  const file = path.join(DOCS, 'img', 'og-image.png');
  expect(pngSize(file)).toEqual({ width: 1200, height: 630 });
  expect(readFileSync(file).length).toBeLessThan(300 * 1024);
});

test('the touch icon is 180 x 180 and fully opaque', async ({ page, baseURL }) => {
  expect(pngSize(path.join(DOCS, 'img', 'apple-touch-icon.png'))).toEqual({ width: 180, height: 180 });
  await page.goto('/');
  const minAlpha = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let min = 255;
    for (let i = 3; i < d.length; i += 4) min = Math.min(min, d[i]);
    return min;
  }, baseURL + '/img/apple-touch-icon.png');
  expect(minAlpha).toBe(255);
});
