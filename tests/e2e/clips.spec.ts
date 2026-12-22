// Every unit on the path opens with Pip acting out its idea. Each clip has to load and really play, on every size.
import { expect, test } from '@playwright/test';
import { conceptOrder, concepts } from '../../src/curriculum';
import { signInApi, skipTour } from './account';

test('every unit’s clip loads and plays', async ({ page }) => {
  test.setTimeout(120_000);
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.locator('.stone-current').waitFor();
  await page.waitForTimeout(1500); // the path scrolls itself to the current lesson first
  for (const [i, id] of conceptOrder.entries()) {
    const unit = page.locator('[data-unit]').nth(i);
    const video = unit.locator('.pip-clip video');
    await video.scrollIntoViewIfNeeded();
    const at = () => video.evaluate((v: HTMLVideoElement) => (v.error || !v.videoWidth ? 0 : v.currentTime));
    await expect.poll(at, { message: `${concepts[id].title}: the clip never started`, timeout: 15_000 }).toBeGreaterThan(0.2);
  }
});
