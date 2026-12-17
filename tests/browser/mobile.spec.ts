import { expect, test } from '@playwright/test';
import { SAVE_KEY } from '../../src/engine/progress.ts';

test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 1 });

for (const [width, height] of [[320, 568], [390, 844], [667, 375]] as const) {
  test(`mobile grid, clue and keyboard at ${width}×${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await page.addInitScript(key => {
      localStorage.setItem(key, JSON.stringify({ islands: {}, seen: ['brume'] }));
    }, SAVE_KEY);
    await page.goto('./#brume');
    await expect(page.locator('.cursor')).toBeVisible();
    // The animated background is independent of the responsive layout.
    await page.addStyleTag({ content: '.top-scene canvas { visibility: hidden !important }' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`grid-${width}.png`, {
      animations: 'disabled',
      maxDiffPixelRatio: 0.003,
    });
  });
}
