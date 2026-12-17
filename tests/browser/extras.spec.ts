import { expect, test, type Page } from '@playwright/test';
import { ISLANDS } from '../../src/data.ts';
import { SAVE_KEY, type Save } from '../../src/engine/progress.ts';
import { BADGES } from '../../src/game/badges.ts';
import { MINI } from '../../src/game/mini.ts';
import { applyCode, travelCode } from '../../src/game/passcode.ts';
import { FINALE } from '../../src/story/text.ts';

const finished = (stars = 3) => applyCode({ islands: {}, seen: ['opening'] }, ISLANDS, Array(6).fill(stars));
const badges = Object.fromEntries(BADGES.map(b => [b.id, '2026-12-25']));

async function start(page: Page, hash: string, save: Save) {
  await page.addInitScript(({ key, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  }, { key: SAVE_KEY, save });
  await page.goto('./#' + hash);
}

const saved = (page: Page): Promise<Save> => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);

test('the secret stays hidden until the drawing is unfolded', async ({ page }) => {
  await start(page, MINI.id, { ...finished(2), finalePage: FINALE.length });
  await expect(page.locator('.souvenirs')).toBeVisible();
  await expect(page.locator('.puzzle')).toHaveCount(0);
  await expect(page.getByText('La grille secrète')).toHaveCount(0);
  await page.goto('./#fin');
  await page.locator('.emb-link').click();
  await expect(page.locator('.sketch')).toHaveCount(0);
  await page.getByText('Un coin de papier dépasse…').click();
  await expect(page.getByRole('img', { name: /Dessin d’Ashaël/ })).toBeVisible();
  await page.getByText('Replier le dessin').click();
  await expect(page.locator('.sketch')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.emb-back')).toHaveCount(0);
  await page.goto('./#souvenirs');
  await expect(page.getByText('La grille secrète')).toBeVisible();
});

test.describe('the miniature on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });

  test('plays through the bonus offline, reopens and restarts independently', async ({ page }) => {
    await start(page, 'fin', { ...finished(2), badges, finalePage: FINALE.length });
    await page.locator('.emb-link').tap();
    await page.locator('.fold-paper').tap();
    await page.getByText('Ouvrir la grille secrète').tap();
    await page.locator('.mini-card .big').tap();
    await expect(page.locator('.gold, .sock-trail')).toHaveCount(0);
    await expect(page.locator('.bar-prog')).toContainText('0/5');
    const before = await saved(page);
    const type = async (word: string) => {
      for (const key of word) await page.locator(`[data-k="${key}"] .hpad`).tap();
    };
    await type(MINI.puzzle.words[0]!.answer);
    await expect.poll(async () => (await saved(page)).bonus?.found).toHaveLength(1);
    await page.reload();
    await expect(page.locator('.bar-prog')).toContainText('1/5');
    await page.context().setOffline(true);
    for (const word of MINI.puzzle.words.slice(1)) await type(word.answer);
    await expect(page.locator('#mini-title')).toHaveText('Cinq sur cinq !');
    const after = await saved(page);
    expect(after.bonus?.doneAt).toBeTruthy();
    expect(after.islands).toEqual(before.islands);
    expect(after.stats).toEqual(before.stats);
    expect(after.badges).toEqual(before.badges);
    expect(after.finalePage).toBe(before.finalePage);
    expect(travelCode(after, ISLANDS)).toBe(travelCode(before, ISLANDS));
    await page.locator('.mini-card .big').tap();
    await expect(page.locator('.page-head')).toContainText('12 étoiles sur 18');
    await page.getByText('La grille secrète').tap();
    await page.locator('.restart-btn').tap();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Recommencer', exact: true }).tap();
    await expect(page.locator('.bar-prog')).toContainText('0/5');
    await expect.poll(async () => (await saved(page)).bonus?.entries.some(Boolean)).toBe(false);
    expect((await saved(page)).islands).toEqual(before.islands);
  });
});

test('the tavern displays the collected items, scarf and hat after the last page', async ({ page }) => {
  await start(page, '', { ...finished(), badges });
  await page.locator('.tap-to-start').click();
  const image = page.locator('.title-stage .living');
  await expect(image).toHaveAttribute('aria-label', /parchemin.*lattés.*lanterne.*grimoire.*vingt faces.*Sept Enfers.*chaussette.*écharpe.*bonnet/);
  await expect(image.locator('canvas')).toBeVisible();
});

test('the personal note needs three stars on all six islands', async ({ page }) => {
  await start(page, 'souvenirs', applyCode({ islands: {} }, ISLANDS, [3, 3, 2, 3, 3, 3]));
  await expect(page.locator('.page-head')).toContainText('17 étoiles');
  await expect(page.locator('.perfect-note')).toHaveCount(0);
  await page.goto('./#voyage=' + travelCode(finished(), ISLANDS));
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await expect(page.locator('.map .perfect-note')).toContainText('Alice');
  await page.goto('./#souvenirs');
  await expect(page.locator('.perfect-note')).toContainText('Julien');
});

test('snow starts at local midnight on the 24th, respects reduced motion and clears on the 26th', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 23, 59, 30) });
  await start(page, 'carte', { islands: {} });
  await expect(page.locator('.map')).toBeVisible();
  const snow = page.locator('.christmas-snow');
  await expect(snow).toHaveCount(0);
  await page.clock.fastForward(32_000);
  await expect(snow).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(snow).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.fastForward(86_400_000);
  await expect(snow).toBeVisible();
  await page.clock.fastForward(86_400_000);
  await expect(snow).toHaveCount(0);
});

test('only the full set of badges unlocks the curtain call', async ({ page }) => {
  const almost = { ...badges };
  delete almost.pets;
  await start(page, 'souvenirs', { islands: {}, badges: almost, seen: ['opening'] });
  const button = page.getByRole('button', { name: 'Voir la scène bonus' });
  await expect(page.locator('.badge-cell.earned')).toHaveCount(17);
  await expect(button).toHaveCount(0);
  await page.evaluate(({ key, badges }) => localStorage.setItem(key, JSON.stringify({ islands: {}, badges })), { key: SAVE_KEY, badges });
  await page.reload();
  await button.click();
  await expect(page.getByRole('dialog', { name: 'Un dernier rappel' })).toBeVisible();
  await expect(page.locator('.encore canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.encore')).toHaveCount(0);
  await button.click();
  await page.getByRole('button', { name: 'Retour aux souvenirs' }).click();
  await expect(page.locator('.encore')).toHaveCount(0);
});

test('the music player starts and stops the synthesizer and cycles through all six bands', async ({ page }) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    let notes = 0;
    OscillatorNode.prototype.start = function (when) {
      document.documentElement.dataset.notes = String(++notes);
      start.call(this, when);
    };
  });
  await start(page, 'souvenirs', { islands: {} });
  const player = page.locator('.music-box');
  const track = player.getByRole('combobox');
  const play = player.locator('.music-play');
  const notes = () => page.evaluate(() => Number(document.documentElement.dataset.notes ?? 0));
  await expect(track.locator('option')).toHaveCount(9);
  await play.click();
  await expect.poll(notes).toBeGreaterThan(0);
  await player.getByLabel('Morceau précédent').click();
  await expect(track).toHaveValue('8');
  await player.getByLabel('Morceau suivant').click();
  await expect(track).toHaveValue('0');
  for (const island of ISLANDS) await track.selectOption({ label: island.name });
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await play.click();
  await expect(play).toHaveText('Écouter');
  const stopped = await notes();
  await page.waitForTimeout(950);
  expect(await notes()).toBe(stopped);
  await page.getByLabel('Retour au menu').click();
  await expect(player).toHaveCount(0);
});
