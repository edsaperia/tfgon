// Ed's second design pass (2026-11-28): a dark page throughout, the directory
// map as a large version of the mark with black circles and desktop leader
// lines, and the old site's three member photos. Expected values are written
// by hand.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

const INK = 'rgb(30, 42, 54)'; // #1E2A36
const BLACK = 'rgb(0, 0, 0)';
const MEMBERS = {
  'tech-for-good-scotland': 'Tech for Good Scotland',
  'tech-for-good-cymru': 'Tech for Good Cymru',
  'tech4good-south-west': 'Tech4Good South West',
  'newspeak-house': 'Newspeak House',
  'techsoup-connect-england': 'TechSoup Connect England',
  'digital-leads-network': 'Digital Leads Network',
  // No longer marked "emerging" (Ed, 2026-11-29: a community in the directory exists).
  'north-west-england': 'North West England',
  'north-east-england': 'North East England',
};
// The two online communities have no circle and no line (Ed, 2026-11-29).
const ONLINE = ['techsoup-connect-england', 'digital-leads-network'];
const ON_MAP = Object.fromEntries(Object.entries(MEMBERS).filter(([id]) => !ONLINE.includes(id)));
const EMERGING = {}; // Ed removed the emerging/member distinction (2026-11-29)
// Ed, 2026-11-30 (question 54 b): every group from the old organising document.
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
// Exactly these seven (Ed, 2026-11-29: the four chosen on 2026-11-28 plus three
// more); the old site's flipchart photo is not used.
const PHOTOS = ['img/members-tyne-bridge.jpg', 'img/members-dinner.jpg', 'img/members-table.jpg', 'img/members-street.jpg', 'img/members-library-gates.jpg', 'img/members-studio-group.jpg', 'img/thirdsectorlab-event.jpg'];

async function openEverything(page) {
  const closed = await page.locator('.fold-toggle[aria-expanded="false"]').evaluateAll((ts) => ts.map((t) => t.getAttribute('aria-controls')));
  for (const id of closed) {
    const toggle = page.locator(`.fold-toggle[aria-controls="${id}"]`);
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
  }
}

const isDesktop = (page) => page.viewportSize().width >= 832; // 52rem

test('the page background is dark throughout', async ({ page }) => {
  await openPage(page);
  await openEverything(page);
  expect(await page.locator('body').evaluate((b) => getComputedStyle(b).backgroundColor)).toBe(INK);
  // No element may paint a light background, except these, which carry ink text on neon yellow.
  const light = await page.locator('body *').evaluateAll((nodes) => nodes.filter((n) => {
    const m = getComputedStyle(n).backgroundColor.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/);
    if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return false;
    const lum = (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
    return lum > 0.5 && !n.matches('.placeholder, .button-primary, .skip-link');
  }).map((n) => `${n.tagName}.${n.className}`));
  expect(light).toEqual([]);
  // and nothing makes the page scroll sideways
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('every current community has exactly one black circle on the logo map, and no past community has one', async ({ page }) => {
  await openPage(page, '/#directory');
  // The map is the mark's low-poly shape, not a coastline.
  await expect(page.locator('#map svg.map-drawing polygon').first()).toBeAttached();
  expect(await page.locator('#map svg.map-drawing polygon').count()).toBeGreaterThan(20);
  await expect(page.locator('#map path.map-land')).toHaveCount(0);

  const circles = page.locator('#map .pin');
  await expect(circles).toHaveCount(Object.keys(ON_MAP).length + Object.keys(EMERGING).length);
  for (const [id, name] of Object.entries(ON_MAP)) {
    const c = page.locator(`#map .pin[data-community="${id}"]`);
    await expect(c, name).toHaveCount(1);
    expect(await c.evaluate((n) => getComputedStyle(n).backgroundColor), name).toBe(BLACK);
  }
  const titles = await circles.evaluateAll((cs) => cs.map((c) => c.title));
  for (const name of PAST) expect(titles).not.toContain(name);
});

// The lines are redrawn on the next animation frame after anything moves;
// wait for that frame (and one more) rather than retrying.
const nextFrames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function expectLinesCorrect(page) {
  await nextFrames(page);
  for (const [id, name] of Object.entries({ ...ON_MAP, ...EMERGING })) {
    const line = page.locator(`.leader-lines line[data-community="${id}"]`);
    await expect(line, name).toHaveCount(1);
    const geo = await page.evaluate((cid) => {
      const layout = document.querySelector('.directory-layout').getBoundingClientRect();
      const l = document.querySelector(`.leader-lines line[data-community="${cid}"]`);
      const pin = document.querySelector(`#map .pin[data-community="${cid}"]`).getBoundingClientRect();
      const head = document.querySelector(`#community-${cid} .fold-toggle`).getBoundingClientRect();
      const n = (a) => Number(l.getAttribute(a));
      return {
        start: [n('x1') + layout.left, n('y1') + layout.top], end: [n('x2') + layout.left, n('y2') + layout.top],
        pin: [pin.left + pin.width / 2, pin.top + pin.height / 2],
        head: { left: head.left, top: head.top, bottom: head.bottom },
      };
    }, id);
    expect(Math.abs(geo.start[0] - geo.pin[0]), `${name}: line starts at its circle (x)`).toBeLessThan(2);
    expect(Math.abs(geo.start[1] - geo.pin[1]), `${name}: line starts at its circle (y)`).toBeLessThan(2);
    expect(Math.abs(geo.end[0] - geo.head.left), `${name}: line ends at its entry's left edge`).toBeLessThan(2);
    expect(geo.end[1], `${name}: line ends beside its entry's heading`).toBeGreaterThanOrEqual(geo.head.top);
    expect(geo.end[1], `${name}: line ends beside its entry's heading`).toBeLessThanOrEqual(geo.head.bottom);
  }
}

test('on desktop each circle has a line to its entry, and on a phone none does', async ({ page }) => {
  await openPage(page, '/#directory');
  await expect(page.locator('.leader-lines'), 'the lines layer exists').toHaveCount(1);
  if (!isDesktop(page)) {
    await expect(page.locator('#map .pin').first()).toBeVisible();
    await expect(page.locator('.leader-lines')).toBeHidden();
    // and the circles still open their entries
    await page.locator('#map .pin[data-community="newspeak-house"]').click();
    await expect(page.locator('#community-newspeak-house-body')).toBeVisible();
    return;
  }
  await expect(page.locator('.leader-lines')).toBeVisible();
  await expectLinesCorrect(page);

  // Still correct after entries unfold and fold, which moves the entries below them.
  // (Several may be open at once: opening South West leaves Scotland open.)
  await page.locator('#map .pin[data-community="tech-for-good-scotland"]').click();
  await expect(page.locator('.leader-lines line[data-community="tech-for-good-scotland"]')).toHaveClass(/is-open/);
  await expectLinesCorrect(page);
  await page.locator('#community-list').getByRole('button', { name: 'Tech4Good South West' }).click();
  await expect(page.locator('.leader-lines line[data-community="tech4good-south-west"]')).toHaveClass(/is-open/);
  await expect(page.locator('.leader-lines line[data-community="tech-for-good-scotland"]')).toHaveClass(/is-open/);
  await expectLinesCorrect(page);
  await page.locator('#community-list').getByRole('button', { name: 'Tech4Good South West' }).click();
  await expectLinesCorrect(page);

  // And after the window is resized.
  await page.setViewportSize({ width: 1000, height: 800 });
  await expectLinesCorrect(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectLinesCorrect(page);
  // Down to phone width: the lines go.
  await page.setViewportSize({ width: 600, height: 800 });
  await expect(page.locator('.leader-lines')).toBeHidden();
});

test('each of the seven member photos loads from the page itself, with alt text and a fixed size', async ({ page, baseURL }) => {
  await openPage(page);
  await openEverything(page);
  // The photos are in the opening collage, above <main> (Ed, 2026-11-29).
  const imgs = page.locator('img[src$=".jpg"]');
  const srcs = await imgs.evaluateAll((is) => is.map((i) => i.getAttribute('src')));
  expect(srcs.sort()).toEqual([...PHOTOS].sort());
  for (const src of PHOTOS) {
    const img = page.locator(`img[src="${src}"]`);
    await img.scrollIntoViewIfNeeded();
    const info = await img.evaluate(async (i) => { await i.decode(); return {
      url: i.currentSrc, alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height'), natural: i.naturalWidth,
    }; });
    expect(new URL(info.url).origin, src).toBe(new URL(baseURL).origin);
    expect(info.natural, src).toBeGreaterThan(0);
    expect((info.alt || '').trim().length, `${src} alt text`).toBeGreaterThan(20);
    expect(Number(info.w), `${src} width`).toBeGreaterThan(0);
    expect(Number(info.h), `${src} height`).toBeGreaterThan(0);
  }
});

// No two leader lines cross (Ed, 2026-11-29, question 43 a), checked
// geometrically from their end points. Narrowed: Ed chose to allow several open
// entries (question 47 b) and accepts that lines may then cross, so this checks
// only the states where it holds: nothing open, and each entry open alone.
function crosses(a, b) {
  const orient = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const [p1, p2, p3, p4] = [a.slice(0, 2), a.slice(2), b.slice(0, 2), b.slice(2)];
  return orient(p1, p2, p3) * orient(p1, p2, p4) < 0 && orient(p3, p4, p1) * orient(p3, p4, p2) < 0;
}

test('on desktop, no two leader lines cross', async ({ page }) => {
  test.skip(!isDesktop(page), 'the lines are desktop only; the phone project checks there are none');
  for (const width of [1280, 1000, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const open of [[], ...Object.keys({ ...ON_MAP, ...EMERGING }).map((id) => [id])]) {
      await page.goto('about:blank'); // a fresh page each round (a hash-only change would not reload)
      await openPage(page, '/#directory');
      for (const id of open) await page.locator(`#map .pin[data-community="${id}"]`).click();
      await nextFrames(page);
      await expect(page.locator('#community-list .community.is-open')).toHaveCount(open.length ? 1 : 0);
      const lines = await page.locator('.leader-lines line').evaluateAll((ls) => ls.map((l) => ({
        id: l.getAttribute('data-community'), seg: ['x1', 'y1', 'x2', 'y2'].map((a) => Number(l.getAttribute(a))),
      })));
      expect(lines.length).toBe(Object.keys(ON_MAP).length + Object.keys(EMERGING).length);
      const crossings = [];
      for (let i = 0; i < lines.length; i++) {
        for (let j = i + 1; j < lines.length; j++) {
          if (crosses(lines[i].seg, lines[j].seg)) crossings.push(`${lines[i].id} × ${lines[j].id}`);
        }
      }
      expect(crossings, `at ${width}px with ${open.join(', ') || 'nothing'} open`).toEqual([]);
    }
  }
});

// Ed, 2026-11-29 (question 47 b): several entries may be open at once.
test('opening entry A and then entry B leaves both open', async ({ page }) => {
  await openPage(page, '/#directory');
  await page.locator('#community-list').getByRole('button', { name: 'Tech for Good Scotland' }).click();
  await page.locator('#community-list').getByRole('button', { name: 'Newspeak House' }).click();
  await expect(page.locator('#community-tech-for-good-scotland-body')).toBeVisible();
  await expect(page.locator('#community-newspeak-house-body')).toBeVisible();
  await expect(page.locator('#community-list .community.is-open')).toHaveCount(2);
});
