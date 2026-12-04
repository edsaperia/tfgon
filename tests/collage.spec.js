// The opening collage (Ed, 2026-11-29): the four photos, full bleed at the very
// top, with "Tech for Good Organisers Network" set large over them beside the
// mark; no header and no menu; the statement of purpose directly under it; and
// the title in plain white (Ed's choice). Expected values are written by hand.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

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

// The title over the photos is gone: the statement is a tile of the mosaic
// (Ed, 2026-11-30), and layout.spec.js checks it there. The title-style,
// title-contrast, top-left and band tests went with the title.

// Ed, 2026-11-29: the mark is not in a box, and its background is transparent.
test('the mark in the statement tile has no box and a transparent background', async ({ page, request }) => {
  await openPage(page);
  const mark = page.locator('#collage .statement-mark');
  const style = await mark.evaluate((m) => { const s = getComputedStyle(m); return [s.boxShadow, s.borderTopStyle, s.backgroundColor]; });
  expect(style).toEqual(['none', 'none', 'rgba(0, 0, 0, 0)']);
  const svg = await (await request.get(await mark.evaluate((m) => m.src))).text();
  expect(svg).not.toMatch(/<rect\b/);
  expect((svg.match(/<polygon\b/g) || []).length).toBeGreaterThan(20);
});

// Ed, 2026-11-29 (question 48 a): the Tyne Bridge photo zooms into the group,
// inside its own tile, so the front row's trousers are out of frame.
test('the Tyne Bridge photo is zoomed into the group, within its tile', async ({ page }) => {
  await openPage(page);
  const geo = await page.evaluate(() => {
    const img = document.querySelector('.photo-tyne'); const tile = img.parentElement;
    return { scale: new DOMMatrix(getComputedStyle(img).transform).a, clip: getComputedStyle(tile).overflow };
  });
  expect(geo.scale).toBeGreaterThanOrEqual(1.2);
  expect(geo.clip).toBe('hidden');
});
