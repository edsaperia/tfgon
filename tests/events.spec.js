const { test, expect } = require('@playwright/test');
const { openPage } = require('./helpers');

// Written by hand from Ed's content edits (2026-11-29): date and name only,
// newest first. The weekday, format, place, time and note are gone (Ed removed them).
test('events are split into upcoming and past, newest first, on 27 November 2026', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-27T12:00:00'));
  await openPage(page, '/#events');
  await expect(page.locator('#events-upcoming .event')).toHaveText([
    /^Q2 2027\s*2027 Annual Retreat$/,
    /^3 March 2027\s*Quarterly Online Meeting$/,
  ]);
  await expect(page.locator('#events-past .event')).toHaveText([
    /^25 November 2026\s*Quarterly Online Meeting$/,
    /^10 November 2026\s*Organising Tools Workshop$/,
    /^2 September 2026\s*Quarterly Online Meeting$/,
    /^18–19 May 2026\s*2026 Annual Retreat$/,
  ]);
});

test('a quarter-only meeting stays upcoming until its quarter ends', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-30T12:00:00'));
  await openPage(page, '/#events');
  await expect(page.locator('#events-upcoming .event')).toHaveText([/^Q2 2027\s*2027 Annual Retreat$/]);
});
