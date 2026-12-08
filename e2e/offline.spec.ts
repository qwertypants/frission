import { expect, test } from '@playwright/test';

test('a first visit prepares shared progressions and their audio for offline use', async ({ context, page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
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
