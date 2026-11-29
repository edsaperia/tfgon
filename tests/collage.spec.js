// The opening collage (Ed, 2026-11-29): the four photos, full bleed at the very
// top, with "Tech for Good Organisers Network" set large over them beside the
// mark; no header and no menu; the statement of purpose directly under it; and
// three title styles chosen with ?title= for Ed to compare. Expected values are
// written by hand.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

const TITLE = 'Tech for Good Organisers Network';
// All seven photos (Ed, 2026-11-29: three more added to the four).
const PHOTOS = ['img/members-tyne-bridge.jpg', 'img/members-dinner.jpg', 'img/members-table.jpg', 'img/members-street.jpg', 'img/members-library-gates.jpg', 'img/members-studio-group.jpg', 'img/thirdsectorlab-event.jpg'];
const NEON = ['rgb(255, 46, 136)', 'rgb(255, 228, 31)', 'rgb(34, 242, 160)', 'rgb(30, 190, 255)'];
const WHITE = 'rgb(255, 255, 255)';

test('there is no header or menu, and the collage is the first thing on the page', async ({ page }) => {
  await openPage(page);
  await expect(page.locator('header, nav')).toHaveCount(0);
  const first = await page.evaluate(() => {
    const hit = document.elementFromPoint(window.innerWidth / 2, 2);
    return hit && hit.closest('#collage') ? 'collage' : (hit ? hit.tagName + '.' + hit.className : 'nothing');
  });
  expect(first).toBe('collage');
  // The skip link still leads past the collage.
  await expect(page.locator('.skip-link')).toHaveAttribute('href', '#main');
});

test('the collage runs edge to edge at the very top', async ({ page }) => {
  await openPage(page);
  const box = await page.locator('#collage').evaluate((n) => {
    const r = n.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, viewport: document.documentElement.clientWidth };
  });
  expect(box.left).toBe(0);
  expect(box.top).toBe(0);
  expect(Math.round(box.width)).toBe(box.viewport);
});

test('exactly seven photos, all in the collage and nowhere else', async ({ page }) => {
  await openPage(page);
  const all = await page.locator('img[src$=".jpg"]').evaluateAll((is) => is.map((i) => [i.getAttribute('src'), !!i.closest('#collage')]));
  expect(all.map((a) => a[0]).sort()).toEqual([...PHOTOS].sort());
  expect(all.every((a) => a[1])).toBe(true);
});

test('the title is real text over the collage, beside the mark', async ({ page }) => {
  await openPage(page);
  const title = page.locator('#collage h1');
  await expect(title).toHaveText(TITLE);
  await expect(title).toBeVisible();
  await expect(page.locator('#collage img[src="img/mark-plain.svg"]')).toBeVisible();
  expect(await title.evaluate((n) => getComputedStyle(n).fontWeight)).toBe('700');
});

test('the statement of purpose follows directly under the collage', async ({ page }) => {
  await openPage(page);
  const geo = await page.evaluate(() => {
    const c = document.getElementById('collage').getBoundingClientRect();
    const q = document.querySelector('#intro blockquote');
    return { collageBottom: c.bottom, quoteTop: q.getBoundingClientRect().top, after: !!(document.getElementById('collage').compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING) };
  });
  expect(geo.after).toBe(true);
  expect(geo.quoteTop).toBeGreaterThanOrEqual(geo.collageBottom);
  expect(geo.quoteTop - geo.collageBottom).toBeLessThan(120);
});

for (const [query, expected] of [['', 'glow'], ['?title=glow', 'glow'], ['?title=white', 'white'], ['?title=neon', 'neon'], ['?title=nonsense', 'glow']]) {
  test(`title style: "${query || 'no setting'}" shows ${expected}`, async ({ page }) => {
    await openPage(page, '/' + query);
    await expect(page.locator('html')).toHaveAttribute('data-title', expected);
    const words = await page.locator('#collage h1 .title-word').evaluateAll((ws) => ws.map((w) => {
      const s = getComputedStyle(w); return { color: s.color, shadow: s.textShadow };
    }));
    expect(words.length).toBe(5);
    if (expected === 'white') {
      for (const w of words) { expect(w.color).toBe(WHITE); expect(w.shadow).toBe('none'); }
    } else if (expected === 'glow') {
      for (const w of words) {
        expect(w.color).toBe(WHITE);
        // a neon glow: the shadow carries at least two of the neon colours
        expect(NEON.filter((c) => w.shadow.includes(c)).length).toBeGreaterThanOrEqual(2);
      }
    } else {
      for (const w of words) expect(NEON).toContain(w.color);
      expect(new Set(words.map((w) => w.color)).size).toBeGreaterThanOrEqual(3);
    }
  });
}

// axe cannot judge text over photos, so measure it: hide the title's glyphs,
// photograph what is behind them, and find the brightest pixel there. The
// title's colours must still contrast with that worst case.
function luminance([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const style of ['white', 'neon', 'glow']) {
  test(`the ${style} title contrasts with the brightest pixel behind it`, async ({ page }) => {
    await openPage(page, `/?title=${style}`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#collage img[src$=".jpg"]').evaluateAll((is) => Promise.all(is.map((i) => i.decode())));
    const words = await page.locator('#collage h1 .title-word').evaluateAll((ws) => ws.map((w) => {
      const r = w.getBoundingClientRect();
      return { color: getComputedStyle(w).color.match(/\d+/g).map(Number), box: { x: r.left, y: r.top, width: r.width, height: r.height } };
    }));
    expect(words.length, 'the five title words were measured').toBe(5);
    await page.addStyleTag({ content: '#collage h1, #collage h1 * { color: transparent !important; text-shadow: none !important; }' });
    let worst = Infinity;
    for (const w of words) {
      const shot = await page.screenshot({ clip: w.box });
      const brightest = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let best = [0, 0, 0], bestL = -1;
        for (let i = 0; i < d.length; i += 4) {
          const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (l > bestL) { bestL = l; best = [d[i], d[i + 1], d[i + 2]]; }
        }
        return best;
      }, shot.toString('base64'));
      worst = Math.min(worst, contrast(w.color, brightest));
    }
    console.log(`${style} title, worst contrast at ${page.viewportSize().width}px: ${worst.toFixed(2)}:1`);
    // The title is large bold text (WCAG large text needs 3:1); white must clear 4.5:1 regardless.
    expect(worst).toBeGreaterThanOrEqual(style === 'neon' ? 3 : 4.5);
  });
}

// Ed, 2026-11-29: the mark beside the title is not in a box, and its
// background is transparent (the facets only, no ink tile).
test('the mark beside the title has no box and a transparent background', async ({ page, request }) => {
  await openPage(page);
  const mark = page.locator('#collage .collage-mark');
  const style = await mark.evaluate((m) => { const s = getComputedStyle(m); return [s.boxShadow, s.borderTopStyle, s.backgroundColor]; });
  expect(style).toEqual(['none', 'none', 'rgba(0, 0, 0, 0)']);
  const svg = await (await request.get(await mark.evaluate((m) => m.src))).text();
  expect(svg).not.toMatch(/<rect\b/);
  expect((svg.match(/<polygon\b/g) || []).length).toBeGreaterThan(20);
});
