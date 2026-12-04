// Ed, 2026-12-04 (coordinator's brief): an icon at the left of each event box,
// from the designer's place icons (design-v1, design/icons) or the network's
// mark. Expected values are written by hand from the brief.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { openPage } = require('./helpers');

// In the order the page shows them (newest first, as on 29 Nov 2026).
const ICONS = [
  ['2027 Retreat (Bristol)', 'img/icons/bristol.svg'],
  ['Quarterly Online Meeting', 'img/mark-plain.svg'],
  ['Quarterly Online Meeting', 'img/mark-plain.svg'],
  ['Organising Tools Workshop', 'img/mark-plain.svg'],
  ['Quarterly Online Meeting', 'img/mark-plain.svg'],
  ['2026 Retreat (Newcastle)', 'img/icons/newcastle.svg'],
  ['Retreat (London)', 'img/icons/london.svg'],
  ['Retreat (Manchester)', 'img/icons/manchester.svg'],
  ['Retreat (London)', 'img/icons/london.svg'],
  ['Retreat (London)', 'img/icons/newspeak-house.svg'],
];

async function openEvents(page) {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page, '/#events');
  await page.locator('#past-events .fold-toggle').click();
}

test('each event shows its icon, with empty alt text and a fixed size', async ({ page }, info) => {
  await openEvents(page);
  const size = info.project.name === 'phone' ? 40 : 48;
  const shown = await page.locator('#events .event').evaluateAll((es) => es.map((e) => {
    const img = e.querySelector('.event-icon img');
    return [e.querySelector('.event-title').textContent.trim(), img && img.getAttribute('src')];
  }));
  expect(shown).toEqual(ICONS);
  const imgs = page.locator('#events .event-icon img');
  await expect(imgs).toHaveCount(10);
  for (const img of await imgs.all()) {
    await expect(img).toHaveAttribute('alt', '');
    await expect(img).toHaveAttribute('width', '48');
    await expect(img).toHaveAttribute('height', '48');
    const box = await img.boundingBox();
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([size, size]);
  }
  // every image has loaded
  const loaded = await imgs.evaluateAll((is) => Promise.all(is.map((i) => i.decode().then(() => i.naturalWidth > 0, () => false))));
  expect(loaded).toEqual(Array(10).fill(true));
});

test('the icon is at the left of the box, centred against the text', async ({ page }) => {
  await openEvents(page);
  const geo = await page.locator('#events .event').evaluateAll((es) => es.map((e) => {
    const b = e.getBoundingClientRect();
    const i = e.querySelector('.event-icon').getBoundingClientRect();
    const t = e.querySelector('.event-text').getBoundingClientRect();
    return { iconLeft: i.left - b.left, iconRight: i.right, textLeft: t.left, iconMid: (i.top + i.bottom) / 2, textMid: (t.top + t.bottom) / 2 };
  }));
  for (const g of geo) {
    expect(g.iconLeft).toBeLessThan(24);
    expect(g.iconRight).toBeLessThanOrEqual(g.textLeft);
    expect(Math.abs(g.iconMid - g.textMid), JSON.stringify(g)).toBeLessThanOrEqual(1);
  }
});

async function textInsets(page) {
  return page.locator('#events .event').evaluateAll((es) => es.map((e) => Math.round((e.querySelector('.event-date').getBoundingClientRect().left - e.getBoundingClientRect().left) * 10) / 10));
}

test('one text edge across the boxes, with and without an icon', async ({ page }) => {
  await page.route('**/data/events.json', async (route) => {
    const data = await (await route.fetch()).json();
    delete data.events[0].icon; // Bristol, first in the list
    await route.fulfill({ json: data });
  });
  await openEvents(page);
  const first = page.locator('#events .event').first();
  await expect(first.locator('.event-title')).toHaveText('2027 Retreat (Bristol)');
  // its icon space is kept, and empty
  await expect(first.locator('.event-icon')).toHaveCount(1);
  await expect(first.locator('.event-icon img')).toHaveCount(0);
  await expect(page.locator('#events .event-icon img')).toHaveCount(9);
  const insets = await textInsets(page);
  expect(insets.length).toBe(10);
  expect(Math.max(...insets) - Math.min(...insets), JSON.stringify(insets)).toBeLessThanOrEqual(1);
  // the text sits right of the icon space
  const slot = await first.locator('.event-icon').boundingBox();
  const date = await first.locator('.event-date').boundingBox();
  expect(slot.width).toBeGreaterThanOrEqual(40);
  expect(date.x).toBeGreaterThanOrEqual(slot.x + slot.width);
});

test('upcoming events keep their yellow edge', async ({ page }) => {
  await openEvents(page);
  const shadows = await page.locator('#events-upcoming .event').evaluateAll((es) => es.map((e) => getComputedStyle(e).boxShadow));
  expect(shadows.length).toBe(2);
  for (const s of shadows) expect(s).toMatch(/inset/);
});

test('every icon events.json names exists and is served', async ({ request }) => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'data', 'events.json'), 'utf8'));
  const named = [...new Set(data.events.map((e) => e.icon).filter(Boolean))].sort();
  expect(named).toEqual(['bristol', 'logo', 'london', 'manchester', 'newcastle', 'newspeak-house']);
  for (const icon of named) {
    const file = icon === 'logo' ? 'img/mark-plain.svg' : `img/icons/${icon}.svg`;
    expect(fs.existsSync(path.join(__dirname, '..', 'docs', file)), file).toBe(true);
    const res = await request.get(`/${file}`);
    expect(res.status(), file).toBe(200);
    expect(res.headers()['content-type']).toContain('image/svg+xml');
  }
});
