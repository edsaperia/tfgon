const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

// The join form became a general contact form with a join toggle (Ed,
// 2026-11-30, question 56 a). Expected values are written by hand.
const FALLBACK = 'ed@newspeak.house'; // Ed's choice (2026-11-29)
const HEADING = 'Get in touch / Apply to join';
const LINKS = 'Links to tech-for-good events you’ve organised';
const JOIN = 'I want to join the network';
const INTRO = 'The network is for people who run tech-for-good communities in the UK. If you run a community and would like to be part of it, you can apply:';

async function fillContact(page) {
  await page.getByLabel('Your name').fill('Sam Example');
  await page.getByLabel('Email address').fill('sam@example.org');
}

// Serve a copy of config.js with an endpoint set, as the next build will.
async function setEndpoint(page, endpoint) {
  await page.route('**/js/config.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.TFGON_CONFIG = { applicationEndpoint: ${JSON.stringify(endpoint)}, fallbackEmail: ${JSON.stringify(FALLBACK)} };`,
  }));
}

test('the section is headed "Get in touch / Apply to join", and #contact leads to it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // jump, rather than scroll smoothly
  await openPage(page, '/#join');
  await expect(page.locator('#join > h2')).toHaveText(HEADING);
  await page.goto('about:blank'); // a fresh page (a hash-only change would not reload)
  await openPage(page, '/#contact');
  const at = await page.locator('#join').evaluate((n) => ({
    top: n.getBoundingClientRect().top,
    // the last section cannot reach the top: the page has run out
    atBottom: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
  }));
  expect(at.top).toBeGreaterThan(-2);
  expect(Math.abs(at.top) < 2 || (at.atBottom && at.top < page.viewportSize().height), JSON.stringify(at)).toBe(true);
});

test('the fields are name, email, message, the join toggle, links (inside the toggle) and the trap', async ({ page }) => {
  await openPage(page, '/#join');
  const names = await page.locator('#apply-form input, #apply-form textarea').evaluateAll((i) => i.map((n) => n.name));
  expect(names).toEqual(['name', 'email', 'message', 'join', 'postcode', 'eventLinks', 'website']); // postcode: Ed, 2026-12-04
  await expect(page.getByLabel('Message')).toHaveJSProperty('tagName', 'TEXTAREA');
  await expect(page.getByLabel(JOIN)).toHaveAttribute('type', 'checkbox');
  await expect(page.getByLabel(JOIN)).not.toBeChecked();
  await expect(page.locator('#apply-website')).not.toBeInViewport();
});

test('no intro paragraph is shown outside the toggle', async ({ page }) => {
  await openPage(page, '/#join');
  await expect(page.getByText(INTRO)).toBeHidden();
  await expect(page.locator('#join p:visible', { hasText: 'tech-for-good communities in the UK' })).toHaveCount(0);
});

test('the toggle reveals and hides the intro line and the links field, and aria-expanded follows', async ({ page }) => {
  await openPage(page, '/#join');
  const toggle = page.getByLabel(JOIN);
  const part = page.locator('#' + await toggle.getAttribute('aria-controls'));
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(part).toBeHidden();
  await toggle.check();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(part).toBeVisible();
  await expect(part.getByText(INTRO)).toBeVisible();
  await expect(page.getByLabel(LINKS)).toBeVisible();
  // and back, from the keyboard
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(part).toBeHidden();
});

test('the button says "Send message", or "Send application" when joining', async ({ page }) => {
  await openPage(page, '/#join');
  const submit = page.locator('#apply-form button[type="submit"]');
  await expect(submit).toHaveText('Send message');
  await page.getByLabel(JOIN).check();
  await expect(submit).toHaveText('Send application');
  await page.getByLabel(JOIN).uncheck();
  await expect(submit).toHaveText('Send message');
});

test('with the toggle off, an empty form asks for name, email and a message', async ({ page }) => {
  await openPage(page, '/#join');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.field-error')).toHaveText([/Enter your name/, /Enter an email address/, /Write a message/]);
  await expect(page.getByLabel('Your name')).toBeFocused();
  await expect(page.locator('#apply-status')).toBeEmpty();
});

test('with the toggle on, links are required and the message is optional', async ({ page }) => {
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel(JOIN).check();
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(page.locator('.field-error')).toHaveText([/Add a link/]);
  await expect(page.getByLabel(LINKS)).toBeFocused();
});

for (const mode of ['message', 'application']) {
  test(`with no endpoint set, sending a ${mode} says it has not been sent and shows the fallback address`, async ({ page }) => {
    const posts = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await openPage(page, '/#join');
    await fillContact(page);
    if (mode === 'message') await page.getByLabel('Message').fill('Hello!');
    else { await page.getByLabel(JOIN).check(); await page.getByLabel(LINKS).fill('https://example.org/my-meetup'); }
    await page.getByRole('button', { name: mode === 'message' ? 'Send message' : 'Send application' }).click();
    const status = page.locator('#apply-status');
    await expect(status).toContainText('Your message has not been sent.');
    await expect(status.locator('p').last()).toHaveText(`Please email it to ${FALLBACK} instead.`);
    await expect(status.getByRole('link', { name: FALLBACK })).toHaveAttribute('href', `mailto:${FALLBACK}`);
    await expect(status).not.toContainText('Thank you');
    await expect(status).toHaveClass(/is-error/);
    expect(posts).toEqual([]);
  });
}

test('when sending fails, the form says so and shows the fallback address', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  await page.route('**/test-endpoint', (route) => route.fulfill({ status: 500, body: 'error' }));
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel('Message').fill('Hello!');
  await page.getByRole('button', { name: 'Send message' }).click();
  const status = page.locator('#apply-status');
  await expect(status).toContainText('Your message has not been sent. Sending failed.');
  await expect(status).toContainText(FALLBACK);
  await expect(status).not.toContainText('Thank you');
});

test('a message posts name, email, message and join: false, with no links', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  let sent;
  await page.route('**/test-endpoint', (route) => {
    sent = { method: route.request().method(), type: route.request().headers()['content-type'], body: route.request().postDataJSON() };
    return route.fulfill({ status: 201, body: '{}' });
  });
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel('Message').fill('Hello, a question about the network.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your message has been sent.');
  // elapsedMs: whole milliseconds since the form was ready, for the bot time check (Ed, 2026-12-04, question 67 a)
  expect(Number.isInteger(sent.body.elapsedMs) && sent.body.elapsedMs >= 0, JSON.stringify(sent.body)).toBe(true);
  expect(sent).toEqual({ method: 'POST', type: 'application/json', body: { name: 'Sam Example', email: 'sam@example.org', message: 'Hello, a question about the network.', join: false, elapsedMs: sent.body.elapsedMs } });
});

test('an application posts join: true and every link, one per line', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  let sent;
  await page.route('**/test-endpoint', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 201, body: '{}' }); });
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel(JOIN).check();
  await page.getByLabel(LINKS).fill('https://example.org/one\n\n  https://example.org/two  \n');
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your message has been sent.');
  expect(Number.isInteger(sent.elapsedMs) && sent.elapsedMs >= 0, JSON.stringify(sent)).toBe(true);
  expect(sent).toEqual({ name: 'Sam Example', email: 'sam@example.org', message: '', join: true, eventLinks: ['https://example.org/one', 'https://example.org/two'], elapsedMs: sent.elapsedMs });
});

test('a filled trap field sends nothing and does not claim success', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  let called = false;
  await page.route('**/test-endpoint', (route) => { called = true; return route.fulfill({ status: 201 }); });
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel('Message').fill('Hello!');
  await page.locator('#apply-website').fill('spam', { force: true });
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#apply-status')).toContainText('has not been sent');
  expect(called).toBe(false);
});

// Ed, 2026-12-04 (question 68 b): an optional postcode inside the join part,
// so the network can put an applicant in touch with the nearest organiser.
const POSTCODE = 'Postcode (optional)';
test('the optional postcode field shows only when joining', async ({ page }) => {
  await openPage(page, '/#join');
  const field = page.getByLabel(POSTCODE);
  await expect(field).toBeHidden();
  await page.getByLabel(JOIN).check();
  await expect(field).toBeVisible();
  await expect(field).toHaveAttribute('autocomplete', 'postal-code');
  await expect(field).toHaveAttribute('maxlength', '10');
  await expect(field).not.toHaveAttribute('required', /.*/);
  await expect(page.getByText('So we can put you in touch with the nearest organiser.')).toBeVisible();
});

test('an application with a postcode sends it, trimmed', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  let sent;
  await page.route('**/test-endpoint', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 201, body: '{}' }); });
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel(JOIN).check();
  await page.getByLabel(POSTCODE).fill('  BS1 4DJ ');
  await page.getByLabel(LINKS).fill('https://example.org/one');
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your message has been sent.');
  expect(sent.postcode).toBe('BS1 4DJ');
});

test('a message never sends a postcode, even one typed before unticking', async ({ page }) => {
  await setEndpoint(page, '/test-endpoint');
  let sent;
  await page.route('**/test-endpoint', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 201, body: '{}' }); });
  await openPage(page, '/#join');
  await fillContact(page);
  await page.getByLabel(JOIN).check();
  await page.getByLabel(POSTCODE).fill('BS1');
  await page.getByLabel(JOIN).uncheck();
  await page.getByLabel('Message').fill('Hello!');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#apply-status')).toContainText('Thank you. Your message has been sent.');
  expect('postcode' in sent).toBe(false);
});
