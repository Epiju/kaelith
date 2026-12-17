import { expect, test } from '@playwright/test';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';
import { CHRISTMAS, DIDDY_LETTERS, FINALE } from '../../src/story/text.ts';

test('a new voyage displays every discovery and reaches the Christmas letter', async ({ page }) => {
  test.setTimeout(360_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.install();
  await page.goto('./');
  await page.locator('.tap-to-start').click();
  await page.getByRole('button', { name: 'Passer l’introduction' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.menu .primary').click();
  await page.getByText('Déplier le parchemin').click();
  await page.getByText('Partir à la recherche des mots').click();
  await expect(page.locator('.quick-start')).toBeVisible();
  await page.keyboard.press('Enter');

  for (const [index, island] of ISLANDS.entries()) {
    await test.step(island.name, async () => {
      await expect(page.locator('.island-btn.done')).toHaveCount(index);
      await page.locator('.island-btn').nth(index).click();
      await page.locator('.story-actions .big').click();
      for (const word of island.puzzle.words) {
        await expect(page.locator('.clue-body')).toContainText(word.clue);
        // Include all pre-filled crossings. No Tab, cursor movement or direct save edits.
        await page.keyboard.type(word.answer);
        await expect(page.locator('.moment-word')).toHaveText(word.display);
        const fragment = page.locator('.moment-text');
        await expect(fragment).toHaveText(word.fragment);
        await expect(fragment).toBeInViewport({ ratio: 1 });
        await page.locator('.moment').click();
        await page.clock.fastForward(500);
        await expect(page.locator('.moment')).toHaveCount(0);
      }
      await page.locator('.finale-skip').click();
      await expect(page.locator('.outro-stars')).toHaveAttribute('aria-label', '3 étoiles sur 3');
      await page.clock.fastForward(20_000);
      await page.locator('.outro .story-actions .big').click();
    });
  }

  for (const scene of FINALE) {
    await expect(page.locator('.page-text')).toHaveText(scene.text.replace(/\[\[|\]\]/g, ''));
    await page.clock.fastForward(500);
    await page.getByText('Suivant', { exact: true }).click();
  }
  await expect(page.locator('.delivery p')).toHaveText(DIDDY_LETTERS.enfers);
  await page.clock.fastForward(500);
  await page.getByText('Ouvrir le parchemin').click();
  await expect(page.locator('.missive p')).toHaveText([CHRISTMAS.greeting, ...CHRISTMAS.lines, CHRISTMAS.signature]);
  // The letter records its completion in a post-render effect.
  const readSave = (): Promise<Save> => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  await expect.poll(async () => (await readSave()).stats?.finale).toBe(true);
  const save = await readSave();
  expect(ISLANDS.map(({ id }) => save.islands[id]?.best)).toEqual(ISLANDS.map(() => 3));
});
