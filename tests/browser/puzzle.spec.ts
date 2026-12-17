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
