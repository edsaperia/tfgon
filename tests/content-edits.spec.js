// Ed's content edits (2026-11-29, question 44 a; CLAUDE.md, "Content edits").
// Expected values are written by hand from the coordinator's list.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

test('the intro has no fold button and is always shown', async ({ page }) => {
  await openPage(page);
  const intro = page.locator('#intro');
  await expect(intro).toBeVisible();
  await expect(intro.locator('.fold-toggle')).toHaveCount(0);
  await expect(intro.locator('h2')).toHaveCount(0);
  await expect(intro.locator('blockquote')).toHaveText('Tech for Good Organisers Network UK brings together people running tech for good communities to share knowledge, strengthen existing networks, and support new ones so the movement can have real, lasting impact.');
  // Its only image is the mark (Ed, 2026-11-30: the statement is a tile of the mosaic).
  await expect(intro.locator('img')).toHaveCount(1);
});

test('the events list is exactly these ten, date and name only, in this order', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page, '/#events');
  const events = page.locator('#events .event');
  await expect(events).toHaveCount(10);
  const shown = await events.evaluateAll((es) => es.map((e) => [
    e.querySelector('.event-date').textContent.trim(),
    e.querySelector('.event-title').textContent.trim(),
    e.textContent.replace(/\s+/g, ''),
  ]));
  expect(shown.map((s) => [s[0], s[1]])).toEqual([
    ['Q2 2027', '2027 Retreat (Bristol)'],
    ['3 March 2027', 'Quarterly Online Meeting'],
    ['25 November 2026', 'Quarterly Online Meeting'],
    ['11 November 2026', 'Organising Tools Workshop'],
    ['2 September 2026', 'Quarterly Online Meeting'],
    ['18–19 May 2026', '2026 Retreat (Newcastle)'],
    // Three earlier retreats (Ed, 2026-11-30, question 53 a).
    ['18 May 2024', 'Retreat (London)'],
    ['13 October 2023', 'Retreat (Manchester)'],
    ['24 March 2023', 'Retreat (London)'],
    ['24–25 September 2021', 'Retreat (London)'], // Ed, 2026-11-30, question 55 a
  ]);
  // nothing else in each event: no format, place, time or note
  for (const [date, name, all] of shown) expect(all).toBe(`${date}${name}`.replace(/\s+/g, ''));
});

// The not-sent message and the links box are tested in form.spec.js, since Ed
// made the join form a general contact form (2026-11-30, question 56 a).

// Ed, 2026-11-30 (question 60 c): the statement is nine lines, each set to
// the same width by varying size, weight and italic: the name bold, the three
// actions in serif italic, the opening and closing clauses regular. It still
// reads as one sentence. (Replaces the large, centred layout of 2026-11-29.)
const LINES = [
  ['Tech for Good', 'bold'], ['Organisers Network UK', 'bold'],
  // Only these two in italic (Ed, 2026-11-30; was the three actions).
  ['brings together people running', 'regular'], ['tech for good communities', 'italic'],
  ['to share knowledge,', 'regular'], ['strengthen existing networks,', 'regular'], ['and support new ones', 'regular'],
  ['so the movement can have', 'regular'], ['real, lasting impact.', 'italic'],
];
test('the statement is nine lines of one width, in bold, regular and serif italic', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.fonts.load('italic 20px "Instrument Serif"').then(() => document.fonts.ready));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const info = await page.evaluate(() => {
    const q = document.querySelector('#intro blockquote'); const p = q.querySelector('p');
    const box = p.getBoundingClientRect();
    const lines = Array.from(p.querySelectorAll('.ln')).map((l) => {
      const r = document.createRange(); r.selectNodeContents(l); const g = r.getBoundingClientRect(); const s = getComputedStyle(l);
      return { text: l.textContent, left: g.left, width: g.width, weight: s.fontWeight, style: s.fontStyle, family: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), size: parseFloat(s.fontSize) };
    });
    return { box: { left: box.left, width: box.width }, lines, text: p.textContent.replace(/\s+/g, ' ').trim(), align: getComputedStyle(p).textAlign };
  });
  expect(info.text).toBe('Tech for Good Organisers Network UK brings together people running tech for good communities to share knowledge, strengthen existing networks, and support new ones so the movement can have real, lasting impact.');
  expect(info.lines.map((l) => l.text)).toEqual(LINES.map((l) => l[0]));
  info.lines.forEach((l, i) => {
    const voice = LINES[i][1];
    if (voice === 'bold') { expect(l.weight).toBe('700'); expect(l.family).toBe('Outfit'); expect(l.style).toBe('normal'); }
    if (voice === 'regular') { expect(l.weight).toBe('400'); expect(l.family).toBe('Outfit'); expect(l.style).toBe('normal'); }
    if (voice === 'italic') { expect(l.family).toBe('Instrument Serif'); expect(l.style).toBe('italic'); }
    expect(Math.abs(l.left - info.box.left), `${l.text}: left edge`).toBeLessThanOrEqual(2);
    expect(Math.abs(l.width - info.box.width), `${l.text}: width`).toBeLessThanOrEqual(2);
  });
  // left-aligned, not centred, and the sizes really vary
  expect(info.align).not.toBe('center');
  expect(Math.max(...info.lines.map((l) => l.size)) / Math.min(...info.lines.map((l) => l.size))).toBeGreaterThan(1.5);
});

test('the statement still fits its width after the window is resized', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.fonts.load('italic 20px "Instrument Serif"').then(() => document.fonts.ready));
  await page.setViewportSize({ width: 900, height: 800 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const widths = await page.evaluate(() => {
    const p = document.querySelector('#intro blockquote p'); const w = p.getBoundingClientRect().width;
    return Array.from(p.querySelectorAll('.ln')).map((l) => { const r = document.createRange(); r.selectNodeContents(l); return r.getBoundingClientRect().width - w; });
  });
  expect(widths.length).toBe(9);
  for (const d of widths) expect(Math.abs(d)).toBeLessThanOrEqual(2);
});

// Ed, 2026-11-30: "text block should be in the middle, and a bit smaller."
// Since the statement became a tile of the mosaic, it is centred in its tile.
test('the statement block is centred in its tile and at most 32rem wide', async ({ page }) => {
  await openPage(page);
  const g = await page.evaluate(() => {
    const t = document.getElementById('intro'); const ts = getComputedStyle(t); const tr = t.getBoundingClientRect();
    const p = t.querySelector('.lockup').getBoundingClientRect();
    return { left: p.left - (tr.left + parseFloat(ts.paddingLeft)), right: (tr.right - parseFloat(ts.paddingRight)) - p.right, width: p.width };
  });
  expect(Math.abs(g.left - g.right), 'centred').toBeLessThanOrEqual(2);
  expect(g.width).toBeLessThanOrEqual(32 * 16 + 0.5);
});

// Ed, 2026-11-30: "also do something about these letters colliding." For each
// pair of consecutive lines, the lowest ink of the upper line is at least 2 px
// above the highest ink of the lower line. Ink is found by photographing each
// line on its own and scanning for lit pixels, not from the line boxes.
// Photograph each line (and the mark) alone and find its ink, top and bottom,
// in CSS pixels of the page.
async function inkOfStatement(page) {
  await openPage(page);
  await page.evaluate(() => document.fonts.load('italic 20px "Instrument Serif"').then(() => document.fonts.ready));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const box = await page.locator('#intro .statement-inner').evaluate((n) => { const r = n.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
  const clip = { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 20), width: box.width + 20, height: box.height + 60 };
  const parts = await page.locator('#intro .statement-mark, #intro .lockup .ln').count();
  const ink = [];
  for (let i = 0; i < parts; i++) {
    await page.evaluate((k) => {
      document.querySelectorAll('#intro .statement-mark, #intro .lockup .ln').forEach((l, j) => { l.style.visibility = j === k ? '' : 'hidden'; });
      document.querySelectorAll('#collage .tile').forEach((t) => { t.style.visibility = 'hidden'; }); // the photos around it are not ink
    }, i);
    const shot = await page.screenshot({ clip, fullPage: true });
    const rows = await page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let top = -1, bottom = -1;
      for (let y = 0; y < c.height; y++) {
        for (let k = 0; k < c.width; k++) { const o = (y * c.width + k) * 4; if (d[o] + d[o + 1] + d[o + 2] > 300) { if (top < 0) top = y; bottom = y; break; } }
      }
      return { top, bottom, scale: img.width };
    }, shot.toString('base64'));
    const sc = rows.scale / clip.width; // device pixels per CSS pixel
    expect(rows.top, `ink found for part ${i + 1}`).toBeGreaterThanOrEqual(0);
    ink.push({ top: rows.top / sc, bottom: rows.bottom / sc });
  }
  await page.evaluate(() => { document.querySelectorAll('#intro .statement-mark, #intro .lockup .ln, #collage .tile').forEach((l) => { l.style.visibility = ''; }); });
  return ink; // [mark, line 1 ... line 9]
}

test('no letter on one statement line touches a letter on the next', async ({ page }) => {
  const ink = await inkOfStatement(page);
  expect(ink.length).toBe(10);
  const texts = await page.locator('#intro .lockup .ln').allTextContents();
  for (let i = 2; i < ink.length; i++) {
    expect(ink[i].top - ink[i - 1].bottom, `"${texts[i - 2]}" / "${texts[i - 1]}"`).toBeGreaterThanOrEqual(2);
  }
});

// Ed, 2026-11-30 (question 64 b; "Lockup feels uneven"): the visible gaps
// between consecutive lines, and between the mark and the first line, are equal.
test('the gaps between the mark and the lines, and between the lines, are all equal', async ({ page }) => {
  const ink = await inkOfStatement(page);
  const gaps = ink.slice(1).map((p, i) => p.top - ink[i].bottom);
  expect(gaps.length).toBe(9);
  expect(Math.max(...gaps) - Math.min(...gaps), JSON.stringify(gaps.map((g) => +g.toFixed(1)))).toBeLessThanOrEqual(2);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(2);
});

// Ed, 2026-11-30 (question 64 b): the mark is centred over the statement and
// larger: its height is at least 1.4 times the first line's capital height.
test('the mark is centred over the statement and about 1.5 times the first line\'s capitals', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const g = await page.evaluate(() => {
    const m = document.querySelector('#intro .statement-mark').getBoundingClientRect();
    const b = document.querySelector('#intro .lockup').getBoundingClientRect();
    const first = document.querySelector('#intro .lockup .ln'); const s = getComputedStyle(first);
    const c = document.createElement('canvas').getContext('2d'); c.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    return { markMid: m.left + m.width / 2, blockMid: b.left + b.width / 2, markH: m.height, cap: c.measureText('H').actualBoundingBoxAscent };
  });
  expect(Math.abs(g.markMid - g.blockMid)).toBeLessThanOrEqual(2);
  expect(g.markH / g.cap).toBeGreaterThanOrEqual(1.4);
  expect(g.markH / g.cap).toBeLessThanOrEqual(1.7);
});
