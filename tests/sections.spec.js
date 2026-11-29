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
  { id: 'join', heading: 'Join the network' },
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
  const folds = await page.locator('.fold-toggle').evaluateAll((ts) => ts.map((t) => t.closest('.community') ? 'community' : t.textContent.trim()));
  expect(folds.filter((f) => f !== 'community')).toEqual(['Past Events', 'Communities that helped build the network']);
  expect(folds.filter((f) => f === 'community').length).toBe(8);
});
