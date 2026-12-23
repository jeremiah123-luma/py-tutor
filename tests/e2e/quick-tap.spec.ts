// People tap again before a page has finished opening. That tap must land: once, on what they tapped.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

test('a tap while the lesson is still opening is not lost', async ({ page }, info) => {
  test.skip(info.project.name === 'laptop', 'touch');
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /, next up$/ }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Open the whole lesson' }).tap();
  const step = page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Example$/ });
  await step.waitFor();
  const r = (await step.boundingBox())!;
  await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  await expect(step).toHaveAttribute('aria-current', 'step', { timeout: 3000 });
});
