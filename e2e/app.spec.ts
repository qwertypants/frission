import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('tabs show clear chord shapes and note names in D flat major', async ({ page }) => {
  await page.goto('/?key=Db&scale=major');
  await expect(page.getByLabel('Key and scale')).toHaveValue('Db:major');
  await expect(page.getByRole('tab', { name: 'Triads' })).toHaveAttribute('aria-selected', 'true');
  const triads = page.getByRole('tabpanel', { name: 'Triads' }).locator('.focus-chord');
  await expect(triads).toHaveCount(7);
  await expect(triads.locator('.focus-chord-top strong')).toHaveText(['D♭', 'E♭m', 'Fm', 'G♭', 'A♭', 'B♭m', 'Cdim']);
  await expect(triads.first().locator('.mini-note')).toHaveText(['D♭', 'F', 'A♭']);
  await expect(triads.first().locator('.mini-key.root .mini-note')).toHaveText('D♭');
  const triadShape = triads.first().locator('.mini-key.tone');
  expect(await triadShape.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-pc')).sort((a, b) => Number(a) - Number(b)))).toEqual(['1', '5', '8']);
  await page.getByRole('tab', { name: 'Sevenths' }).click();
  const sevenths = page.getByRole('tabpanel', { name: 'Sevenths' }).locator('.focus-chord');
  await expect(sevenths).toHaveCount(7);
  await expect(sevenths.locator('.focus-chord-top strong')).toHaveText(['D♭maj7', 'E♭m7', 'Fm7', 'G♭maj7', 'A♭7', 'B♭m7', 'Cm7♭5']);
  await expect(sevenths.first().locator('.mini-note')).toHaveText(['C', 'D♭', 'F', 'A♭']);
  await expect(page.getByRole('group', { name: 'Chord notes' }).getByRole('button')).toHaveCount(4);
  await sevenths.nth(1).click();
  await expect(page.getByRole('region', { name: 'Chord anatomy' })).toContainText('E♭m7');
  await page.getByRole('group', { name: 'Chord notes' }).getByRole('button', { name: 'Play G♭' }).click();
  await page.getByRole('tab', { name: 'Compare' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Compare' }).locator('.mini-piano')).toHaveCount(14);
  await page.getByRole('tab', { name: 'Scale' }).click();
  await expect(page.locator('.scale-reference-grid strong')).toHaveText(['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C']);
  await expect(page.locator('.scale-reference p')).toContainText('W · W · H · W · W · W · H');
  const scalePiano = page.getByRole('tabpanel', { name: 'Scale' }).locator('.mini-piano');
  await expect(scalePiano.locator('.mini-note')).toHaveText(['C', 'D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭']);
  await expect(scalePiano.locator('.mini-black.root')).toHaveText('D♭');
  await page.getByLabel('Key and scale').selectOption('F#:major');
  await expect(scalePiano.locator('.mini-note')).toHaveText(['C♯', 'D♯', 'E♯', 'F♯', 'G♯', 'A♯', 'B']);
  await expect(scalePiano.locator('.mini-white[data-pc="5"]')).toHaveText('E♯');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('arrow keys move between Explore tabs', async ({ page }) => {
  await page.goto('/');
  const triads = page.getByRole('tab', { name: 'Triads' });
  await triads.focus();
  await triads.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Sevenths' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Sevenths' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Sevenths' }).press('End');
  await expect(page.getByRole('tab', { name: 'Scale' })).toBeFocused();
});

test('plays progression controls without runtime errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Fission' }).click();
  const suggestions = page.getByLabel('Progression suggestions').getByRole('button');
  await expect(suggestions).toHaveCount(4);
  await expect(suggestions.first().locator('.progression-item-chords span')).toHaveText(['C', 'F', 'Fm', 'C']);
  const rowBoxes = await suggestions.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
  expect(rowBoxes.every((box, index) => index === 0 || box.y > rowBoxes[index - 1].y)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
  await page.getByRole('button', { name: 'Suggest more progressions' }).click();
  await expect(suggestions).toHaveCount(4);
  await page.getByRole('button', { name: 'Falling' }).click();
  await expect(page.locator('.sequence-chord')).toHaveCount(7);
  await expect(page).toHaveURL(/progression=falling/);
  await page.getByRole('button', { name: 'Play progression' }).click();
  await expect(page.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop progression' }).click();
  expect(errors).toEqual([]);
});

test('loads shared key and scale and retains selected chord type', async ({ page }) => {
  await page.goto('/?key=F%23&scale=minor');
  await expect(page.getByLabel('Key and scale')).toHaveValue('F#:minor');
  await page.getByRole('tab', { name: 'Sevenths' }).click();
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Sevenths' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Key and scale')).toHaveValue('F#:minor');
});

test('fits chord tabs above the fold on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/?key=Db&scale=major');
  for (const name of ['Triads', 'Sevenths', 'Compare']) {
    await page.getByRole('tab', { name }).click();
    const panel = page.getByRole('tabpanel', { name });
    const grid = panel.locator(name === 'Compare' ? '.harmony-grid' : '.focus-chord-grid');
    const keyboard = grid.locator('.mini-piano').first();
    expect((await keyboard.boundingBox())?.height).toBeGreaterThanOrEqual(name === 'Compare' ? 34 : 58);
    expect(await grid.evaluate(element => element.getBoundingClientRect().bottom)).toBeLessThan(667);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

function contrastRatio(first: string, second: string): number {
  const luminance = (color: string) => {
    const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [];
    const linear = channels.map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

test('pressed keys and labels meet targeted contrast in both themes', async ({ page }) => {
  await page.goto('/?key=Db&scale=major');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    const colors = await page.evaluate(() => {
      const first = document.querySelectorAll('.focus-chord')[0];
      const third = document.querySelectorAll('.focus-chord')[2];
      const bg = (element: Element) => getComputedStyle(element).backgroundColor;
      return {
        white: bg(first.querySelector('.mini-white:not(.tone)')!),
        black: bg(first.querySelector('.mini-black:not(.tone)')!),
        whiteTone: bg(first.querySelector('.mini-white.tone:not(.root)')!),
        blackTone: bg(first.querySelector('.mini-black.tone:not(.root)')!),
        whiteRoot: bg(third.querySelector('.mini-white.root')!),
        blackRoot: bg(first.querySelector('.mini-black.root')!),
        whiteRootBadge: bg(third.querySelector('.mini-white.root .mini-note')!),
        blackRootBadge: bg(first.querySelector('.mini-black.root .mini-note')!),
        rootLabel: getComputedStyle(first.querySelector('.mini-key.root .mini-note')!).color,
        toneLabel: getComputedStyle(first.querySelector('.mini-key.tone:not(.root) .mini-note')!).color,
        card: bg(first),
        selectedBorder: getComputedStyle(first).borderColor,
      };
    });
    expect(contrastRatio(colors.whiteTone, colors.white)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.blackTone, colors.black)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.whiteRoot, colors.white)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.blackRoot, colors.black)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.whiteRootBadge, colors.whiteRoot)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.blackRootBadge, colors.blackRoot)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.rootLabel, colors.blackRootBadge)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.toneLabel, colors.whiteTone)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.selectedBorder, colors.card)).toBeGreaterThanOrEqual(3);
  }
});


test('Explore tabs and Fission have no automated WCAG A or AA findings in either theme', async ({ page }) => {
  await page.goto('/?key=Db&scale=major');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    for (const tab of ['Triads', 'Sevenths', 'Compare', 'Scale']) {
      await page.getByRole('tab', { name: tab }).click();
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(result.violations, `${theme} ${tab}`).toEqual([]);
    }
    await page.getByRole('button', { name: 'Fission' }).click();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations, `${theme} Fission`).toEqual([]);
    await page.getByRole('button', { name: 'Explore' }).click();
  }
});
