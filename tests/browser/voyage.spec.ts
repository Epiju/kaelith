import { expect, test, type Page } from '@playwright/test';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';
import { applyCode } from '../../src/game/passcode.ts';
import { FINALE } from '../../src/story/text.ts';

async function start(page: Page, hash: string, save: Save) {
  await page.addInitScript(({ key, save }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(save));
  }, { key: SAVE_KEY, save });
  await page.goto('./#' + hash);
}

const saved = (page: Page): Promise<Save> =>
  page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{"islands":{}}'), SAVE_KEY);

test('one tap skips the whole introduction, including a replay', async ({ page }) => {
  await page.goto('./');
  await page.locator('.tap-to-start').click();
  for (const replay of [false, true]) {
    if (replay) {
      await page.getByRole('button', { name: 'Options' }).click();
      await page.getByText('Revoir l’introduction').click();
    }
    await page.getByRole('button', { name: 'Passer l’introduction' }).click();
    await expect(page.locator('.menu .primary')).toBeVisible();
    await expect(page.locator('.film')).toHaveCount(0);
  }
  expect((await saved(page)).seen).toContain('opening');
});

test('the example is invalid and a real code can be previewed and cancelled', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await start(page, '', { islands: {}, seen: ['opening'] });
  await page.locator('.tap-to-start').click();
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByText('J’ai un code de voyage').click();
  const field = page.locator('#code-in');
  const example = (await field.getAttribute('placeholder'))!;
  const answers = ISLANDS.flatMap(island => island.puzzle.words.map(word => word.answer));
  for (const word of example.split(' · ')) expect(answers).not.toContain(word);
  await field.fill(example);
  await page.getByText('Vérifier').click();
  await expect(page.locator('.code-msg')).toBeVisible();
  await field.fill('NEIGE · HIBOU');
  await page.getByText('Vérifier').click();
  const preview = page.locator('.voyage-preview');
  await expect(preview.locator('li')).toHaveCount(4);
  await expect(preview.locator('li span')).toHaveText(['★★★', '★☆☆', '★☆☆', '★☆☆']);
  expect((await saved(page)).islands).toEqual({});
  await preview.getByText('Annuler').click();
  await expect(preview).toHaveCount(0);
  expect((await saved(page)).islands).toEqual({});
  await field.fill('flocon - sapin');
  await field.press('Enter');
  await preview.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.locator('.island-btn.done')).toHaveCount(1);
  expect((await saved(page)).islands.brume?.best).toBe(3);
});

test('a legacy travel link needs confirmation and never downgrades local stars', async ({ page }) => {
  await start(page, 'voyage=MIEL-CANNELLE', applyCode({ islands: {} }, ISLANDS, [3]));
  const preview = page.locator('.voyage-preview');
  await expect(preview.locator('li')).toHaveCount(2);
  expect((await saved(page)).islands.tapis).toBeUndefined();
  await page.keyboard.press('Escape');
  await expect(preview).toHaveCount(0);
  expect((await saved(page)).islands.tapis).toBeUndefined();
  await page.goto('./#voyage=MIEL-CANNELLE');
  await preview.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.locator('.island-btn.done')).toHaveCount(2);
  const result = await saved(page);
  expect(result.islands.brume?.best).toBe(3);
  expect(result.islands.tapis?.best).toBe(3);
  expect(result.badges?.nowand).toBeUndefined();
});

test('successive wrong edits fray the changed letter until corrected', async ({ page }) => {
  await start(page, 'brume', { islands: {}, seen: ['brume'] });
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('REGARX');
  await expect(page.locator('.nudge')).toContainText('Presque');
  await expect(page.locator('.frayed')).toHaveCount(0);
  for (const letter of ['Y', 'Z']) {
    await page.keyboard.press(letter);
    await expect(page.locator('.frayed .letter')).toHaveText(letter);
  }
  await page.keyboard.press('D');
  await expect(page.locator('.bar-prog')).toContainText('1/12');
  await expect(page.locator('.frayed')).toHaveCount(0);
  expect((await saved(page)).stats?.wrong).toBe(3);
});

test('restarting a completed assisted grid preserves the Carnet without granting an unassisted badge', async ({ page }) => {
  const { id, puzzle } = ISLANDS[0]!;
  await start(page, id, applyCode({ islands: {} }, ISLANDS, [2]));
  await page.locator('.restart-btn').click();
  await page.locator('.restart-sheet').getByText('Recommencer', { exact: true }).click();
  await expect(page.locator('.bar-prog')).toContainText('0/12');
  await expect.poll(async () => (await saved(page)).islands[id]?.revealed).toEqual([]);
  await page.goto('./#souvenirs');
  await page.locator('.star-row').first().click();
  await expect(page.locator('.carnet-list .found')).toHaveCount(puzzle.words.length);
  expect((await saved(page)).badges?.nowand).toBeUndefined();
});

test('a free clue survives reload and allows three stars without granting the badge', async ({ page }) => {
  const { id, puzzle } = ISLANDS[0]!;
  const gap = puzzle.cells.find(c => c?.across && !c.down)!;
  const entries = puzzle.cells.map(c => c === gap ? '' : c?.solution ?? '');
  await start(page, id, { seen: [id], islands: { [id]: { entries, revealed: [] } } });
  await page.locator('.diddy-btn').click();
  await expect.poll(async () => (await saved(page)).islands[id]?.usedClue).toBe(true);
  await page.reload();
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.press(gap.solution);
  await page.locator('.moment').click();
  await page.locator('.finale-skip').click();
  await expect(page.locator('.outro-star-words')).toHaveText('Trois étoiles, sans révéler de lettre !');
  const result = await saved(page);
  expect(result.islands[id]?.best).toBe(3);
  expect(result.badges?.nowand).toBeUndefined();
});

test('Chapter 11 resumes after reload, with a separate option to start again', async ({ page }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
  await start(page, 'fin', save);
  const dots = page.locator('.finale-nav .dots');
  await page.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(dots).toHaveAttribute('aria-label', /^Page 2 /);
  await page.reload();
  await expect(dots).toHaveAttribute('aria-label', /^Page 2 /);
  await page.getByText('Archipel', { exact: true }).click();
  await page.getByText('Reprendre à la page 2').click();
  await expect(dots).toHaveAttribute('aria-label', /^Page 2 /);
  await page.getByText('Archipel', { exact: true }).click();
  await page.getByText('Relire le chapitre 11 du début').click();
  await expect(dots).toHaveAttribute('aria-label', /^Page 1 /);
  expect((await saved(page)).finalePage).toBe(0);
});

test('the last page and letter can both be bookmarked and reread', async ({ page }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
  await start(page, 'fin', { ...save, finalePage: FINALE.length - 1 });
  await page.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(page.locator('.missive')).toBeVisible();
  await page.reload();
  await expect(page.locator('.missive')).toBeVisible();
  await page.getByText('Relire', { exact: true }).click();
  await expect(page.locator('.finale-nav .dots')).toHaveAttribute('aria-label', /^Page 1 /);
});

test('Diddy breaks a combo without spending a star', async ({ page }) => {
  await start(page, 'brume', { seen: ['brume'], islands: {} });
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('REGARD');
  await expect(page.locator('.moment-word')).toHaveText('Regard');
  await page.keyboard.type('CRISTAL');
  await expect.poll(async () => (await saved(page)).stats?.bestCombo).toBe(2);
  await page.locator('.diddy-btn').click();
  await expect(page.locator('.diddy-bubble')).toBeVisible();
  await page.keyboard.type('OUI');
  await expect(page.locator('.bar-prog')).toContainText('3/12');
  await expect(page.locator('.bar-stars')).toHaveAttribute('aria-label', '3 étoiles sur 3');
  expect((await saved(page)).stats?.bestCombo).toBe(2);
});
