// A video of a score card appearing (the rings, the count, the star), for looking at by eye. Only runs when asked:
//   E2E_SHOTS=1 npx playwright test tests/e2e/rings-video.spec.ts --project=laptop
import { expect, test } from '@playwright/test';
import { dictionariesQuiz } from '../../src/curriculum/quiz/dictionaries';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_SHOTS, 'set E2E_SHOTS=1 to record the score card video');
test.use({ viewport: { width: 1280, height: 800 }, video: { mode: 'on', size: { width: 1280, height: 800 } } });

test('score card video', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'laptop only');
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^Dictionaries/ }).first().click();
  await page.getByRole('button', { name: /Quick check/ }).first().click();
  const qs = dictionariesQuiz[dictionaries.lessons[0].subskill];
  for (let k = 0; k < qs.length; k++) {
    const q = qs[k];
    if (q.kind === 'predict') {
      await page.getByLabel('Exact output, one printed line per line').fill(String(q.answer));
      await page.getByRole('button', { name: 'Lock in answer' }).click();
    } else await page.getByRole('button', { name: q.choices![Number(q.answer)], exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Right.' })).toBeVisible();
    if (k < qs.length - 1) await page.getByRole('button', { name: 'Next question' }).click();
  }
  await page.waitForTimeout(800);
  // the moment that matters: note when it starts, so the video can be cut there
  const t0 = Date.now();
  await page.getByRole('button', { name: 'See your score' }).click();
  await expect(page.getByRole('heading', { name: `${qs.length} of ${qs.length}` })).toBeVisible();
  await page.waitForTimeout(3500);
  console.log('SCORE_AT_MS', t0);
});
