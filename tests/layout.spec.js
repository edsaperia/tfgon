// The whole-page layout (Ed, 2026-11-30, question 61 a, and "combine the
// statement and the collage"): the statement is a tile of the opening mosaic;
// below it one column; bigger headings each with the four-colour bar; events
// in two columns on desktop; a footer with the mark and the name. Written by hand.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

const NEON = ['rgb(255, 46, 136)', 'rgb(255, 228, 31)', 'rgb(34, 242, 160)', 'rgb(30, 190, 255)'];
const isDesktop = (page) => page.viewportSize().width >= 900;

test('the statement is a tile of the opening mosaic, with the mark, and the page has one h1', async ({ page }) => {
  await openPage(page);
  await expect(page.locator('#collage #intro .lockup')).toHaveCount(1);
  await expect(page.locator('#collage #intro img[src="img/mark-plain.svg"]')).toBeVisible();
  await expect(page.locator('.collage-title')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Tech for Good Organisers Network');
  await expect(page.locator('main #intro')).toHaveCount(0);
});

test('on desktop the statement sits beside the Tyne Bridge photo; on a phone it comes first', async ({ page }) => {
  await openPage(page);
  const g = await page.evaluate(() => {
    const s = document.getElementById('intro').getBoundingClientRect();
    const t = document.querySelector('.photo-tyne').parentElement.getBoundingClientRect(); // its tile (the photo is zoomed)
    const photos = Array.from(document.querySelectorAll('#collage img[src$=".jpg"]')).map((i) => (i.classList.contains('photo-tyne') ? i.parentElement : i).getBoundingClientRect().top);
    return { s: [s.left, s.top, s.right, s.bottom], t: [t.left, t.top, t.right], firstPhotoTop: Math.min(...photos) };
  });
  if (isDesktop(page)) {
    expect(g.s[0]).toBeLessThan(2); // the left edge of the page
    expect(Math.abs(g.s[1] - g.t[1])).toBeLessThan(2); // same top
    expect(g.t[0]).toBeGreaterThanOrEqual(g.s[2] - 1); // to its right
  } else {
    expect(g.firstPhotoTop).toBeGreaterThanOrEqual(g.s[3] - 1); // every photo below it
  }
});

test('below the mosaic, every section shares one centred column and one left edge', async ({ page }) => {
  await openPage(page);
  const cols = await page.evaluate(() => ['#events', '#directory', '#join', '.site-footer'].map((q) => {
    const n = document.querySelector(q); const r = n.getBoundingClientRect(); const s = getComputedStyle(n);
    return { q, left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight), headLeft: (n.querySelector('h2') || n).getBoundingClientRect().left };
  }));
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  const rem = 16;
  for (const c of cols) {
    expect(Math.abs(c.left - cols[0].left), c.q).toBeLessThanOrEqual(1);
    expect(Math.abs(c.right - cols[0].right), c.q).toBeLessThanOrEqual(1);
  }
  expect(Math.abs(cols[0].left - (vw - cols[0].right)), 'centred').toBeLessThanOrEqual(2);
  expect(cols[0].right - cols[0].left).toBeLessThanOrEqual(52 * rem + 1);
  // the form's left edge is the column's too
  const formLeft = await page.locator('#apply-form').evaluate((f) => f.getBoundingClientRect().left);
  expect(Math.abs(formLeft - cols[0].left)).toBeLessThanOrEqual(1);
});

for (const id of ['events', 'directory', 'join']) {
  test(`the ${id} heading is large, with the four-colour bar above it and no grey rule`, async ({ page }) => {
    await openPage(page);
    const h = await page.locator(`#${id}`).evaluate((s) => {
      const head = s.querySelector('h2'); const bar = getComputedStyle(s, '::before');
      return { size: parseFloat(getComputedStyle(head).fontSize), bar: bar.backgroundImage, barH: parseFloat(bar.height), border: getComputedStyle(s).borderBottomStyle };
    });
    expect(h.size).toBeGreaterThanOrEqual(isDesktop(page) ? 32 : 28);
    for (const c of NEON) expect(h.bar).toContain(c);
    expect(h.barH).toBeGreaterThan(0);
    expect(h.border).toBe('none');
  });
}

test('on desktop the upcoming events sit in two columns', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page);
  const rects = await page.locator('#events-upcoming .event').evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top]; }));
  expect(rects.length).toBe(2);
  if (isDesktop(page)) expect(Math.abs(rects[0][1] - rects[1][1])).toBeLessThan(2); // side by side
  else expect(rects[1][1]).toBeGreaterThan(rects[0][1]); // stacked
});

test('the footer has the mark and the name, and no "Get in touch" link', async ({ page }) => {
  await openPage(page);
  const f = page.locator('footer.site-footer');
  await expect(f).toHaveCount(1);
  await expect(f.locator('img[src="img/mark-plain.svg"]')).toBeVisible();
  await expect(f).toContainText('Tech for Good Organisers Network');
  await expect(f.locator('a')).toHaveCount(0);
});
