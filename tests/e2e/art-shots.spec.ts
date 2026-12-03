// Pictures of the Learn slides with the lesson art, for looking at by eye. Only runs when asked:
//   E2E_SHOTS=1 npx playwright test tests/e2e/art-shots.spec.ts
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_SHOTS, 'set E2E_SHOTS=1 to take the lesson art pictures');

test('learn slides with lesson art', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await page.goto('/');
  await page.getByRole('heading', { name: 'Ace the final.' }).waitFor();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/art-signin-${info.project.name}.png` });
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Practice questions' }).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/art-home-${info.project.name}.png` });
  await page.getByRole('button', { name: /Visualize code/ }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/art-home-cards-${info.project.name}.png` });
  await page.getByRole('button', { name: /Practice questions/ }).first().click();
  const score = page.getByRole('heading', { name: /^\d+ of \d+/ });
  for (let k = 0; k < 80 && !(await score.isVisible()); k++) await page.getByRole('button', { name: /^Skip/ }).first().click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/art-score-mid-${info.project.name}.png` });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/art-score-${info.project.name}.png` });
  await page.locator('.halo-card').screenshot({ path: `test-results/art-score-card-${info.project.name}.png` });
  await page.goto('/');
  await page.getByRole('button', { name: /^Account/ }).click();
  await page.getByRole('menuitem', { name: /feedback/i }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/art-feedback-${info.project.name}.png` });
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await expect(page.getByLabel('Lesson slides')).toBeVisible();
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `test-results/art-slide-1-${info.project.name}.png` });
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/art-tryit-${info.project.name}.png` });
  await page.getByRole('tab', { name: /Learn/ }).or(page.getByRole('button', { name: /Learn/ })).first().click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/art-slide-4-${info.project.name}.png` });
});
