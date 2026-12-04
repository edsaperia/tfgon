// Ed, 2026-12-04: "add a link in the footer of the website to the tfgon repo."
// Wording and placement from the coordinator's brief. Written by hand.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { openPage } = require('./helpers');

const isDesktop = (page) => page.viewportSize().width >= 900;

test('the footer links to the repository, as plain underlined blue text', async ({ page }) => {
  await openPage(page);
  const links = page.locator('.site-footer a');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveText('Source on GitHub');
  await expect(links).toHaveAttribute('href', 'https://github.com/edsaperia/tfgon');
  // text only: no image or icon inside it
  await expect(links.locator('img, svg, i')).toHaveCount(0);
  const style = await links.evaluate((a) => { const s = getComputedStyle(a); return [s.color, s.textDecorationLine]; });
  expect(style).toEqual(['rgb(30, 190, 255)', 'underline']);
});

test('the repository link sits right of the name on desktop, below it on a phone', async ({ page }) => {
  await openPage(page);
  const name = await page.locator('.footer-name').boundingBox();
  const link = await page.locator('.site-footer a').boundingBox();
  if (isDesktop(page)) {
    expect(link.x).toBeGreaterThanOrEqual(name.x + name.width);
    expect(Math.abs((link.y + link.height / 2) - (name.y + name.height / 2))).toBeLessThanOrEqual(3);
  } else {
    expect(link.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
    expect(Math.abs(link.x - name.x)).toBeLessThanOrEqual(1); // under the name, on its left edge
  }
  // nothing runs off the page
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  expect(link.x + link.width).toBeLessThanOrEqual(vw);
});

test('the repository link passes the contrast check (axe)', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page }).include('.site-footer').withRules(['color-contrast']).analyze();
  // the link itself was among the elements checked
  const checked = results.passes.flatMap((r) => r.nodes.map((n) => n.html));
  expect(checked.some((h) => h.startsWith('<a ')), JSON.stringify(checked)).toBe(true);
  expect(results.violations).toEqual([]);
});
