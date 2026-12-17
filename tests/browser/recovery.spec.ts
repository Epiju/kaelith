import { expect, test } from '@playwright/test';
import { SAVE_KEY } from '../../src/engine/progress.ts';
import { offlineTest } from './offline.ts';

test('production ignores the atelier URL and session flag', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('kaelith:atelier', '1'));
  await page.goto('./#atelier');
  await expect(page.locator('.island-btn.locked')).toHaveCount(5);
  await page.goto('./#fin');
  await expect(page.locator('.island-btn.locked')).toHaveCount(5);
  await expect(page.locator('.finale-nav')).toHaveCount(0);
});

offlineTest('a confirmed travel code survives a cold offline start and a damaged local save', async ({ page, context, site }) => {
  await page.goto('./#voyage=MIEL-CANNELLE');
  await page.locator('.voyage-preview').getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.locator('.island-btn.done')).toHaveCount(2);
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated');
  await expect.poll(() => page.evaluate(key => new Promise<boolean>((resolve, reject) => {
    const open = indexedDB.open('kaelith');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('save').objectStore('save').get(key);
      read.onsuccess = () => resolve(!!read.result && read.result === localStorage.getItem(key));
      read.onerror = () => reject(read.error);
      db.close();
    };
  }), SAVE_KEY)).toBe(true);

  await page.evaluate(key => localStorage.setItem(key, '{'), SAVE_KEY);
  await page.close();
  await site.close();
  const reopened = await context.newPage();
  await reopened.goto('./#carte');
  await expect(reopened.locator('.island-btn.done')).toHaveCount(2);
  await reopened.evaluate(key => localStorage.removeItem(key), SAVE_KEY);
  await reopened.reload();
  await expect(reopened.locator('.island-btn.done')).toHaveCount(2);
  await reopened.locator('.island-btn').nth(2).click();
  await reopened.locator('.story-actions .big').click();
  await expect(reopened.locator('.cursor')).toBeVisible();
});
