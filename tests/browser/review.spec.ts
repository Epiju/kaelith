import { expect, test, type Page } from '@playwright/test';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';
import { initialState, typeLetter } from '../../src/engine/puzzle.ts';
import { applyCode } from '../../src/game/passcode.ts';

async function open(page: Page, seed: Save = { islands: {}, seen: ['brume'] }, hash = 'brume') {
  await page.addInitScript(({ key, seed }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
  }, { key: SAVE_KEY, seed });
  await page.goto('./#' + hash);
}

const saved = (page: Page): Promise<Save> => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);

test('leaving the erase button cancels the hold even when the release lands on Cancel', async ({ page }) => {
  await page.clock.install();
  await open(page, applyCode({ islands: {}, seen: ['opening'] }, ISLANDS, [3, 2]), 'intro');
  await page.locator('.tap-to-start').click();
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByText('Tout effacer, comme au premier jour').click();
  const hold = page.locator('.hold');
  await hold.focus();
  await page.keyboard.down('Space');
  await expect(hold).toHaveClass(/held/);
  await page.keyboard.press('Tab');
  await page.keyboard.up('Space');
  await expect(page.locator('.erase-all .ghost')).toBeFocused();
  await page.clock.fastForward(2300);
  expect(Object.keys((await saved(page)).islands)).toEqual(['brume', 'tapis']);
  await hold.focus();
  await page.keyboard.down('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(hold).not.toHaveClass(/held/);
  await page.keyboard.up('Enter');
  // A deliberate uninterrupted hold still clears both copies.
  await page.keyboard.down('Space');
  await page.clock.fastForward(2100);
  await page.keyboard.up('Space');
  await expect(page.locator('.tap-to-start')).toBeVisible();
  expect((await saved(page)).islands).toEqual({});
});

test('Escape lets Tab reach controls and returns to clue navigation', async ({ page }) => {
  await open(page);
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.bar button').first()).toBeFocused();
  for (const selector of ['.play-tools button:last-child', '.diddy-btn', '.letter-btn']) {
    const control = page.locator(selector);
    for (let i = 0; i < 12 && !await control.evaluate(el => el === document.activeElement); i++)
      await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
  await page.keyboard.press('Space');
  await expect(page.locator('.play-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.play-panel')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.cursor')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.clue-label')).toHaveText('6 horizontal');
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.clue-label')).toHaveText('4 horizontal');
});

test('the hint bubble clears on discovery and an assisted word cannot start a streak', async ({ page }) => {
  await open(page);
  await page.locator('.diddy-btn').click();
  await expect(page.locator('.diddy-bubble')).toBeVisible();
  await page.keyboard.type('REGARD');
  await expect(page.locator('.moment-word')).toHaveText('Regard');
  await expect(page.locator('.diddy-bubble')).toHaveCount(0);
  await page.keyboard.type('CRISTALOUI');
  await expect.poll(async () => (await saved(page)).stats?.words).toBe(3);
  expect((await saved(page)).stats?.bestCombo).toBe(2);
  expect((await saved(page)).badges?.fairy).toBeFalsy();
  await page.keyboard.type('BRUME');
  await expect.poll(async () => (await saved(page)).badges?.fairy).toBeTruthy();
});

test('a second free hint is saved before typing either answer', async ({ page }) => {
  await open(page);
  await page.locator('.diddy-btn').click();
  await page.keyboard.press('Tab');
  await page.locator('.diddy-btn').click();
  await expect.poll(async () => (await saved(page)).islands.brume?.assisted).toHaveLength(2);
  await page.reload();
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('REGARDCRISTALOUI');
  await expect(page.locator('.bar-prog')).toContainText('3/12');
  expect((await saved(page)).stats?.bestCombo).toBe(1);
});

for (const kind of ['clue', 'letter']) {
  test(`assistance by ${kind} is remembered after reloading the grid`, async ({ page }) => {
    await open(page);
    if (kind === 'clue') await page.locator('.diddy-btn').click();
    else {
      await page.locator('.letter-btn').click();
      await page.getByRole('button', { name: 'Révéler', exact: true }).click();
    }
    await page.reload();
    await expect(page.locator('.cursor')).toBeVisible();
    // Reveal can land anywhere, including on a crossing.
    await page.keyboard.type('REGARDCRISTALOUI');
    await expect(page.locator('.bar-prog')).toContainText('3/12');
    expect((await saved(page)).stats?.bestCombo).toBeLessThanOrEqual(2);
    expect((await saved(page)).badges?.fairy).toBeFalsy();
  });
}

test('a newer IndexedDB copy survives a full local store and resyncs when space returns', async ({ page }) => {
  await open(page);
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('RE');
  await page.addInitScript(key => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (this === localStorage && k === key && sessionStorage.full)
        throw new DOMException('Full', 'QuotaExceededError');
      put.call(this, k, v);
    };
  }, SAVE_KEY);
  await page.evaluate(() => { sessionStorage.full = '1'; });
  await page.reload();
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('GARD');
  await expect(page.locator('.bar-prog')).toContainText('1/12');
  expect((await saved(page)).islands.brume!.entries.filter(Boolean)).toEqual(['R', 'E']);
  await expect.poll(() => page.evaluate(key => new Promise<number>((resolve, reject) => {
    const open = indexedDB.open('kaelith');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('save').objectStore('save').get(key);
      read.onsuccess = () => resolve(JSON.parse(read.result || '{}').islands?.brume?.entries.filter(Boolean).length ?? 0);
      read.onerror = () => reject(read.error);
      db.close();
    };
  }), SAVE_KEY)).toBe(6);
  await page.reload();
  await expect(page.locator('.bar-prog')).toContainText('1/12');
  await page.evaluate(() => sessionStorage.removeItem('full'));
  await page.reload();
  await expect(page.locator('.bar-prog')).toContainText('1/12');
  expect((await saved(page)).islands.brume!.entries.filter(Boolean).join('')).toBe('REGARD');
});

test.describe('typing a prefilled ending on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const [index, { id, puzzle }] of ISLANDS.entries()) {
    test(`${id} keeps every trailing crossing caption readable`, async ({ page }) => {
      const seed = applyCode({ islands: {}, seen: [id] }, ISLANDS, Array(index).fill(3));
      let state = initialState(puzzle);
      let checked = 0;
      for (const word of puzzle.words) {
        const entries = state.entries;
        let tail = 0;
        for (const key of word.answer) {
          state = typeLetter(puzzle, state, key);
          tail = Math.max(tail, state.tail?.length ?? 0);
        }
        if (!tail) continue;
        seed.islands[id] = { entries, revealed: [] };
        if (!checked++) await open(page, seed, id);
        else {
          await page.evaluate(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), { key: SAVE_KEY, seed });
          await page.reload();
        }
        await expect(page.locator('.clue-body')).toContainText(word.clue);
        await page.keyboard.type(word.answer.slice(0, -tail));
        await expect(page.locator('.story-word')).toHaveText(word.display);
        for (const key of word.answer.slice(-tail)) await page.locator(`[data-k="${key}"] .hpad`).tap();
        await expect(page.locator('.story-line')).toHaveText(word.fragment);
        await expect(page.locator('.story-line')).toBeInViewport();
        expect((await saved(page)).islands[id]!.entries).toEqual(state.entries);
      }
      expect(checked).toBe([2, 4, 4, 2, 3, 1][index]);
    });
  }
});
