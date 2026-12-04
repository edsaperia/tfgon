const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { openPage } = require('./helpers');

// Written by hand, not read from the data file, so a missing or stray
// community in the file fails these tests.
const ON_MAP = [
  'Tech for Good Scotland',
  'Tech for Good Cymru',
  'Tech4Good South West',
  'Newspeak House',
  'TechSoup Connect England',
  'Digital Leads Network',
  'North West England',
  'North East England',
];
// The two online communities have no circle on the map and are listed last
// (Ed, 2026-11-29: the "Online and UK-wide" box is removed).
const ONLINE = ['TechSoup Connect England', 'Digital Leads Network'];
const WITH_CIRCLE = ON_MAP.filter((n) => !ONLINE.includes(n));
const PAST = [
  // Every group from the old organising document (Ed, 2026-11-30, question 54 b),
  // in alphabetical order (the coordinator's call). Written by hand.
  'Charity Digital',
  'CiviCRM North East',
  'Climate Action Tech',
  'Covid Tech Support',
  'DataKind UK',
  'Digital Brighton & Hove',
  'Digital for Good',
  'g0v.london',
  'Green Tech South West',
  'Karakoram',
  'NCVO (digital, data and technology team)',
  'NetSquared Exeter',
  'NetSquared Midlands',
  'Radical Engineers',
  'Social Tech North East',
  'Tech for Good Brighton',
  'Tech for Good Leeds',
  'Tech for Good Live',
  'Tech for Good London / Global',
  'Tech for Good Oxford',
  'Technology Volunteers',
  'This Is Our Brum / Birmingham Tech Week',
  'UK Democracy Network',
];

const data = JSON.parse(readFileSync(path.join(__dirname, '..', 'docs', 'data', 'communities.json'), 'utf8'));

test('the data file holds exactly the expected current and past communities', () => {
  const current = data.communities.filter((c) => c.status !== 'past').map((c) => c.name);
  const past = data.communities.filter((c) => c.status === 'past').map((c) => c.name);
  expect(current.sort()).toEqual([...ON_MAP].sort());
  expect(past.sort()).toEqual([...PAST].sort());
});

test('no organiser has an email address or photo yet (consent not given)', () => {
  for (const c of data.communities) {
    for (const o of c.organisers) {
      expect(o.email, `${o.name}'s email`).toBe('');
      expect(o.photo, `${o.name}'s photo`).toBe('');
    }
  }
});

test('every current community has one entry; each with a map location has exactly one pin', async ({ page }) => {
  await openPage(page, '/#directory');
  await expect(page.locator('.pin')).toHaveCount(WITH_CIRCLE.length);
  await expect(page.locator('#community-list > .community')).toHaveCount(ON_MAP.length);
  for (const name of ON_MAP) {
    await expect(page.locator('#community-list .community-name').getByText(name, { exact: true })).toHaveCount(1);
  }
  for (const name of WITH_CIRCLE) {
    await expect(page.locator('.pin').filter({ has: page.locator(`xpath=self::*[@title=${JSON.stringify(name)}]`) })).toHaveCount(1);
  }
});

test('the two online communities have no pin and are listed last', async ({ page }) => {
  await openPage(page, '/#directory');
  const titles = await page.locator('.pin').evaluateAll((pins) => pins.map((p) => p.title));
  for (const name of ONLINE) expect(titles).not.toContain(name);
  await expect(page.locator('#map-online')).toHaveCount(0);
  const names = await page.locator('#community-list .community-name').allTextContents();
  expect(names.slice(-2).sort()).toEqual([...ONLINE].sort());
  // and their region still says online
  await page.locator('#community-list').getByRole('button', { name: 'Digital Leads Network' }).click();
  await expect(page.locator('#community-digital-leads-network-body')).toContainText('UK-wide (online)');
});

test('no past community has a pin, and each is in the folded list', async ({ page }) => {
  await openPage(page, '/#directory');
  const titles = await page.locator('.pin').evaluateAll((pins) => pins.map((p) => p.title));
  for (const name of PAST) expect(titles).not.toContain(name);
  const pastBody = page.locator('#past-body');
  await expect(pastBody).toBeHidden();
  await page.getByRole('button', { name: 'Inactive Communities' }).click();
  await expect(pastBody).toBeVisible();
  await expect(page.locator('#past-list .past-item h4')).toHaveText(PAST);
});

for (const name of WITH_CIRCLE) {
  test(`clicking the pin for ${name} opens its entry`, async ({ page }) => {
    await openPage(page, '/#directory');
    const pin = page.locator(`.pin[title=${JSON.stringify(name)}]`);
    await pin.click();
    const entry = page.locator('#community-list > .community').filter({ has: page.locator('.community-name').getByText(name, { exact: true }) });
    await expect(entry.locator('.fold-toggle')).toHaveAttribute('aria-expanded', 'true');
    await expect(entry.locator('.fold-body')).toBeVisible();
    await expect(entry.locator('.fold-toggle')).toBeFocused();
    await expect(pin).toHaveAttribute('aria-expanded', 'true');
    // Only that entry is open.
    await expect(page.locator('#community-list .fold-toggle[aria-expanded="true"]')).toHaveCount(1);
  });
}

test('clicking a name in the list opens that entry', async ({ page }) => {
  await openPage(page, '/#directory');
  await page.locator('#community-list').getByRole('button', { name: 'Newspeak House' }).click();
  const body = page.locator('#community-newspeak-house-body');
  await expect(body).toBeVisible();
  await expect(body).toContainText('Edward Saperia');
  // The events link is no longer shown (Ed removed it); the website is.
  await expect(body.getByRole('link', { name: 'newspeak.house' })).toHaveAttribute('href', 'https://newspeak.house');
  await expect(body.getByRole('link', { name: 'newspeak.house/events' })).toHaveCount(0);
});

// Ed, 2026-11-29: no "member community" / "emerging group" distinction. A
// community in the directory exists; nothing marks some as emerging.
test('no community is marked as emerging, and there is no legend', async ({ page }) => {
  await openPage(page, '/#directory');
  await expect(page.locator('#directory')).not.toContainText(/emerging/i);
  await expect(page.locator('.legend, .community-tag')).toHaveCount(0);
  const circles = await page.locator('#map .pin').evaluateAll((ps) => ps.map((p) => {
    const s = getComputedStyle(p); return [p.title, s.backgroundColor, s.borderTopStyle, p.getAttribute('aria-label')];
  }));
  expect(circles.length).toBe(WITH_CIRCLE.length);
  for (const [name, bg, border, label] of circles) {
    expect(bg, name).toBe('rgb(0, 0, 0)');
    expect(border, name).not.toBe('dashed');
    expect(label, name).not.toMatch(/emerging/i);
  }
});

// Ed, 2026-11-29: one organiser is labelled "Organiser", with the name as plain
// text and no list; two or more are "Organisers", as a list.
test('one organiser reads "Organiser" with no list; two read "Organisers" as a list', async ({ page }) => {
  await openPage(page, '/#directory');
  const scotland = page.locator('#community-tech-for-good-scotland-body');
  await expect(scotland.locator('dt')).toContainText(['Organiser']);
  await expect(scotland.locator('dt', { hasText: /^Organisers$/ })).toHaveCount(0);
  await expect(scotland.locator('dt:text-is("Organiser") + dd')).toHaveText('Ross McCulloch');
  await expect(scotland.locator('li')).toHaveCount(0);
  const southWest = page.locator('#community-tech4good-south-west-body');
  await expect(southWest.locator('dt:text-is("Organisers") + dd li')).toHaveText(['Annie Legge', 'Ed Howarth']);
});

// Ed, 2026-11-29: the directory entries have the folds' chevron on the left
// (no + at the far right), and in each list the first letter of every box's
// main text sits on one vertical line.
test('each directory entry has a chevron left of its name, which turns when opened, and no +', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the chevron turns at once, not over 0.15s
  await openPage(page, '/#directory');
  const entries = page.locator('#community-list .community');
  const n = await entries.count();
  expect(n).toBe(8);
  for (let i = 0; i < n; i++) {
    const toggle = entries.nth(i).locator('.fold-toggle');
    const read = () => toggle.evaluate((t) => ({
      chevron: t.querySelector('.fold-chevron').getBoundingClientRect().right,
      name: t.querySelector('.community-name').getBoundingClientRect().left,
      after: getComputedStyle(t, '::after').content,
      turn: getComputedStyle(t.querySelector('.fold-chevron'), '::before').transform,
    }));
    const closed = await read();
    expect(closed.chevron).toBeLessThanOrEqual(closed.name);
    expect(['none', 'normal']).toContain(closed.after);
    await toggle.click();
    const open = await read();
    expect(open.turn).not.toBe(closed.turn);
  }
});

async function leftEdges(page, selectors) {
  return page.evaluate((sels) => sels.flatMap((s) => Array.from(document.querySelectorAll(s)).map((n) => [s, Math.round(n.getBoundingClientRect().left * 10) / 10])), selectors);
}
test('one left text edge in the events list and in the directory column', async ({ page }) => {
  await openPage(page);
  await page.locator('#past-events .fold-toggle').click();
  await page.locator('.past .fold-toggle').click();
  await page.locator('#community-list').getByRole('button', { name: /Tech4Good South West/ }).click();
  // The edge is measured from each box's own left side. Since 2026-12-04 (Ed,
  // event icons) the events' text sits right of an icon, so the Past Events
  // fold label is no longer in this group (it was).
  const inset = await page.evaluate(() => Array.from(document.querySelectorAll('.event .event-date')).map((n) => {
    const box = n.closest('.event, .fold-toggle').getBoundingClientRect(); return Math.round((n.getBoundingClientRect().left - box.left) * 10) / 10;
  }));
  expect(inset.length).toBeGreaterThan(5);
  expect(Math.max(...inset) - Math.min(...inset), JSON.stringify(inset)).toBeLessThanOrEqual(1);
  for (const group of [
    // the inactive communities' cards are a full-width grid since 2026-11-30 (Ed); layout.spec.js checks them
    ['#community-list .community-name', '.past .fold-label'],
  ]) {
    const edges = await leftEdges(page, group);
    expect(edges.length).toBeGreaterThan(5);
    const xs = edges.map((e) => e[1]);
    expect(Math.max(...xs) - Math.min(...xs), JSON.stringify(edges)).toBeLessThanOrEqual(1);
  }
});

// Ed, 2026-11-30: "These circles aren't necessary here." No circle in any
// directory list row; the circles stay on the map.
test('no circle in the directory list rows; the circles stay on the map', async ({ page }) => {
  await openPage(page, '/#directory');
  await expect(page.locator('#community-list .community-dot')).toHaveCount(0);
  const roundThings = await page.locator('#community-list .fold-toggle *').evaluateAll((ns) => ns.filter((n) => {
    const s = getComputedStyle(n); return s.borderRadius === '50%' && parseFloat(s.width) > 4;
  }).length);
  expect(roundThings).toBe(0);
  await expect(page.locator('#map .pin')).toHaveCount(6);
});

// Ed, 2026-11-30 (question 54 b): corrections from the old organising document,
// and an entry with no named organiser has no organiser line.
test('the past communities carry the corrected names and organisers', async ({ page }) => {
  await openPage(page, '/#directory');
  await page.getByRole('button', { name: 'Inactive Communities' }).click();
  const meta = (name) => page.locator('#past-list .past-item', { has: page.locator('h4', { hasText: name }) }).locator('.past-meta');
  await expect(meta('NetSquared Exeter')).toHaveText('Exeter · Organisers: Michael McAndrew and Rebecca Tregenna');
  await expect(meta('Tech for Good Oxford')).toHaveText('Oxford · Organisers: Chris Ashworth and Chris Thorpe');
  await expect(meta('Tech for Good London / Global')).toHaveText('London · Organisers: Dama Sathianathan and Ellie Hale');
  await expect(meta('Tech for Good Brighton')).toHaveText('Brighton · Organisers: David Scurr and Ellie Hale');
  await expect(meta('Tech for Good Leeds')).toHaveText('Leeds · Organiser: Clara');
  await expect(meta('g0v.london')).toHaveText('London');
  await expect(page.locator('#past-list')).not.toContainText('Tech for Good Exeter');
  await expect(page.locator('#past-list')).not.toContainText('Micheal');
  // no email address anywhere in the past list
  await expect(page.locator('#past-list')).not.toContainText('@');
});
