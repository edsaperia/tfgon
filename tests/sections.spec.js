const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

// Written by hand: the three folding sections, in order. The intro no longer
// folds (Ed removed its heading, 2026-11-29); content-edits.spec.js tests it.
const SECTIONS = [
  { id: 'events', heading: 'TFGON events', openAtStart: false },
  { id: 'join', heading: 'Join the network', openAtStart: false },
  { id: 'directory', heading: 'Directory', openAtStart: false },
];

test('the intro and the three folding sections are on the page, in order', async ({ page }) => {
  await openPage(page);
  const ids = await page.locator('main > section').evaluateAll((s) => s.map((n) => n.id));
  expect(ids).toEqual(['intro', ...SECTIONS.map((s) => s.id)]);
});

for (const section of SECTIONS) {
  test(`the ${section.id} section folds and unfolds`, async ({ page }) => {
    await openPage(page);
    const toggle = page.getByRole('button', { name: section.heading, exact: true });
    const body = page.locator(`#${section.id}-body`);

    await expect(toggle).toHaveAttribute('aria-expanded', String(section.openAtStart));
    await (section.openAtStart ? expect(body).toBeVisible() : expect(body).toBeHidden());

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', String(!section.openAtStart));
    await (section.openAtStart ? expect(body).toBeHidden() : expect(body).toBeVisible());

    // and back again, this time from the keyboard
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', String(section.openAtStart));
    await (section.openAtStart ? expect(body).toBeVisible() : expect(body).toBeHidden());
  });

  test(`a #${section.id} link opens the ${section.id} section`, async ({ page }) => {
    await openPage(page, `/#${section.id}`);
    await expect(page.getByRole('button', { name: section.heading, exact: true })).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(`#${section.id}-body`)).toBeVisible();
  });
}

// "A link within the page opens a closed section" is removed: Ed removed the
// header and menu (2026-11-29), and with them the page's last in-page links to
// the sections. The #events, #join and #directory links above still open
// their sections, and the code that handles in-page links stays for any added later.
