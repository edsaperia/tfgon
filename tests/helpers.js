// Open the page and wait until its data has been drawn.
// Tests never reach the live intake function: any request to it is blocked
// here. A test that wants a reply from it routes the address itself, after
// openPage (Playwright tries the most recently added route first).
const LIVE_ENDPOINT = 'https://faas-lon1-917a94a7.doserverless.co/api/v1/web/fn-6f28b431-0d0b-4c02-bf43-4944d302ae1e/intake/submit';
async function openPage(page, path = '/') {
  await page.route('**/*.doserverless.co/**', (route) => route.abort());
  await page.goto(path);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
}
module.exports = { openPage, LIVE_ENDPOINT };
