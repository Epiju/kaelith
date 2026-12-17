import { expect, test, type Page } from '@playwright/test';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';

async function openGrid(page: Page, id = 'brume', save: Save = { islands: {}, seen: [id] }) {
  await page.addInitScript(({ key, save }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(save));
  }, { key: SAVE_KEY, save });
  await page.goto('./#' + id);
  await expect(page.locator('.cursor')).toBeVisible();
}

test('chapter and restart dialogs own the keyboard, arrows stay on the same answer', async ({ page }) => {
  await page.goto('./#brume');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.type('abc');
  await page.locator('.story-actions .big').click();
  await expect(page.locator('.cursor')).toHaveAttribute('data-i', '12');
  await expect(page.locator('.letter:not(:empty)')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cursor')).toHaveAttribute('data-i', '13');
  await expect(page.locator('.clue-label')).toHaveText('4 horizontal');
  await page.keyboard.press('Space');
  await expect(page.locator('.clue-label')).toHaveText('1 vertical');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.clue-label')).toHaveText('1 vertical');
  await page.keyboard.press('e');
  await page.locator('.bar-title').click();
  await page.locator('.story-actions .ghost').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.type('xyz');
  await page.locator('.restart-sheet .ghost').click();
  await page.locator('.story-actions .big').click();
  await expect(page.locator('.letter:not(:empty)')).toHaveText(['E']);
  await expect(page.locator('.clue-label')).toHaveText('1 vertical');
});

test('the first frame showing a letter already has a durable save', async ({ page }) => {
  await openGrid(page);
  const savedAtRender = await page.evaluate(key => new Promise<string | undefined>(resolve => {
    const cell = document.querySelector('.cursor')!;
    const index = Number(cell.getAttribute('data-i'));
    const observer = new MutationObserver(() => {
      if (cell.querySelector('.letter')?.textContent !== 'R') return;
      observer.disconnect();
      const save = JSON.parse(localStorage.getItem(key)!) as Save;
      resolve(save.islands.brume?.entries[index]);
    });
    observer.observe(cell, { childList: true, characterData: true, subtree: true });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }));
  }), SAVE_KEY);
  expect(savedAtRender).toBe('R');
  await page.reload();
  await expect(page.locator('.letter:not(:empty)')).toHaveText(['R']);
});

test('an older tab follows progress and navigation never writes a save', async ({ page, context }) => {
  await openGrid(page);
  const other = await context.newPage();
  await other.goto('./#brume');
  await expect(other.locator('.cursor')).toBeVisible();
  await page.keyboard.type('regard');
  await expect(other.locator('.bar-prog')).toContainText('1/12');
  const before = await other.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  await other.keyboard.press('Tab');
  await expect(other.locator('.clue-label')).toHaveText('8 horizontal');
  expect(await other.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toEqual(before);
  await other.reload();
  await expect(other.locator('.bar-prog')).toContainText('1/12');
  await other.keyboard.type('cristal');
  await expect(page.locator('.bar-prog')).toContainText('2/12');
});

test('a stale edit before the storage event cannot erase another tab’s word', async ({ page, context }) => {
  await openGrid(page);
  const other = await context.newPage();
  await other.addInitScript(() => window.addEventListener('storage', e => e.stopImmediatePropagation()));
  await other.goto('./#brume');
  await expect(other.locator('.cursor')).toBeVisible();
  await page.keyboard.type('regard');
  await expect(page.locator('.moment-word')).toHaveText('Regard');
  await expect(other.locator('.bar-prog')).toContainText('0/12');
  await other.keyboard.press('x');
  await expect(other.locator('.bar-prog')).toContainText('1/12');
  await other.reload();
  await expect(other.locator('.bar-prog')).toContainText('1/12');
});

test('a slow last T in VENT leaves PLUME intact', async ({ page }) => {
  await openGrid(page);
  const puzzle = ISLANDS[0]!.puzzle;
  const choose = (answer: string) => {
    const word = puzzle.words.find(w => w.answer === answer)!;
    return page.locator('.clue-list button').filter({ hasText: word.clue }).click();
  };
  await choose('CRISTAL');
  await page.keyboard.type('CRISTAL');
  await page.locator('.moment').click();
  await expect(page.locator('.moment')).toHaveCount(0);
  await choose('VENT');
  await page.keyboard.type('VE');
  await page.keyboard.press('n', { delay: 1200 });
  await expect(page.locator('.moment-word')).toHaveText('Vent');
  await page.keyboard.press('t');
  await expect(page.locator('.active .letter')).toHaveText(['', 'L', '', '', '']);
  await page.keyboard.type('PLUME');
  await expect(page.locator('.bar-prog')).toContainText('3/12');
});

test('a single final fragment advances automatically and is not replayed on reload', async ({ page }) => {
  const { id, puzzle } = ISLANDS[0]!;
  const gap = puzzle.cells.find(c => c?.across && !c.down)!;
  const entries = puzzle.cells.map(c => c === gap ? '' : c?.solution ?? '');
  await page.setViewportSize({ width: 390, height: 844 });
  await openGrid(page, id, { seen: [id], islands: { [id]: { entries, revealed: [] } } });
  await page.keyboard.press(gap.solution);
  await expect(page.locator('.story-line')).toHaveText(puzzle.wordById.get(gap.across!)!.fragment);
  await expect(page.locator('.finale-stage')).toBeVisible({ timeout: 16_000 });
  await page.reload();
  await expect(page.locator('.restart-btn')).toBeVisible();
  await expect(page.locator('.clue-story, .finale-stage')).toHaveCount(0);
});

test('one last crossing shows both fragments in order before the finale', async ({ page }) => {
  const { id, puzzle } = ISLANDS[0]!;
  const crossing = puzzle.cells.find(c => c?.across && c.down)!;
  const entries = puzzle.cells.map(c => c === crossing ? '' : c?.solution ?? '');
  await openGrid(page, id, { seen: [id], islands: { [id]: { entries, revealed: [] } } });
  await page.keyboard.press(crossing.solution);
  for (const key of [crossing.across!, crossing.down!]) {
    await expect(page.locator('.moment-text')).toHaveText(puzzle.wordById.get(key)!.fragment);
    await expect(page.locator('.finale-stage')).toHaveCount(0);
    await page.locator('.moment').click();
  }
  await expect(page.locator('.finale-stage')).toBeVisible();
  await page.locator('.finale-skip').click();
  await expect(page.locator('.outro')).toBeVisible();
});

test.describe('touch layouts', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the star cost fits beside the active clue in both orientations', async ({ page }) => {
    await openGrid(page);
    for (const [width, height] of [[320, 568], [568, 320], [667, 375], [390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await expect(page.locator('.letter-btn')).toHaveText('Lettre −1★');
      const gap = await page.locator('.clue-label').evaluate(async el => {
        await document.fonts.ready;
        await Promise.all(el.closest('.clue-in')!.getAnimations().map(a => a.finished));
        const text = document.createRange();
        text.selectNodeContents(el);
        return document.querySelector('.hint-pair')!.getBoundingClientRect().left - text.getBoundingClientRect().right;
      });
      expect(gap, `clue clearance at ${width}×${height}`).toBeGreaterThan(0);
    }
  });

  test('the full birthday clue fits above the keyboard on a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openGrid(page, 'perles', { seen: ['perles'], islands: { tapis: { entries: [], revealed: [], doneAt: 'done' } } });
    const clue = page.locator('.clue-body');
    await expect(clue).toHaveText('Pour son anniversaire, Jorren en reçut un qui nécessitait de faire ses valises. (6)');
    const overflow = await clue.evaluate(async el => {
      await document.fonts.ready;
      await Promise.all(el.closest('.clue-in')!.getAnimations().map(a => a.finished));
      const keys = document.querySelector('.keyboard')!.getBoundingClientRect();
      return Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight,
        el.getBoundingClientRect().bottom - keys.top, keys.bottom - innerHeight);
    });
    expect(overflow).toBeLessThanOrEqual(1);
    for (const k of 'CADEAU') await page.locator(`[data-k="${k}"] .hpad`).tap();
    await expect(page.locator('.story-word')).toHaveText('Cadeau');
  });

  for (const [width, height] of [[320, 568], [375, 667], [667, 375], [390, 844]] as const) {
    test(`the full Ensemble fragment fits at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openGrid(page, 'grimoire', { seen: ['grimoire'], islands: { perles: { entries: [], revealed: [], doneAt: 'done' } } });
      const puzzle = ISLANDS.find(i => i.id === 'grimoire')!.puzzle;
      const word = puzzle.words.find(w => w.answer === 'ENSEMBLE')!;
      await page.locator(`[data-i="${word.cells[0]}"]`).tap();
      for (const k of word.answer) await page.locator(`[data-k="${k}"] .hpad`).tap();
      const line = page.locator('.story-line');
      await expect(line).toHaveText(word.fragment);
      const measurements = await line.evaluate(async el => {
        const card = el.closest('button')!;
        await document.fonts.ready;
        await Promise.all(card.getAnimations().map(animation => animation.finished));
        const keys = document.querySelector('.keyboard')!.getBoundingClientRect();
        return {
          lineOverflow: el.scrollHeight - el.clientHeight,
          horizontalOverflow: el.scrollWidth - el.clientWidth,
          cardOverflow: card.scrollHeight - card.clientHeight,
          keyboardOverflow: keys.bottom - innerHeight,
          overlap: card.getBoundingClientRect().bottom - keys.top,
        };
      });
      for (const [name, overflow] of Object.entries(measurements)) expect(overflow, name).toBeLessThanOrEqual(1);
      await page.locator('.clue-story').tap();
      await expect(page.locator('.clue-text')).toBeVisible();
    });
  }
});

test('Escape closes one layer at a time and Enter starts the chapter', async ({ page }) => {
  await page.goto('./#brume');
  const chapter = page.getByRole('dialog');
  await expect(chapter).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(chapter).toHaveCount(0);
  await page.keyboard.type('r');
  await page.locator('.bar-title').click();
  await page.locator('.story-actions .ghost').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(chapter).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(chapter).toHaveCount(0);
  await expect(page.locator('.letter:not(:empty)')).toHaveText(['R']);
});

test('letter help quotes each star threshold and only charges on confirmation', async ({ page }) => {
  await openGrid(page);
  const letter = page.locator('.letter-btn');
  await letter.click();
  await expect(page.getByText('Annuler')).toBeFocused();
  await page.keyboard.type('abc');
  await page.keyboard.press('Escape');
  await expect(page.locator('.letter:not(:empty)')).toHaveCount(0);
  const costs = ['Tu passes de 3 à 2 étoiles.', 'Tu gardes 2 étoiles.', 'Tu passes de 2 à 1 étoile.', 'Tu gardes 1 étoile.'];
  for (const [i, cost] of costs.entries()) {
    await expect(letter).toHaveText(i % 2 === 0 ? 'Lettre −1★' : 'Lettre');
    await letter.click();
    await expect(page.locator('.reveal-cost')).toHaveText(cost);
    await expect(page.locator('.revealed')).toHaveCount(i);
    await page.getByRole('button', { name: 'Révéler', exact: true }).click();
    await expect(page.locator('.revealed')).toHaveCount(i + 1);
    await expect(page.locator('.bar-stars')).toHaveAttribute('aria-label', (i < 2 ? 2 : 1) + ' étoiles sur 3');
  }
});

test('physical and on-screen modes override the device and remember the keyboard layout', async ({ page }) => {
  await openGrid(page);
  await expect(page.locator('.clue-list li')).toHaveCount(12);
  await expect(page.locator('.cl-help')).toContainText('Maj + Tab');
  const settings = page.getByRole('button', { name: 'Réglages de la grille' });
  await settings.click();
  await expect(page.locator('.play-panel')).toContainText('Pour Œ, tape O puis E.');
  const mode = page.getByRole('combobox', { name: 'Clavier' });
  const layout = page.getByRole('combobox', { name: 'Disposition à l’écran' });
  await expect(mode).toHaveValue('auto');
  await expect(layout).toHaveValue('azerty');
  await mode.selectOption('screen');
  await layout.selectOption('qwerty');
  await page.keyboard.press('Escape');
  await expect(page.locator('.krow').first()).toHaveText('QWERTYUIOP');
  await page.reload();
  await expect(page.locator('.krow').first()).toHaveText('QWERTYUIOP');
  await page.locator('[data-k="Q"] .hpad').click();
  await expect(page.locator('.letter:not(:empty)')).toHaveText(['Q']);
  await settings.click();
  await layout.selectOption('azerty');
  await mode.selectOption('physical');
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.setViewportSize({ width: 720, height: 900 });
  await expect(page.locator('.keyboard')).toHaveCount(0);
  await page.keyboard.press('r');
  await expect(page.locator('.letter:not(:empty)')).toHaveText(['Q', 'R']);
  await settings.click();
  await mode.selectOption('auto');
  await page.keyboard.press('Escape');
  await expect(page.locator('.krow').first()).toHaveText('AZERTYUIOP');
});

test('mute in the puzzle restores the previous mix even after a reload', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('kaelith:music', 'off');
    localStorage.setItem('kaelith:voices', 'muettes');
  });
  await openGrid(page);
  await page.keyboard.press('ArrowRight');
  const speaker = page.locator('.play-tools .sound-btn');
  await expect(speaker).toHaveAttribute('aria-label', 'Couper le son');
  await speaker.click();
  await expect(speaker).toHaveAttribute('aria-label', 'Activer le son');
  await page.reload();
  await expect(speaker).toHaveAttribute('aria-label', 'Activer le son');
  await speaker.click();
  await expect(speaker).toHaveAttribute('aria-label', 'Couper le son');
  expect(await page.evaluate(() => ['music', 'sfx', 'voices'].map(k => localStorage.getItem('kaelith:' + k))))
    .toEqual(['off', 'on', 'muettes']);
});

test('typing immediately restores the clue and the book remembers the fragment', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openGrid(page);
  await expect(page.locator('.read-fragment')).toHaveCount(0);
  await page.keyboard.type('REGARD');
  await expect(page.locator('.story-word')).toHaveText('Regard');
  const fragment = await page.locator('.story-line').innerText();
  await page.locator('[data-k="C"] .hpad').click();
  await expect(page.locator('.clue-label')).toHaveText('6 horizontal', { timeout: 700 });
  await expect(page.locator('.active .letter:not(:empty)')).toHaveText(['C']);
  await page.reload();
  await page.locator('.read-fragment').click();
  await expect(page.locator('.reading-line')).toHaveText(fragment);
  await page.keyboard.type('xyz');
  await page.keyboard.press('Escape');
  await expect(page.locator('.reading-line')).toHaveCount(0);
  await expect(page.locator('.letter:not(:empty)')).toHaveCount(7);
});

test('reading the final fragment pauses the ending until the book closes', async ({ page }) => {
  const { id, puzzle } = ISLANDS[0]!;
  const gap = puzzle.cells.find(c => c?.across && !c.down)!;
  const entries = puzzle.cells.map(c => c === gap ? '' : c?.solution ?? '');
  await page.clock.install();
  await openGrid(page, id, { seen: [id], islands: { [id]: { entries, revealed: [] } } });
  await page.keyboard.press(gap.solution);
  await expect(page.locator('.moment-text')).toHaveCSS('color', 'rgb(27, 31, 59)');
  await page.locator('.read-fragment').click();
  await page.clock.fastForward(16_000);
  await page.clock.fastForward(500);
  await expect(page.locator('.reading-line')).toHaveText(puzzle.wordById.get(gap.across!)!.fragment);
  await expect(page.locator('.finale-stage, .outro')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.locator('.finale-stage')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.outro')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.restart-btn')).toBeVisible();
});

test('zoom follows the cursor without moving the keyboard on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openGrid(page);
  const settings = page.getByRole('button', { name: 'Réglages de la grille' });
  await settings.click();
  await page.getByLabel('Agrandir la grille').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('.cursor')).toHaveCSS('width', '44px');
  await page.reload();
  await expect(page.locator('.cursor')).toHaveCSS('width', '44px');
  const keyboard = await page.locator('.keyboard').boundingBox();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await expect(page.locator('.cursor')).toBeInViewport({ ratio: 0.99 });
  }
  expect(await page.locator('.stage').evaluate(el => el.scrollTop + el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.locator('.keyboard').boundingBox()).toEqual(keyboard);
  await settings.click();
  await page.getByLabel('Agrandir la grille').uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('.board')).toBeInViewport({ ratio: 0.99 });
});
