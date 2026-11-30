const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

// Written by hand (Ed, 2026-11-29): the page's order and what folds.
// Upcoming Events, Directory and Join are always open, with no fold button.
// The only folds left are Past Events, each directory entry, and the list of
// communities that helped build the network. (Ed changed the folding: these
// sections used to fold.)
const SECTIONS = [
  { id: 'events', heading: 'Upcoming Events' },
  { id: 'directory', heading: 'Directory' },
  { id: 'join', heading: 'Get in touch / Apply to join' },
];

test('the statement, then Upcoming Events, then Directory, then Join', async ({ page }) => {
  await openPage(page);
  const ids = await page.locator('main > section').evaluateAll((s) => s.map((n) => n.id));
  expect(ids).toEqual(['intro', 'events', 'directory', 'join']);
});

for (const section of SECTIONS) {
  test(`the ${section.id} section is always open, with no fold button`, async ({ page }) => {
    await openPage(page);
    const heading = page.locator(`#${section.id} > h2`);
    await expect(heading).toHaveText(section.heading);
    await expect(heading.locator('button')).toHaveCount(0);
    await expect(page.getByRole('button', { name: section.heading, exact: true })).toHaveCount(0);
    // its content shows on load
    const content = page.locator(`#${section.id} > :not(h2)`).first();
    await expect(content).toBeVisible();
  });

  test(`a #${section.id} link scrolls to the ${section.id} section`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // jump, rather than scroll smoothly
    await openPage(page, `/#${section.id}`);
    const at = await page.locator(`#${section.id}`).evaluate((n) => ({
      top: n.getBoundingClientRect().top,
      // the last section cannot reach the top: the page has run out
      atBottom: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
    }));
    expect(at.top).toBeGreaterThan(-2);
    expect(Math.abs(at.top) < 2 || (at.atBottom && at.top < page.viewportSize().height / 2), JSON.stringify(at)).toBe(true);
  });
}

test('Past Events is folded on load and opens on click', async ({ page }) => {
  await openPage(page);
  const toggle = page.getByRole('button', { name: 'Past Events', exact: true });
  const body = page.locator('#events-past');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(body).toBeVisible();
  // and closes again from the keyboard
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toBeHidden();
});

test('a #past-events link opens Past Events', async ({ page }) => {
  await openPage(page, '/#past-events');
  await expect(page.getByRole('button', { name: 'Past Events', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#events-past')).toBeVisible();
});

test('the communities that helped build the network are folded on load', async ({ page }) => {
  await openPage(page);
  await expect(page.getByRole('button', { name: 'Communities that helped build the network' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#past-list')).toBeHidden();
});

test('the only folds are Past Events, the directory entries and the past communities', async ({ page }) => {
  await openPage(page);
  const folds = await page.locator('.fold-toggle').evaluateAll((ts) => ts.map((t) => t.closest('.community') ? 'community' : t.querySelector('.fold-label').textContent.trim()));
  expect(folds.filter((f) => f !== 'community')).toEqual(['Past Events', 'Communities that helped build the network']);
  expect(folds.filter((f) => f === 'community').length).toBe(8);
});

// Ed, 2026-11-29: the two folds (Past Events; the past communities) are
// buttons as wide as the boxes in their list, with the chevron on the left, a count
// from the data, no rule above, each under the list it belongs to.
const MORE = [
  { name: 'Past Events', section: '#past-events', list: '#events-past', count: 8, under: '#events-upcoming' },
  { name: 'Communities that helped build the network', section: '.past', list: '#past-list', count: 23, under: '#community-list' }, // 23 since Ed added the old organising doc's groups (2026-11-30)
];
for (const fold of MORE) {
  test(`the "${fold.name}" fold is as wide as its list, chevron on the left, with no count`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
    await openPage(page);
    const toggle = page.locator(`${fold.section} .fold-toggle`);
    // Ed, 2026-11-30: no count on either fold (was: the label followed by its count).
    await expect(toggle).toHaveAccessibleName(fold.name);
    await expect(toggle.locator('.fold-count')).toHaveCount(0);
    const geo = await toggle.evaluate((t) => {
      const box = (n) => n.getBoundingClientRect();
      const s = getComputedStyle(t);
      const parts = ['.fold-chevron', '.fold-label'].map((q) => box(t.querySelector(q)));
      return {
        button: box(t), parts, gap: parseFloat(s.columnGap) || 0,
        padding: parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth),
        ruleAbove: getComputedStyle(t.closest('.past-events, .past')).borderTopStyle,
        afterContent: getComputedStyle(t, '::after').content,
      };
    });
    const [chevron, label] = geo.parts;
    expect(chevron.right, 'the chevron is left of the words').toBeLessThanOrEqual(label.left);
    // Ed, 2026-11-29: the same width as the boxes in its list (was: no wider than its contents).
    const box = await page.locator(`${fold.under} > li`).first().boundingBox();
    expect(Math.abs(geo.button.width - box.width), 'as wide as the boxes in its list').toBeLessThanOrEqual(1);
    expect(geo.ruleAbove).toBe('none');
    expect(['none', 'normal']).toContain(geo.afterContent); // no + at the far right
    // under the list it belongs to, aligned with that list's left edge
    const under = await page.locator(fold.under).boundingBox();
    expect(Math.abs(geo.button.x - under.x)).toBeLessThan(2);
    expect(geo.button.y).toBeGreaterThanOrEqual(under.y + under.height - 1);
    // and opening it shows the right number of items, from the data
    await toggle.click();
    await expect(page.locator(`${fold.list} > li`)).toHaveCount(fold.count);
  });
}

// Ed, 2026-11-29: the form has no background panel or coloured top border,
// and is centred at desktop width; on a phone it fills the gutters.
test('the application form sits on the page, centred on desktop, full width on a phone', async ({ page }) => {
  await openPage(page);
  const geo = await page.evaluate(() => {
    const f = document.getElementById('apply-form'); const s = getComputedStyle(f);
    const wrap = document.querySelector('main'); const ws = getComputedStyle(wrap);
    const w = wrap.getBoundingClientRect(); const r = f.getBoundingClientRect();
    return { bg: s.backgroundColor, image: s.backgroundImage, borderTop: s.borderTopStyle,
      left: r.left - (w.left + parseFloat(ws.paddingLeft)), right: (w.right - parseFloat(ws.paddingRight)) - r.right, width: r.width, inner: w.width - parseFloat(ws.paddingLeft) - parseFloat(ws.paddingRight) };
  });
  expect(geo.bg).toBe('rgba(0, 0, 0, 0)');
  expect(geo.image).toBe('none');
  expect(geo.borderTop).toBe('none');
  if (page.viewportSize().width >= 900) {
    expect(Math.abs(geo.left - geo.right), 'centred').toBeLessThan(2);
    expect(geo.left).toBeGreaterThan(50);
  } else {
    expect(Math.abs(geo.width - geo.inner), 'full width within the gutters').toBeLessThan(2);
  }
});

function lum(rgb) {
  const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
test('the form fields\' borders contrast 3:1 with the page', async ({ page }) => {
  await openPage(page);
  const colours = await page.evaluate(() => ({
    page: getComputedStyle(document.body).backgroundColor,
    borders: Array.from(document.querySelectorAll('#apply-form input[type="text"]:not([tabindex="-1"]), #apply-form input[type="email"], #apply-form textarea')).map((n) => getComputedStyle(n).borderTopColor),
  }));
  expect(colours.borders.length).toBe(4); // name, email, message, links (Ed added the message, 2026-11-30)
  for (const b of colours.borders) {
    const [x, y] = [lum(b), lum(colours.page)].sort((p, q) => q - p);
    expect((x + 0.05) / (y + 0.05)).toBeGreaterThanOrEqual(3);
  }
});
