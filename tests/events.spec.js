const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

// Each pattern matches an event's date and name at the start of its box; the
// sentence that follows (Ed, 2026-12-04) is checked exactly in content-edits.spec.js.

// Written by hand from Ed's content edits (2026-11-29): date and name only,
// newest first. The weekday, format, place, time and note are gone (Ed removed them).
test('events are split into upcoming and past, newest first, on 27 November 2026', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-27T12:00:00'));
  await openPage(page, '/#events');
  await expect(page.locator('#events-upcoming .event')).toHaveText([
    /^29–30 April 2027\s*2027 Retreat \(Bristol\)/,
    /^3 March 2027\s*Quarterly Online Meeting/,
  ]);
  await expect(page.locator('#events-past .event')).toHaveText([
    /^25 November 2026\s*Quarterly Online Meeting/,
    /^11 November 2026\s*Organising Tools Workshop/,
    /^2 September 2026\s*Quarterly Online Meeting/,
    /^18–19 May 2026\s*2026 Retreat \(Newcastle\)/,
    /^18 May 2024\s*Retreat \(London\)/,
    /^13 October 2023\s*Retreat \(Manchester\)/,
    /^24 March 2023\s*Retreat \(London\)/,
    /^24–25 September 2021\s*Retreat \(London\)/,
  ]);
});

// The 2027 retreat's dates (Ed, 2026-12-04): 29–30 April 2027.
test('a multi-day meeting stays upcoming until the day after it ends', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-30T12:00:00'));
  await openPage(page, '/#events');
  await expect(page.locator('#events-upcoming .event')).toHaveText([/^29–30 April 2027\s*2027 Retreat \(Bristol\)/]);
  await page.clock.setFixedTime(new Date('2027-05-01T12:00:00'));
  await page.reload();
  await page.locator('#events-upcoming').waitFor({ state: 'attached' });
  await expect(page.locator('#events-upcoming .event')).toHaveCount(0);
});

// No real event is quarter-only any more, so this one is test data.
test('a quarter-only meeting shows its quarter and stays upcoming until the quarter ends', async ({ page }) => {
  await page.route('**/data/events.json', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: [
    { name: 'Test Meeting', quarter: '2027-Q3' } ] }) }));
  await page.clock.setFixedTime(new Date('2027-09-30T12:00:00'));
  await openPage(page, '/#events');
  await expect(page.locator('#events-upcoming .event')).toHaveText([/^Q3 2027\s*Test Meeting/]);
  await page.clock.setFixedTime(new Date('2027-10-01T12:00:00'));
  await page.reload();
  await page.locator('#events-upcoming').waitFor({ state: 'attached' });
  await expect(page.locator('#events-upcoming .event')).toHaveCount(0);
});

// Ed, 2026-11-29: on 29 November 2026 the upcoming list holds exactly the
// Bristol retreat and the 3 March quarterly; Past Events holds the other seven.
test('on 29 November 2026, upcoming and past hold exactly these events', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
  await openPage(page, '/#past-events');
  const read = (sel) => page.locator(sel).evaluateAll((es) => es.map((e) => [
    e.querySelector('.event-date').textContent.trim(), e.querySelector('.event-title').textContent.trim()]));
  expect(await read('#events-upcoming .event')).toEqual([
    ['29–30 April 2027', '2027 Retreat (Bristol)'],
    ['3 March 2027', 'Quarterly Online Meeting'],
  ]);
  expect(await read('#events-past .event')).toEqual([
    ['25 November 2026', 'Quarterly Online Meeting'],
    ['11 November 2026', 'Organising Tools Workshop'],
    ['2 September 2026', 'Quarterly Online Meeting'],
    ['18–19 May 2026', '2026 Retreat (Newcastle)'],
    // Three earlier retreats (Ed, 2026-11-30, question 53 a).
    ['18 May 2024', 'Retreat (London)'],
    ['13 October 2023', 'Retreat (Manchester)'],
    ['24 March 2023', 'Retreat (London)'],
    ['24–25 September 2021', 'Retreat (London)'], // Ed, 2026-11-30, question 55 a
  ]);
});
