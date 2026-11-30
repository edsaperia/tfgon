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
  // The Tyne Bridge photo moved into the opening collage (Ed, 2026-11-29); collage.spec.js checks it there.
  await expect(intro.locator('img')).toHaveCount(0);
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

test('the not-sent message offers ed@newspeak.house as an email link', async ({ page }) => {
  await openPage(page, '/#join');
  await page.getByLabel('Your name').fill('Sam Example');
  await page.getByLabel('Email address').fill('sam@example.org');
  await page.getByLabel('Links to tech-for-good events you’ve organised').fill('https://example.org/my-meetup');
  await page.getByRole('button', { name: 'Send application' }).click();
  const status = page.locator('#apply-status');
  await expect(status).toContainText('Your application has not been sent.');
  await expect(status.locator('p').last()).toHaveText('Please email it to ed@newspeak.house instead.');
  await expect(status.getByRole('link', { name: 'ed@newspeak.house' })).toHaveAttribute('href', 'mailto:ed@newspeak.house');
});

test('the links box takes two links on two lines and sends both', async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'window.TFGON_CONFIG = { applicationEndpoint: "/test-endpoint", fallbackEmail: "ed@newspeak.house" };',
  }));
  let sent;
  await page.route('**/test-endpoint', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 201, body: '{}' }); });
  await openPage(page, '/#join');
  await expect(page.getByRole('button', { name: 'Add another link' })).toHaveCount(0);
  await page.getByLabel('Your name').fill('Sam Example');
  await page.getByLabel('Email address').fill('sam@example.org');
  await page.getByLabel('Links to tech-for-good events you’ve organised').fill('https://example.org/one\n\n  https://example.org/two  \n');
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your application has been sent.');
  expect(sent).toEqual({ name: 'Sam Example', email: 'sam@example.org', eventLinks: ['https://example.org/one', 'https://example.org/two'] });
});

// Ed, 2026-11-30 (question 60 c): the statement is nine lines, each set to
// the same width by varying size, weight and italic: the name bold, the three
// actions in serif italic, the opening and closing clauses regular. It still
// reads as one sentence. (Replaces the large, centred layout of 2026-11-29.)
const LINES = [
  ['Tech for Good', 'bold'], ['Organisers Network UK', 'bold'],
  ['brings together people running', 'regular'], ['tech for good communities', 'regular'],
  ['to share knowledge,', 'italic'], ['strengthen existing networks,', 'italic'], ['and support new ones', 'italic'],
  ['so the movement can have', 'regular'], ['real, lasting impact.', 'regular'],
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
test('the statement block is centred in the page and at most 32rem wide', async ({ page }) => {
  await openPage(page);
  const g = await page.evaluate(() => {
    const p = document.querySelector('#intro .lockup').getBoundingClientRect();
    const m = document.querySelector('main'); const ms = getComputedStyle(m); const mr = m.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { left: p.left - (mr.left + parseFloat(ms.paddingLeft)), right: (mr.right - parseFloat(ms.paddingRight)) - p.right, width: p.width, rem };
  });
  expect(Math.abs(g.left - g.right), 'centred').toBeLessThanOrEqual(2);
  expect(g.width).toBeLessThanOrEqual(32 * g.rem + 0.5);
});

// Ed, 2026-11-30: "also do something about these letters colliding." For each
// pair of consecutive lines, the lowest ink of the upper line is at least 2 px
// above the highest ink of the lower line. Ink is found by photographing each
// line on its own and scanning for lit pixels, not from the line boxes.
test('no letter on one statement line touches a letter on the next', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.fonts.load('italic 20px "Instrument Serif"').then(() => document.fonts.ready));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // page coordinates, photographed from a full-page screenshot
  const box = await page.locator('#intro .lockup').evaluate((n) => { const r = n.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
  const clip = { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 40), width: box.width + 20, height: box.height + 80 };
  const n = await page.locator('#intro .lockup .ln').count();
  expect(n).toBe(9);
  const ink = [];
  for (let i = 0; i < n; i++) {
    await page.evaluate((k) => document.querySelectorAll('#intro .lockup .ln').forEach((l, j) => { l.style.visibility = j === k ? '' : 'hidden'; }), i);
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
    const s = rows.scale / clip.width; // device pixels per CSS pixel
    expect(rows.top, `ink found for line ${i + 1}`).toBeGreaterThanOrEqual(0);
    ink.push({ top: rows.top / s, bottom: rows.bottom / s });
  }
  await page.evaluate(() => document.querySelectorAll('#intro .lockup .ln').forEach((l) => { l.style.visibility = ''; }));
  const texts = await page.locator('#intro .lockup .ln').allTextContents();
  for (let i = 1; i < n; i++) {
    expect(ink[i].top - ink[i - 1].bottom, `"${texts[i - 1]}" / "${texts[i]}"`).toBeGreaterThanOrEqual(2);
  }
});
