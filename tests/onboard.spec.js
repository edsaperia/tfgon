// Ed, 2026-12-04: techforgoodorganisers.uk/onboard forwards to the onboarding
// checklist. Written by hand from the coordinator's brief. The tests read the
// page's HTML, and never follow the forward to GitHub.
const { test, expect } = require('@playwright/test');

const TARGET = 'https://github.com/edsaperia/tfgon-internal/blob/main/ONBOARDING.md';

test('/onboard/ is served, and forwards at once to the onboarding checklist', async ({ request }) => {
  const res = await request.get('/onboard/');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('text/html');
  const html = await res.text();
  const metas = [...html.matchAll(/<meta\s+http-equiv="refresh"\s+content="([^"]*)"/gi)].map((m) => m[1]);
  expect(metas).toEqual([`0; url=${TARGET}`]);
  expect(html).toMatch(/<meta\s+name="robots"\s+content="noindex">/i);
  expect(html).toContain(`<link rel="canonical" href="${TARGET}">`);
  expect(html).toContain('<title>Onboarding checklist · TFGON</title>');
});

test('/onboard/ shows one line with a link to the checklist, for when the forward does not happen', async ({ page }) => {
  const outside = [];
  // Stay on the page: answer anything leaving the site with 204 No Content,
  // which leaves the browser where it is (an abort would show an error page).
  await page.route((url) => url.origin !== 'http://localhost:4173', (route) => { outside.push(route.request().url()); return route.fulfill({ status: 204 }); });
  await page.goto('/onboard/');
  await expect.poll(() => outside.includes(TARGET), 'the forward was tried').toBe(true);
  await expect(page.locator('body')).toHaveText('Taking you to the onboarding checklist…');
  const links = page.locator('a');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', TARGET);
  await expect(page.locator('script')).toHaveCount(0);
  // the only request leaving the site is the forward itself
  expect([...new Set(outside)].filter((u) => u !== TARGET)).toEqual([]);
});

test('the main page does not link to /onboard', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).not.toMatch(/onboard/i);
});
