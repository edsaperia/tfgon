// The opening collage (Ed, 2026-11-29): the four photos, full bleed at the very
// top, with "Tech for Good Organisers Network" set large over them beside the
// mark; no header and no menu; the statement of purpose directly under it; and
// the title in plain white (Ed's choice). Expected values are written by hand.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

const TITLE = 'Tech for Good Organisers Network';
// All seven photos (Ed, 2026-11-29: three more added to the four).
const PHOTOS = ['img/members-tyne-bridge.jpg', 'img/members-dinner.jpg', 'img/members-table.jpg', 'img/members-street.jpg', 'img/members-library-gates.jpg', 'img/members-studio-group.jpg', 'img/thirdsectorlab-event.jpg'];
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

// Ed chose plain white (2026-11-29), so the temporary ?title= switch is gone:
// the title is white with no shadow, whatever the address says.
for (const query of ['', '?title=glow', '?title=neon']) {
  test(`the title is plain white ("${query || 'no setting'}")`, async ({ page }) => {
    await openPage(page, '/' + query);
    await expect(page.locator('html')).not.toHaveAttribute('data-title', /.*/);
    const words = await page.locator('#collage h1 .title-word').evaluateAll((ws) => ws.map((w) => {
      const s = getComputedStyle(w); return { color: s.color, shadow: s.textShadow };
    }));
    expect(words.length).toBe(5);
    for (const w of words) { expect(w.color).toBe(WHITE); expect(w.shadow).toBe('none'); }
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

for (const style of ['white']) {
  test(`the ${style} title contrasts with the brightest pixel behind it`, async ({ page }) => {
    await openPage(page);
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
    expect(worst).toBeGreaterThanOrEqual(4.5);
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

// Ed, 2026-11-29: the mark and title sit at the top left of the collage, with
// the dark gradient darkening from the top.
test('the mark and title sit at the top left of the lead photo', async ({ page }) => {
  await openPage(page);
  const geo = await page.evaluate(() => {
    const lead = document.querySelector('.collage-lead').getBoundingClientRect();
    const t = document.querySelector('#collage h1').getBoundingClientRect();
    const m = document.querySelector('#collage .collage-mark').getBoundingClientRect();
    return { lead: [lead.left, lead.top, lead.width, lead.height], title: [t.left, t.top, t.bottom], mark: [m.left, m.top], bg: getComputedStyle(document.querySelector('.collage-title')).backgroundImage };
  });
  const [lx, ly, lw, lh] = geo.lead;
  expect(geo.title[1] - ly, 'title near the top').toBeLessThan(lh * 0.3);
  expect(geo.title[2] - ly, 'title in the upper half').toBeLessThan(lh * 0.5);
  expect(geo.mark[0] - lx, 'mark at the left').toBeLessThan(lw * 0.3);
});

// Ed, 2026-11-29: the band behind the title has a hard edge, not a fade, and
// holds every letter (descenders included) with room to spare.
test('the band behind the title is solid with a hard edge, and holds every letter', async ({ page }) => {
  await openPage(page);
  const band = await page.evaluate(() => {
    const b = document.querySelector('.collage-title');
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    const h1 = document.querySelector('#collage h1');
    const range = document.createRange(); range.selectNodeContents(h1);
    const glyphs = Array.from(range.getClientRects());
    const mark = document.querySelector('#collage .collage-mark').getBoundingClientRect();
    return { image: s.backgroundImage, color: s.backgroundColor, top: r.top, bottom: r.bottom, right: r.right, textBottom: Math.max(...glyphs.map((g) => g.bottom), mark.bottom), textRight: Math.max(...glyphs.map((g) => g.right)) };
  });
  expect(band.image).toBe('none'); // no gradient, so no fade
  expect(band.color).toMatch(/^rgba?\(23, 33, 43/);
  expect(band.bottom - band.textBottom, 'clear space below the lowest letter').toBeGreaterThanOrEqual(8);
  expect(band.right).toBeGreaterThanOrEqual(band.textRight);
});

// Ed, 2026-11-29 (question 48 a): on a phone the Tyne Bridge photo zooms into
// the group, trimming the pavement at the bottom, with every head still below
// the title band.
test('on a phone the Tyne Bridge photo is zoomed into the group', async ({ page }) => {
  test.skip(page.viewportSize().width > 640, 'phone only');
  await openPage(page);
  const geo = await page.evaluate(() => {
    const img = document.querySelector('.photo-tyne');
    const m = new DOMMatrix(getComputedStyle(img).transform);
    return { scale: m.a, band: document.querySelector('.collage-title').getBoundingClientRect().bottom, lead: document.querySelector('.collage-lead').getBoundingClientRect() };
  });
  expect(geo.scale).toBeGreaterThanOrEqual(1.25);
  // the band leaves most of the photo clear
  expect(geo.band - geo.lead.top).toBeLessThan(geo.lead.height * 0.45);
});
