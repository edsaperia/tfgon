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

test('the events list is exactly these nine, date and name only, in this order', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page, '/#events');
  const events = page.locator('#events .event');
  await expect(events).toHaveCount(9);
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
    // Three earlier retreats (Ed, 2026-11-30, question 53 a).
    ['18 May 2024', 'Retreat (London)'],
    ['13 October 2023', 'Retreat (Manchester)'],
    ['24 March 2023', 'Retreat (London)'],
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

// Ed, 2026-11-29: the statement is the page's one big moment: large, centred,
// a short measure, room above and below, the network's name in bold, and a
// four-colour bar above it.
test('the statement of purpose is large, centred, short in measure, with room around it', async ({ page }) => {
  await openPage(page);
  const geo = await page.evaluate(() => {
    const q = document.querySelector('#intro blockquote');
    const p = q.querySelector('p');
    const ps = getComputedStyle(p);
    const zero = document.createElement('span'); zero.textContent = '0'; zero.style.font = ps.font; document.body.appendChild(zero);
    const ch = zero.getBoundingClientRect().width; zero.remove();
    const r = p.getBoundingClientRect(); const main = document.querySelector('main').getBoundingClientRect();
    const collage = document.getElementById('collage').getBoundingClientRect();
    const events = document.getElementById('events').getBoundingClientRect();
    const bar = getComputedStyle(q, '::before');
    return {
      size: parseFloat(ps.fontSize), body: parseFloat(getComputedStyle(document.body).fontSize), weight: ps.fontWeight,
      align: ps.textAlign, width: r.width, ch, leftGap: r.left - main.left, rightGap: main.right - r.right,
      above: r.top - collage.bottom, below: events.top - r.bottom,
      strong: (p.querySelector('strong') || {}).textContent,
      bar: { content: bar.content, width: parseFloat(bar.width), height: parseFloat(bar.height), image: bar.backgroundImage },
    };
  });
  expect(geo.align).toBe('center');
  expect(Math.abs(geo.leftGap - geo.rightGap), 'centred in the page').toBeLessThan(2);
  expect(geo.strong).toBe('Tech for Good Organisers Network UK');
  expect(geo.weight).toBe('400');
  expect(geo.bar.content).not.toBe('none');
  for (const c of ['rgb(255, 46, 136)', 'rgb(255, 228, 31)', 'rgb(34, 242, 160)', 'rgb(30, 190, 255)']) expect(geo.bar.image).toContain(c);
  if (page.viewportSize().width >= 900) {
    expect(geo.size / geo.body).toBeGreaterThanOrEqual(1.5);
    expect(geo.width / geo.ch, 'about 32 characters at most').toBeLessThanOrEqual(32);
    expect(geo.above).toBeGreaterThanOrEqual(80);
    expect(geo.below).toBeGreaterThanOrEqual(80);
  }
});
