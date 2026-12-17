import { offlineTest } from './offline.ts';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';
import { applyCode } from '../../src/game/passcode.ts';
import { CHRISTMAS, DIDDY_LETTERS, FINALE } from '../../src/story/text.ts';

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
  await expect(page.getByRole('img', { name: 'Le fil d’or : ÉTOILE' })).toBeVisible();
  await page.getByText('Reprendre à la page 2').click();
  await expect(dots).toHaveAttribute('aria-label', /^Page 2 /);
  await page.getByText('Archipel', { exact: true }).click();
  await page.getByText('Relire le chapitre 11 du début').click();
  await expect(dots).toHaveAttribute('aria-label', /^Page 1 /);
  expect((await saved(page)).finalePage).toBe(0);
});

test('the final crossword leads through all fourteen pages to the delivery and Christmas letter', async ({ page }) => {
  test.setTimeout(60_000);
  const { id, puzzle } = ISLANDS.at(-1)!;
  const gap = puzzle.cells.find(c => c?.across && !c.down)!;
  const save = applyCode({ islands: {}, seen: [id] }, ISLANDS, [3, 3, 3, 3, 3]);
  save.islands[id] = { entries: puzzle.cells.map(c => c === gap ? '' : c?.solution ?? ''), revealed: [] };
  await start(page, id, save);
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.press(gap.solution);
  await page.locator('.moment').click();
  await page.locator('.finale-skip').click();
  await expect(page.locator('.outro .spell')).toContainText('Une tong. Une seule.');
  await page.getByText('Lire le chapitre 11', { exact: true }).click({ timeout: 15_000 });
  for (const scene of FINALE) {
    await expect(page.locator('.page-text')).toHaveText(scene.text.replace(/\[\[|\]\]/g, ''));
    // Hold each click long enough to clear the double-tap guard between pages.
    await page.getByText('Suivant', { exact: true }).click({ delay: 450 });
  }
  await expect(page.locator('.delivery')).toContainText('Pour Alice');
  await expect.poll(async () => (await saved(page)).badges?.sock).toBeTruthy();
  await page.getByText('Ouvrir le parchemin').click({ delay: 450 });
  await expect(page.locator('.missive p').last()).toHaveText('Julien');
  await expect.poll(async () => (await saved(page)).badges?.finale).toBeTruthy();
});

test('the last page, Diddy’s delivery and the letter can all be bookmarked and reread', async ({ page }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, 'fin', { ...save, finalePage: FINALE.length - 1 });
  await expect(page.locator('.ink-star.finished .ink-light')).toHaveCSS('opacity', '1');
  await expect(page.locator('.ink-star.finished .blot')).toHaveCSS('opacity', '0');
  await page.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(page.locator('.delivery p')).toHaveText(DIDDY_LETTERS.enfers);
  await expect(page.locator('.missive')).toHaveCount(0);
  expect((await saved(page)).stats?.finale).toBeFalsy();
  await page.reload();
  await expect(page.locator('.delivery')).toBeVisible();
  await page.getByText('Archipel', { exact: true }).click();
  await page.getByText('Retrouver Diddy').click();
  await page.getByText('Ouvrir le parchemin').click();
  const letter = [CHRISTMAS.greeting, ...CHRISTMAS.lines, CHRISTMAS.signature];
  await expect(page.locator('.missive p')).toHaveText(letter);
  await expect.poll(async () => (await saved(page)).stats?.finale).toBe(true);
  await page.reload();
  await expect(page.locator('.missive p')).toHaveText(letter);
  await page.getByText('Relire', { exact: true }).click();
  await expect(page.locator('.finale-nav .dots')).toHaveAttribute('aria-label', /^Page 1 /);
  await expect(page.locator('.ink-star:not(.finished) .blot')).toBeVisible();
});

test('the mailbox preserves the surprise until the end of the tapestry', async ({ page }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [3, 3, 3, 3, 3, 3]);
  await start(page, 'carte', { ...save, finalePage: FINALE.length - 1 });
  const mail = page.getByRole('button', { name: /Le courrier de Diddy/ });
  await mail.click();
  await expect(page.locator('.paw-letter')).toHaveCount(5);
  await page.getByText('Fermer', { exact: true }).click();
  await page.getByText('Reprendre à la page 14').click();
  await page.getByText('Suivant', { exact: true }).click();
  await page.locator('.delivery').waitFor();
  await page.getByText('Archipel', { exact: true }).click();
  await mail.click();
  await expect(page.locator('.paw-letter')).toHaveCount(6);
  await expect(page.locator('.paw-letter').first()).toContainText('Pour Alice');
});

offlineTest('a legacy letter bookmark opens both downloadable PNG keepsakes offline', async ({ page, site }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
  await start(page, 'fin', { ...save, finalePage: 14 });
  await expect(page.locator('.missive > :last-child')).toHaveText('Julien');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated');
  await site.close();
  for (const [label, filename] of [
    ['Garder un souvenir de notre aventure', 'kaelith-noel-2026.png'],
    ['Télécharger la lettre de Noël', 'lettre-pour-alice.png'],
  ] as const) {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: label }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(filename);
    const png = await readFile(await file.path());
    expect(png.toString('ascii', 1, 4)).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1440, 1800]);
  }
});

test('a stalled font request cannot leave both keepsake buttons disabled', async ({ page }) => {
  const save = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
  await start(page, 'fin', { ...save, finalePage: 14 });
  await expect(page.locator('.missive')).toBeVisible();
  await page.evaluate(() => { document.fonts.load = () => new Promise(() => {}); });
  const download = page.waitForEvent('download', { timeout: 6000 });
  await page.locator('.keepsakes button').first().click();
  expect((await download).suggestedFilename()).toBe('kaelith-noel-2026.png');
  await expect(page.locator('.keepsakes button:enabled')).toHaveCount(2);
});

test.describe('optional sock trail', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('each discovery works by touch without asking for help', async ({ page }) => {
    const save = applyCode({ islands: {} }, ISLANDS, [3, 3, 3, 3, 3, 3]);
    for (const island of Object.values(save.islands)) island.entries = [];
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, 'brume', save);
    const lines = ['Une piste !', 'Fausse alerte. C’est une écharpe.', 'Nous ne parlerons plus de cet incident.',
      'Portrait-robot.', 'Suspect n° 8.', 'WOUF !!!'];
    for (const [i, { id }] of ISLANDS.entries()) {
      if (i) await page.goto('./#' + id);
      await page.locator(`.isl-${id} .sock-trail`).tap();
      await expect(page.locator('.diddy-bubble')).toHaveText(lines[i]!);
      const after = await saved(page);
      expect(after.stats?.secrets).toBe(i + 1);
      expect(after.islands[id]?.usedClue).toBeFalsy();
      expect(after.islands[id]?.revealed).toEqual([]);
    }
  });
});

test('the optional thread on the noticeboard preserves an unassisted combo', async ({ page }) => {
  await start(page, 'brume', { islands: {}, seen: ['brume'] });
  await expect(page.locator('.cursor')).toBeVisible();
  await page.keyboard.type('REGARD');
  await page.locator('.moment').click();
  await page.getByRole('button', { name: 'Un fil rouge sur le mur' }).click();
  await expect(page.locator('.diddy-bubble')).toHaveText('Une piste !');
  await page.keyboard.type('CRISTAL');
  await expect.poll(async () => (await saved(page)).stats?.bestCombo).toBe(2);
  expect((await saved(page)).islands.brume?.usedClue).toBeFalsy();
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

test('Enter opens the original parchment, then one page of help leads to the map', async ({ page }) => {
  await start(page, 'lettre', { islands: {} });
  await expect(page.locator('.prologue .page-keys')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.missive')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.quick-start')).toContainText('Les accents sont facultatifs. Pour Œ, tape O puis E.');
  await page.keyboard.press('Enter');
  await expect(page.locator('.island-btn').first()).toBeVisible();
  expect((await saved(page)).seen).toEqual(expect.arrayContaining(['prologue', 'howto']));
});

test('the complete tutorial is still available and supports Enter and Escape', async ({ page }) => {
  await start(page, 'lettre', { islands: {} });
  await page.locator('.story-actions .big').click();
  await page.getByText('Partir à la recherche des mots').click();
  await page.getByText('Voir les cinq étapes').click();
  await expect(page.locator('.howto-head')).toContainText('1 sur 5');
  await page.keyboard.press('Enter');
  await expect(page.locator('.howto-head')).toContainText('2 sur 5');
  await page.keyboard.press('Escape');
  await expect(page.locator('.island-btn').first()).toBeVisible();
});

test('Enter turns one page in Chapter 11 and respects focused controls', async ({ page }) => {
  await start(page, 'fin', applyCode({ islands: {} }, ISLANDS, [3, 3, 3, 3, 3, 3]));
  const dots = page.locator('.finale-nav .dots');
  await expect(dots).toHaveAttribute('aria-label', /^Page 1 /);
  await page.locator('.sound-btn').focus();
  await page.keyboard.press('Enter');
  await expect(dots).toHaveAttribute('aria-label', /^Page 1 /);
  await page.locator('.sound-btn').blur();
  await page.keyboard.press('Enter');
  await expect(dots).toHaveAttribute('aria-label', /^Page 2 /);
});

test('Escape dismisses the travel preview before Options and never applies the code', async ({ page }) => {
  await start(page, '', { islands: {}, seen: ['opening'] });
  await page.locator('.tap-to-start').click();
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByText('J’ai un code de voyage').click();
  await page.locator('#code-in').fill('NEIGE · HIBOU');
  await page.locator('#code-in').press('Enter');
  await expect(page.locator('.voyage-preview')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.voyage-preview')).toHaveCount(0);
  await expect(page.locator('#code-in')).toHaveValue('NEIGE · HIBOU');
  await page.keyboard.press('Escape');
  await expect(page.locator('#opt-title')).toHaveCount(0);
  expect((await saved(page)).islands).toEqual({});
});
