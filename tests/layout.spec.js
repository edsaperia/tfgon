// The whole-page layout (Ed, 2026-11-30, question 61 a, and "combine the
// statement and the collage"): the statement is a tile of the opening mosaic;
// below it one column; bigger headings each with the four-colour bar; events
// in one column (Ed, 2026-12-04); a footer with the mark and the name. Written by hand.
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

// Ed, 2026-11-30: "Tyne bridge photo doesn't deserve to be six times larger
// than the others... recompose the collage/statement/logo holistically."
test('on desktop the statement sits in the middle of the mosaic, with photos either side', async ({ page }) => {
  await openPage(page);
  const g = await page.evaluate(() => {
    const r = (n) => n.getBoundingClientRect();
    const s = r(document.getElementById('intro'));
    const tiles = Array.from(document.querySelectorAll('#collage img[src$=".jpg"]')).map((i) => r(i.parentElement));
    return { s: [s.left, s.top, s.right, s.bottom], tiles: tiles.map((t) => [t.left, t.top, t.right, t.bottom]) };
  });
  if (page.viewportSize().width >= 900) {
    const left = g.tiles.filter((t) => t[2] <= g.s[0] + 1 && t[1] < g.s[3]);
    const right = g.tiles.filter((t) => t[0] >= g.s[2] - 1 && t[1] < g.s[3]);
    expect(left.length, 'photos to the left').toBeGreaterThanOrEqual(2);
    expect(right.length, 'photos to the right').toBeGreaterThanOrEqual(2);
  } else {
    for (const t of g.tiles) expect(t[1]).toBeGreaterThanOrEqual(g.s[3] - 1); // phone: every photo below it
  }
});

test('no photo is more than about twice the area of another', async ({ page }) => {
  await openPage(page);
  const areas = await page.locator('#collage img[src$=".jpg"]').evaluateAll((is) => is.map((i) => { const r = i.parentElement.getBoundingClientRect(); return r.width * r.height; }));
  expect(areas.length).toBe(7);
  expect(Math.max(...areas) / Math.min(...areas)).toBeLessThanOrEqual(2.3);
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

// Ed, 2026-12-04: "single column, since dates are in a linear order" (was two
// columns on desktop since 2026-11-30).
test('every event box, upcoming and past, is in one full-width column', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page);
  await page.getByRole('button', { name: 'Past Events', exact: true }).click();
  const g = await page.evaluate(() => {
    const col = document.getElementById('events-upcoming').getBoundingClientRect();
    return { col: [col.left, col.width], boxes: Array.from(document.querySelectorAll('#events .event')).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.width, r.top]; }) };
  });
  expect(g.boxes.length).toBe(10);
  for (const [left, width] of g.boxes) {
    expect(Math.abs(left - g.col[0])).toBeLessThanOrEqual(1);
    expect(Math.abs(width - g.col[1])).toBeLessThanOrEqual(1);
  }
  for (let i = 1; i < g.boxes.length; i++) expect(g.boxes[i][2]).toBeGreaterThan(g.boxes[i - 1][2]); // one above the next
});

test('the footer has the mark and the name, and no "Get in touch" link', async ({ page }) => {
  await openPage(page);
  const f = page.locator('footer.site-footer');
  await expect(f).toHaveCount(1);
  await expect(f.locator('img[src="img/mark-plain.svg"]')).toBeVisible();
  await expect(f).toContainText('Tech for Good Organisers Network');
  // Since 2026-12-04 (Ed) its one link is to the repository (footer.spec.js);
  // this used to expect no link at all.
  await expect(f.getByRole('link', { name: /get in touch/i })).toHaveCount(0);
  await expect(f.locator('a[href^="#"]')).toHaveCount(0);
});

// Ed, 2026-11-30 (question 62 b): the form fills the column; the directory's
// map and list together fill it too, with the map at least as wide as the list.
test('the form and the directory fill the column', async ({ page }) => {
  await openPage(page);
  const g = await page.evaluate(() => {
    const r = (q) => document.querySelector(q).getBoundingClientRect();
    const col = r('#events-upcoming');
    return { col: [col.left, col.right], form: [r('#apply-form').left, r('#apply-form').right], map: r('#map').width, list: r('.directory-list').width, listRight: r('.directory-list').right, mapLeft: r('#map').left };
  });
  expect(Math.abs(g.form[0] - g.col[0])).toBeLessThanOrEqual(1);
  expect(Math.abs(g.form[1] - g.col[1])).toBeLessThanOrEqual(1);
  if (page.viewportSize().width >= 900) {
    expect(Math.abs(g.mapLeft - g.col[0]), 'map on the left edge').toBeLessThanOrEqual(1);
    expect(Math.abs(g.listRight - g.col[1]), 'list to the right edge').toBeLessThanOrEqual(1);
    expect(g.map).toBeGreaterThanOrEqual(g.list);
  }
});

// Ed, 2026-11-30: "Inactive communities tab is a very long narrow list of
// boxes - can we make this into a grid?"
test('opened, the inactive communities are a full-width grid of cards', async ({ page }) => {
  await openPage(page);
  await page.getByRole('button', { name: 'Inactive Communities' }).click();
  const g = await page.evaluate(() => {
    const col = document.querySelector('#events-upcoming').getBoundingClientRect();
    const panel = document.getElementById('past-body').getBoundingClientRect();
    const cards = Array.from(document.querySelectorAll('#past-list .past-item')).map((c) => {
      const r = c.getBoundingClientRect(); const h = c.querySelector('h4').getBoundingClientRect();
      return { top: r.top, left: r.left, height: r.height, inset: h.left - r.left };
    });
    return { col: [col.left, col.width], panel: [panel.left, panel.width], cards };
  });
  expect(g.cards.length).toBe(23);
  expect(Math.abs(g.panel[0] - g.col[0])).toBeLessThanOrEqual(1);
  expect(Math.abs(g.panel[1] - g.col[1])).toBeLessThanOrEqual(1);
  const firstRow = g.cards.filter((c) => Math.abs(c.top - g.cards[0].top) <= 2);
  const insets = g.cards.map((c) => c.inset);
  expect(Math.max(...insets) - Math.min(...insets), 'one text inset').toBeLessThanOrEqual(1);
  if (page.viewportSize().width >= 900) {
    expect(firstRow.length).toBe(3);
    const heights = firstRow.map((c) => c.height);
    expect(Math.max(...heights) - Math.min(...heights), 'a row shares a height').toBeLessThanOrEqual(1);
  } else {
    expect(firstRow.length).toBe(1);
  }
});
