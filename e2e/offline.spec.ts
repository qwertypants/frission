import { expect, test } from '@playwright/test';

test('a first visit prepares shared progressions and their audio for offline use', async ({ context, page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      document.documentElement.dataset.sampleStarts = String(Number(document.documentElement.dataset.sampleStarts ?? 0) + 1);
    };
  });
  await context.setOffline(true);

  // A new tab has no loaded audio code or page state to fall back on.
  const offlinePage = await context.newPage();
  const response = await offlinePage.goto('/?key=Db&scale=major&progression=falling');
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(offlinePage.getByLabel('Key and scale')).toHaveValue('Db:major');
  await expect(offlinePage.locator('.sequence-chord')).toHaveCount(7);

  const errors: string[] = [];
  offlinePage.on('pageerror', error => errors.push(error.message));
  await offlinePage.getByRole('button', { name: 'Play progression' }).click();
  await expect(offlinePage.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await expect.poll(() => offlinePage.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0))).toBeGreaterThan(0);
  await offlinePage.getByRole('button', { name: 'Stop progression' }).click();
  await offlinePage.getByRole('group', { name: 'Instrument' }).getByRole('button', { name: 'Guitar' }).click();
  await expect(offlinePage.locator('.sequence-chord .mini-fretboard')).toHaveCount(7);
  const starts = await offlinePage.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0));
  await offlinePage.getByRole('button', { name: 'Play progression' }).click();
  await expect.poll(() => offlinePage.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0))).toBeGreaterThan(starts);
  await offlinePage.getByRole('button', { name: 'Stop progression' }).click();
  await offlinePage.getByRole('button', { name: 'Generate' }).click();
  await expect(offlinePage).toHaveURL(/progression=gen-[1-7]{4}/);
  const chords = offlinePage.getByRole('group', { name: 'Progression chords' }).locator('strong');
  await expect(chords).toHaveCount(4);
  const symbols = await chords.allTextContents();
  const sharedPage = await context.newPage();
  expect((await sharedPage.goto(offlinePage.url()))?.fromServiceWorker()).toBe(true);
  await expect(sharedPage.getByRole('group', { name: 'Progression chords' }).locator('strong')).toHaveText(symbols);
  expect(errors).toEqual([]);
});
