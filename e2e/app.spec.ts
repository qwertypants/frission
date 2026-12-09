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
  await expect(sevenths.first().locator('.mini-note')).toHaveText(['D♭', 'F', 'A♭', 'C']);
  await expect(sevenths.locator('.mini-key:first-child.root .mini-note')).toHaveText(['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C']);
  await expect(page.getByRole('group', { name: 'Chord notes' }).getByRole('button')).toHaveCount(4);
  await sevenths.nth(1).click();
  await expect(page.getByRole('region', { name: 'Chord anatomy' })).toContainText('E♭m7');
  await page.getByRole('group', { name: 'Chord notes' }).getByRole('button', { name: 'Play G♭' }).click();
  await page.getByRole('tab', { name: 'Inversions' }).click();
  const inversions = page.getByRole('tabpanel', { name: 'Inversions' });
  await expect(inversions.getByRole('button', { name: /^E♭m7,/, pressed: true })).toBeVisible();
  await expect(inversions.getByRole('button', { name: /Third inversion/ })).toContainText('Bass D♭');
  await page.getByRole('tab', { name: 'Scale' }).click();
  await expect(page.locator('.scale-reference-grid strong')).toHaveText(['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C']);
  await expect(page.locator('.scale-reference p')).toContainText('W · W · H · W · W · W · H');
  const scalePiano = page.getByRole('tabpanel', { name: 'Scale' }).locator('.mini-piano');
  await expect(scalePiano.locator('.mini-note')).toHaveText(['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C', 'D♭']);
  await expect(scalePiano.locator('.mini-black.root')).toHaveText(['D♭', 'D♭']);
  await page.getByLabel('Key and scale').selectOption('F#:major');
  await expect(scalePiano.locator('.mini-note')).toHaveText(['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯', 'F♯']);
  await expect(scalePiano.locator('.mini-white[data-pc="5"]')).toHaveText('E♯');
  await page.getByLabel('Key and scale').selectOption('G:major');
  await expect(scalePiano.locator('.mini-note')).toHaveText(['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G']);
  await expect(scalePiano.locator('.mini-white.root')).toHaveText(['G', 'G']);
  await page.getByRole('tab', { name: 'Sevenths' }).click();
  await expect(sevenths.first().locator('.mini-note')).toHaveText(['G', 'B', 'D', 'F♯']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('scale tones can be played from the keyboard and note labels', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      document.dispatchEvent(new Event('scale-test-sample-start'));
    };
    let starts = 0;
    document.addEventListener('scale-test-sample-start', () => {
      document.documentElement.dataset.sampleStarts = String(++starts);
    });
  });
  await page.goto('/?key=F%23&scale=major');
  await page.getByRole('tab', { name: 'Scale' }).click();

  const keyboard = page.getByRole('group', { name: 'Scale keyboard' });
  const notes = page.getByRole('group', { name: 'Scale notes' });
  await expect(notes.getByRole('button')).toHaveCount(7);

  const blackKey = keyboard.getByRole('button', { name: 'Play F♯', exact: true });
  const upperRoot = keyboard.getByRole('button', { name: 'Play F♯ (upper octave)', exact: true });
  const keyboardBounds = (await keyboard.boundingBox())!;
  const lowerBounds = (await blackKey.boundingBox())!;
  const upperBounds = (await upperRoot.boundingBox())!;
  expect(lowerBounds.x - keyboardBounds.x).toBeCloseTo(1, 0);
  expect(keyboardBounds.x + keyboardBounds.width - upperBounds.x - upperBounds.width).toBeCloseTo(1, 0);
  const noteLabel = notes.getByRole('button', { name: 'Play E♯' });
  const audioStarts = () => page.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0));
  let previousStarts = await audioStarts();
  if (testInfo.project.use.hasTouch) await blackKey.tap();
  else await blackKey.click();
  await expect.poll(audioStarts).toBeGreaterThan(previousStarts);

  previousStarts = await audioStarts();
  if (testInfo.project.use.hasTouch) await noteLabel.tap();
  else await noteLabel.press('Enter');
  await expect.poll(audioStarts).toBeGreaterThan(previousStarts);

  previousStarts = await audioStarts();
  await keyboard.getByRole('button', { name: 'Play E♯' }).press('Space');
  await expect.poll(audioStarts).toBeGreaterThan(previousStarts);

  previousStarts = await audioStarts();
  await upperRoot.press('Enter');
  await expect.poll(audioStarts).toBeGreaterThan(previousStarts);
});

test('shows triad and seventh inversions and plays the chosen voicing', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      const root = document.documentElement;
      root.dataset.sampleStarts = String(Number(root.dataset.sampleStarts ?? 0) + 1);
    };
  });
  await page.goto('/?key=C&scale=major');
  await page.getByRole('tab', { name: 'Inversions' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Inversions' });
  const positions = panel.getByRole('group', { name: 'Play inversions' });
  await expect(positions.getByRole('button')).toHaveCount(3);
  await expect(panel.getByRole('button', { name: /Root position/ })).toContainText('C · E · G');
  await expect(panel.getByRole('button', { name: /First inversion/ })).toContainText('E · G · C');
  await expect(panel.getByRole('button', { name: /Second inversion/ })).toContainText('G · C · E');

  const picker = panel.getByRole('group', { name: 'Choose chord' });
  await expect(picker.getByRole('button')).toHaveCount(14);
  await expect(picker.locator('.mini-piano')).toHaveCount(14);
  const seventh = picker.getByRole('button', { name: /^G7,/ });
  await seventh.click();
  await expect(seventh).toHaveAttribute('aria-pressed', 'true');
  const third = panel.getByRole('button', { name: /Third inversion/ });
  await expect(third).toContainText('G7/F');
  await expect(third).toContainText('F · G · B · D');
  await expect(third.locator('.mini-note')).toHaveText(['F', 'G', 'B', 'D']);
  await expect(third).toContainText('Bass F');
  await expect(page.locator('html')).not.toHaveAttribute('data-sample-starts');
  if (testInfo.project.use.hasTouch) await third.tap();
  else await third.press('Enter');
  await expect.poll(() => page.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0))).toBeGreaterThanOrEqual(4);
  await picker.getByRole('button', { name: /^Dm,/ }).click();
  await expect(positions.getByRole('button')).toHaveCount(3);
  await expect(panel.getByRole('button', { name: /First inversion/ })).toContainText('Dm/F');
});

test('strum controls migrate the old preference, change note spacing, and persist', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('its-fission-preferences')) {
      localStorage.setItem('its-fission-preferences', JSON.stringify({ arpeggiate: true }));
    }
    const schedule = window.setTimeout;
    window.setTimeout = (handler, delay, ...args) => {
      if (delay === 110 || delay === 220 || delay === 440) {
        const root = document.documentElement;
        root.dataset.strumDelays = [root.dataset.strumDelays, delay].filter(Boolean).join(',');
      }
      return schedule(handler, delay, ...args);
    };
  });
  await page.goto('/?key=C&scale=major');
  const controls = page.getByRole('group', { name: 'Strum speed' });
  await expect(controls.getByRole('button', { name: 'Current strum', pressed: true })).toBeVisible();
  const play = page.getByRole('button', { name: 'Hear chord C', exact: true });
  await play.click();
  await expect(page.locator('html')).toHaveAttribute('data-strum-delays', '110,220');

  await controls.getByRole('button', { name: 'Slow strum' }).click();
  await page.reload();
  await expect(controls.getByRole('button', { name: 'Slow strum', pressed: true })).toBeVisible();
  await play.click();
  await expect(page.locator('html')).toHaveAttribute('data-strum-delays', '220,440');

  await controls.getByRole('button', { name: 'Together' }).click();
  await expect(controls.getByRole('button', { name: 'Together', pressed: true })).toBeVisible();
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

test('generates inline progressions and stops playback when the sequence changes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Fission' }).click();
  const chords = page.getByRole('group', { name: 'Progression chords' }).getByRole('button');
  const play = page.getByRole('button', { name: 'Play progression' });
  const generate = page.getByRole('button', { name: 'Generate' });
  await expect(chords).toHaveCount(4);
  await expect(chords.last().locator('strong')).toHaveText('C');
  await expect(page).toHaveURL(/progression=gen-[1-7]{4}/);
  const originalUrl = page.url();
  const originalChords = await chords.allTextContents();

  await play.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await expect(chords.first()).toHaveAttribute('aria-current', 'step');
  await page.keyboard.press('Tab');
  await expect(generate).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(play).toBeVisible();
  await expect(page.locator('.sequence-chord[aria-current]')).toHaveCount(0);
  await expect(page).not.toHaveURL(originalUrl);
  expect(await chords.allTextContents()).not.toEqual(originalChords);
  await play.click();
  await expect(page.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await chords.first().click();
  await expect(play).toBeVisible();
  await expect(page.locator('.sequence-chord[aria-current]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('keeps all labeled chord keyboards and controls in the opening viewport', async ({ page }) => {
  for (const dimensions of [{ width: 1280, height: 800 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(dimensions);
    await page.goto('/?key=Db&scale=minor&progression=gen-1471');
    const chords = page.getByRole('group', { name: 'Progression chords' }).getByRole('button');
    await expect(chords.locator('strong')).toHaveText(['D♭m', 'G♭m', 'C♭', 'D♭m']);
    await expect(chords.nth(0).locator('.mini-note')).toHaveText(['D♭', 'F♭', 'A♭']);
    await expect(chords.nth(1).locator('.mini-note')).toHaveText(['G♭', 'B𝄫', 'D♭']);
    await expect(chords.nth(2).locator('.mini-note')).toHaveText(['C♭', 'E♭', 'G♭']);
    await expect(chords.nth(3).locator('.mini-note')).toHaveText(['D♭', 'F♭', 'A♭']);
    await expect(chords.first()).toHaveAccessibleName('Play D♭m, i. Notes D♭, F♭, A♭');
    await expect(chords.first().locator('.mini-black.root .mini-note')).toHaveText('D♭');
    const boxes = await chords.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(new Set(boxes.map(box => box.y)).size).toBe(dimensions.width === 320 ? 2 : 1);
    expect(boxes.every(box => box.height >= 44 && box.bottom < dimensions.height)).toBe(true);
    expect(await chords.locator('.mini-note').evaluateAll(notes => notes.every(note => {
      const label = note.getBoundingClientRect();
      const keyboard = note.closest('.mini-piano')!.getBoundingClientRect();
      return label.left >= keyboard.left + 1 && label.right <= keyboard.right - 1 &&
        label.top >= keyboard.top && label.bottom <= keyboard.bottom;
    }))).toBe(true);
    await expect(page.getByRole('button', { name: 'Play progression' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Generate' })).toBeInViewport({ ratio: 1 });
    expect(await chords.evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(dimensions.width);
  }
});

test('restores, transposes, and reharmonizes a generated link', async ({ page }) => {
  await page.goto('/?key=F%23&scale=major&progression=gen-1471');
  const symbols = page.getByRole('group', { name: 'Progression chords' }).locator('strong');
  await expect(symbols).toHaveText(['F♯', 'B', 'E♯dim', 'F♯']);
  await expect(page.getByRole('button', { name: /^Play E♯dim/ }).locator('.mini-white.root .mini-note')).toHaveText('E♯');
  await page.getByLabel('Key and scale').selectOption('Db:minor');
  await expect(symbols).toHaveText(['D♭m', 'G♭m', 'C♭', 'D♭m']);
  await expect(page.getByRole('button', { name: /^Play C♭,/ }).locator('.mini-white.root .mini-note')).toHaveText('C♭');
  await expect(page).toHaveURL(/key=Db&scale=minor&progression=gen-1471/);
  await page.reload();
  await expect(symbols).toHaveText(['D♭m', 'G♭m', 'C♭', 'D♭m']);
  await page.goto('/?key=Db&scale=minor&progression=gen-0000');
  await expect(symbols).toHaveCount(4);
  await expect(page).toHaveURL(/progression=gen-[1-7]{4}/);
});

test('opens legacy preset links and generates in the selected scale on demand', async ({ page }) => {
  await page.goto('/?key=C&scale=minor&progression=falling');
  const symbols = page.getByRole('group', { name: 'Progression chords' }).locator('strong');
  await expect(page.getByRole('heading', { name: 'Falling' })).toBeVisible();
  await expect(symbols).toHaveText(['C', 'G/B', 'Am', 'Am/G', 'F', 'Fm', 'C']);
  const slashChord = page.getByRole('button', { name: /^Play Am\/G/ });
  await expect(slashChord).toHaveAccessibleName(/Notes A, C, E\. Bass G$/);
  await expect(slashChord.locator('.mini-note')).toHaveText(['A', 'C', 'E', 'G']);
  await expect(page.getByText('This shared progression plays in C major.')).toBeVisible();
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(symbols).toHaveCount(4);
  await expect(symbols.last()).toHaveText('Cm');
  await expect(page).toHaveURL(/progression=gen-[1-7]{4}/);
});

test('loads shared key and scale and retains selected chord type', async ({ page }) => {
  await page.goto('/?key=F%23&scale=minor');
  await expect(page.getByLabel('Key and scale')).toHaveValue('F#:minor');
  await page.getByRole('tab', { name: 'Sevenths' }).click();
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Sevenths' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Key and scale')).toHaveValue('F#:minor');
});

test('instrument buttons switch diagrams and samples, persist, and stop playback', async ({ page }) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      document.documentElement.dataset.sampleStarts = String(Number(document.documentElement.dataset.sampleStarts ?? 0) + 1);
    };
  });
  const sampleRequests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/samples/') && request.url().endsWith('.mp3')) sampleRequests.push(request.url());
  });
  await page.goto('/?key=F%23&scale=major');
  const instruments = page.getByRole('group', { name: 'Instrument' });
  const guitar = instruments.getByRole('button', { name: 'Guitar' });
  const piano = instruments.getByRole('button', { name: 'Piano' });
  await expect(piano).toHaveAttribute('aria-pressed', 'true');
  await expect(guitar).toHaveAttribute('aria-pressed', 'false');
  await guitar.click();
  await expect(guitar).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Triads' }).locator('.mini-fretboard')).toHaveCount(7);
  await expect(page.getByRole('tabpanel', { name: 'Triads' }).locator('.mini-fretboard').first().locator('.fret-position.root .fret-note').first()).toHaveText('F♯');
  await page.getByRole('tab', { name: 'Scale' }).click();
  const fretboard = page.getByRole('group', { name: 'Scale fretboard' });
  await expect(fretboard.getByRole('button', { name: /Play F♯/ }).first()).toBeVisible();
  await expect(fretboard.getByRole('button', { name: /Play E♯/ }).first()).toBeVisible();
  await fretboard.getByRole('button', { name: /Play F♯/ }).first().click();
  await expect.poll(() => sampleRequests.some(url => url.includes('/samples/guitar/'))).toBe(true);
  await expect.poll(() => page.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0))).toBeGreaterThan(0);
  await page.reload();
  await expect(guitar).toHaveAttribute('aria-pressed', 'true');
  await piano.click();
  await expect(piano).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('tab', { name: 'Scale' }).click();
  await page.getByRole('group', { name: 'Scale keyboard' }).getByRole('button', { name: 'Play F♯', exact: true }).click();
  await expect.poll(() => sampleRequests.some(url => url.includes('/samples/piano/'))).toBe(true);
  await expect.poll(() => page.locator('html').evaluate(element => Number(element.dataset.sampleStarts ?? 0))).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Fission' }).click();
  await page.getByRole('button', { name: 'Play progression' }).click();
  await expect(page.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await guitar.click();
  await expect(page.getByRole('button', { name: 'Play progression' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 667 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('fits chord tabs above the fold on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/?key=Db&scale=major');
  for (const name of ['Triads', 'Sevenths']) {
    await page.getByRole('tab', { name }).click();
    const panel = page.getByRole('tabpanel', { name });
    const grid = panel.locator('.focus-chord-grid');
    const keyboard = grid.locator('.mini-piano').first();
    expect((await keyboard.boundingBox())?.height).toBeGreaterThanOrEqual(58);
    expect(await grid.evaluate(element => element.getBoundingClientRect().bottom)).toBeLessThan(667);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await page.getByRole('tab', { name: 'Inversions' }).click();
  const inversions = page.getByRole('tabpanel', { name: 'Inversions' });
  await expect(inversions.getByRole('group', { name: 'Play inversions' }).getByRole('button')).toHaveCount(4);
  expect(await inversions.evaluate(element => element.getBoundingClientRect().bottom)).toBeLessThan(667);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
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

test('instrument selection and guitar fretboard markings meet targeted contrast', async ({ page }) => {
  await page.goto('/?key=F%23&scale=major');
  const instruments = page.getByRole('group', { name: 'Instrument' });
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    for (const selected of ['Guitar', 'Piano']) {
      await instruments.getByRole('button', { name: selected }).click();
      const colors = await page.evaluate(() => {
        const selected = document.querySelector('.instrument-controls [aria-pressed=true]')!;
        const unselected = document.querySelector('.instrument-controls [aria-pressed=false]')!;
        const style = (element: Element) => getComputedStyle(element);
        return { border: style(selected).borderColor, selectedText: style(selected).color,
          selectedBackground: style(selected).backgroundColor, unselectedBackground: style(unselected).backgroundColor };
      });
      expect(contrastRatio(colors.border, colors.unselectedBackground)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(colors.selectedText, colors.selectedBackground)).toBeGreaterThanOrEqual(4.5);
    }
    await instruments.getByRole('button', { name: 'Guitar' }).click();
    const colors = await page.evaluate(() => {
      const fretboard = document.querySelector('.mini-fretboard')!;
      const tone = fretboard.querySelector('.fret-position.tone:not(.root) .fret-note')!;
      const root = fretboard.querySelector('.fret-position.root .fret-note')!;
      return { board: getComputedStyle(fretboard).backgroundColor, tone: getComputedStyle(tone).backgroundColor,
        root: getComputedStyle(root).backgroundColor, rootOutline: getComputedStyle(root).outlineColor };
    });
    expect(contrastRatio(colors.tone, colors.board)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(theme === 'light' ? colors.rootOutline : colors.root, colors.board)).toBeGreaterThanOrEqual(3);
  }
});

test('Fission chord labels, playback indicator, and focus meet targeted contrast', async ({ page }) => {
  await page.goto('/?key=Db&scale=major&progression=gen-1471');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await page.getByRole('button', { name: 'Play progression' }).click();
    const chord = page.locator('.sequence-chord[aria-current=step]');
    await expect(chord).toBeVisible();
    const colors = await chord.evaluate(element => {
      const style = getComputedStyle(element);
      return {
        chord: style.backgroundColor,
        panel: getComputedStyle(element.closest('.progression-detail')!).backgroundColor,
        main: style.color,
        roman: getComputedStyle(element.querySelector('small')!).color,
        active: style.borderColor,
      };
    });
    expect(contrastRatio(colors.main, colors.chord)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.roman, colors.chord)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.active, colors.chord)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.active, colors.panel)).toBeGreaterThanOrEqual(3);
    await page.keyboard.press('Tab');
    const generate = page.getByRole('button', { name: 'Generate' });
    await expect(generate).toBeFocused();
    expect(contrastRatio(await generate.evaluate(element => getComputedStyle(element).outlineColor), colors.panel)).toBeGreaterThanOrEqual(3);
    await page.getByRole('button', { name: 'Stop progression' }).click();
  }
});

test('Explore tabs and Fission have no automated WCAG A or AA findings in either theme', async ({ page }) => {
  await page.goto('/?key=Db&scale=major');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    for (const tab of ['Triads', 'Sevenths', 'Inversions', 'Scale']) {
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
