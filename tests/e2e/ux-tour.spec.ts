// Screenshots of every screen a student sees, for a design review. Only runs when asked:
//   E2E_UXTOUR=1 npx playwright test tests/e2e/ux-tour.spec.ts
import { expect, test, type Page } from '@playwright/test';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_UXTOUR, 'set E2E_UXTOUR=1 to take the review screenshots');
test.setTimeout(5 * 60_000);

const dir = process.env.E2E_UXTOUR_DIR ?? 'test-results/ux';

test('every screen', async ({ page }, info) => {
  const p = info.project.name;
  let n = 0;
  const shot = async (name: string, full = true) => {
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${dir}/${p}-${String(++n).padStart(2, '0')}-${name}.png`, fullPage: full });
  };
  const home = async () => {
    await page.evaluate(() => Object.keys(localStorage).filter((k) => /^py-tutor\.(open|drill|practice)\./.test(k)).forEach((k) => localStorage.removeItem(k)));
    await page.goto('/');
    await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  };
  const tab = (label: string) => page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: new RegExp(`${label}$`) }).click();

  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in the review' }));
  await skipTour(page);
  await signInApi(page, process.env.E2E_URL ? undefined : `e2e-ux-${p}`);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  await shot('home');
  await page.getByRole('button', { name: /^Topics/ }).click();
  await shot('topics-menu', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Account:/ }).click();
  await shot('account-menu', false);
  await page.keyboard.press('Escape');

  // a lesson, every step
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.waitForTimeout(1500);
  await shot('learn', false);
  await tab('Example');
  await shot('example', false);
  await tab('Line by line');
  await shot('line-by-line', false);
  await tab('Talk it through');
  await shot('talk', false);
  await tab('Try it');
  await shot('try-it', false);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await page.waitForTimeout(4000);
  await shot('try-it-checked', false);
  await page.getByRole('button', { name: 'Quick check', exact: true }).first().click();
  await shot('quick-check', false);

  // Home > Practice questions, Practice exam, Visualize
  await home();
  await page.getByRole('button', { name: /Practice questions/ }).first().click();
  await shot('practice-questions', false);
  await home();
  await page.getByRole('button', { name: 'Practice exam', exact: true }).click();
  await shot('exam-start');
  await page.getByRole('button', { name: 'Start the clock' }).click();
  await shot('exam-q1', false);
  for (let k = 0; k < 16; k++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  await shot('exam-coding', false);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /^Finish/ }).click();
  await page.waitForTimeout(6000);
  await shot('exam-results');
  await home();
  await page.getByRole('button', { name: 'Cheat sheet', exact: true }).click();
  await shot('cheat-top', false);
  await page.getByRole('navigation', { name: 'Topics on this page' }).getByRole('button', { name: 'Classes' }).click();
  await shot('cheat-classes', false);
  await home();
  await page.getByRole('button', { name: /Visualize code/ }).click();
  await shot('visualize', false);

  // signed out
  await page.context().clearCookies();
  await page.goto('/');
  await page.waitForTimeout(3000);
  await shot('signed-out', false);
});

export async function noop(_: Page) {}
