// "Today's 3 minutes" from Home to the streak: the idea, two questions, one bit of code, and it stays done.
import { expect, test } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { signInApi, skipTour, typeCode } from './account';

test('today’s session counts a day, and is picked up where it was left', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  const lesson = basics.lessons[0]; // a new student starts at the start of the course
  const qs = basicsQuiz[lesson.subskill].slice(0, 2);
  const shot = (name: string) => page.screenshot({ path: `test-results/daily-${info.project.name}-${name}.png`, fullPage: true });
  await page.getByRole('button', { name: /^Today’s 3 minutes/ }).click();

  // a new student reads the idea first, then is asked about it
  await expect(page.getByRole('heading', { name: lesson.title })).toBeVisible();
  await page.waitForTimeout(2500); // the splash and the page change
  await shot('idea');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  for (const [i, q] of qs.entries()) {
    if (q.kind === 'predict') {
      await page.getByLabel('Exact output, one printed line per line').fill(String(q.answer));
      await page.getByRole('button', { name: 'Lock in answer' }).click();
    } else await page.getByRole('listitem').getByRole('button').nth(Number(q.answer)).click();
    await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible();
    if (i === 0) await shot('question');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }

  // leave half-way: Home offers to finish, and it opens on the same step
  await expect(page.getByText('Your turn')).toBeVisible();
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('button', { name: /^Finish today’s 3 minutes/ }).click();
  // one copy once the page change has finished
  await page.waitForTimeout(1500);
  await expect(page.getByText('Your turn')).toHaveCount(1);
  await typeCode(page, lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('All tests pass.')).toBeVisible({ timeout: 60_000 });
  await shot('write');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByRole('heading', { name: '1-day streak' })).toBeVisible();
  await shot('done');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Done for today/ })).toBeVisible();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/daily-${info.project.name}-home.png` });
});
