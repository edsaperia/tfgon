// Ed's content edits (2026-11-29, question 44 a; CLAUDE.md, "Content edits").
// Expected values are written by hand from the coordinator's list.
const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

test('the intro has no fold button and is always shown', async ({ page }) => {
  await openPage(page);
  const intro = page.locator('#intro');
  await expect(intro).toBeVisible();
  await expect(intro.locator('.fold-toggle')).toHaveCount(0);
  await expect(intro.locator('h2')).toHaveCount(0);
  await expect(intro.locator('blockquote')).toHaveText('Tech for Good Organisers Network UK brings together people running tech for good communities to share knowledge, strengthen existing networks, and support new ones so the movement can have real, lasting impact.');
  // The Tyne Bridge photo moved into the opening collage (Ed, 2026-11-29); collage.spec.js checks it there.
  await expect(intro.locator('img')).toHaveCount(0);
});

test('the events list is exactly these six, date and name only, in this order', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page, '/#events');
  const events = page.locator('#events .event');
  await expect(events).toHaveCount(6);
  const shown = await events.evaluateAll((es) => es.map((e) => [
    e.querySelector('.event-date').textContent.trim(),
    e.querySelector('.event-title').textContent.trim(),
    e.textContent.replace(/\s+/g, ''),
  ]));
  expect(shown.map((s) => [s[0], s[1]])).toEqual([
    ['Q2 2027', '2027 Annual Retreat (Bristol)'],
    ['3 March 2027', 'Quarterly Online Meeting'],
    ['25 November 2026', 'Quarterly Online Meeting'],
    ['10 November 2026', 'Organising Tools Workshop'],
    ['2 September 2026', 'Quarterly Online Meeting'],
    ['18–19 May 2026', '2026 Annual Retreat (Newcastle)'],
  ]);
  // nothing else in each event: no format, place, time or note
  for (const [date, name, all] of shown) expect(all).toBe(`${date}${name}`.replace(/\s+/g, ''));
});

test('the not-sent message offers ed@newspeak.house as an email link', async ({ page }) => {
  await openPage(page, '/#join');
  await page.getByLabel('Your name').fill('Sam Example');
  await page.getByLabel('Email address').fill('sam@example.org');
  await page.getByLabel('Links to tech-for-good events you’ve organised').fill('https://example.org/my-meetup');
  await page.getByRole('button', { name: 'Send application' }).click();
  const status = page.locator('#apply-status');
  await expect(status).toContainText('Your application has not been sent.');
  await expect(status.locator('p').last()).toHaveText('Please email it to ed@newspeak.house instead.');
  await expect(status.getByRole('link', { name: 'ed@newspeak.house' })).toHaveAttribute('href', 'mailto:ed@newspeak.house');
});

test('the links box takes two links on two lines and sends both', async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'window.TFGON_CONFIG = { applicationEndpoint: "/test-endpoint", fallbackEmail: "ed@newspeak.house" };',
  }));
  let sent;
  await page.route('**/test-endpoint', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 201, body: '{}' }); });
  await openPage(page, '/#join');
  await expect(page.getByRole('button', { name: 'Add another link' })).toHaveCount(0);
  await page.getByLabel('Your name').fill('Sam Example');
  await page.getByLabel('Email address').fill('sam@example.org');
  await page.getByLabel('Links to tech-for-good events you’ve organised').fill('https://example.org/one\n\n  https://example.org/two  \n');
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your application has been sent.');
  expect(sent).toEqual({ name: 'Sam Example', email: 'sam@example.org', eventLinks: ['https://example.org/one', 'https://example.org/two'] });
});
