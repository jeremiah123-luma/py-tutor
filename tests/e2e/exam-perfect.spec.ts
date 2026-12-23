// A whole practice test answered right, in a real browser: every short question's answer counts as right, and every
// coding problem's right answer passes in the browser's Python. Run a few times; each exam draws different questions.
//   E2E_EXAM=1 npx playwright test tests/e2e/exam-perfect.spec.ts
import { expect, test } from '@playwright/test';
import { examProblems } from '../../src/curriculum/exam-problems';
import type { DrillQuestion } from '../../src/types';
import { signInApi, skipTour, typeCode } from './account';

test.skip(!process.env.E2E_EXAM, 'set E2E_EXAM=1 to take full practice tests');
test.setTimeout(10 * 60_000);

for (const round of [1, 2, 3]) {
  test(`a perfect practice test scores 18 of 18 (round ${round})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
    await skipTour(page);
    await signInApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
    await page.getByRole('button', { name: 'Practice test', exact: true }).click();
    await page.getByRole('button', { name: 'Start the clock' }).click();
    await expect(page.getByText('1 of 18')).toBeVisible();
    // the exam saves itself on this device: read which questions it drew
    const read = () => page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.startsWith('py-tutor.drill.'));
      return k ? JSON.parse(localStorage.getItem(k)!) : null;
    });
    await expect.poll(read, { timeout: 10_000 }).not.toBeNull();
    const saved = await read();
    const short: DrillQuestion[] = saved.drill.short;
    const levels = short.map((q) => q.level ?? 2);
    expect(levels).toEqual([...levels].sort());
    for (let i = 0; i < short.length; i++) {
      const q = short[i];
      await expect(page.getByText(`${i + 1} of 18`)).toBeVisible();
      if (q.kind === 'predict') {
        await page.getByLabel('Exact output, one printed line per line').fill(String(q.answer));
        await page.getByRole('button', { name: 'Lock in answer' }).click();
      } else {
        await page.getByRole('button', { name: q.choices![Number(q.answer)], exact: true }).click();
      }
      await expect(page.locator('[role="status"][data-correct="true"]'), `${q.id} marked wrong`).toBeVisible();
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    for (let k = 0; k < 2; k++) {
      const id = saved.drill.coding[k].problem.id as string;
      const p = examProblems.find((x) => x.id === id)!;
      await typeCode(page, p.reference);
      await page.getByRole('button', { name: 'Check my code' }).click();
      await expect(page.getByText(`${p.tests.length} of ${p.tests.length} tests pass`), `${id} reference failed in the browser`).toBeVisible({ timeout: 60_000 });
      if (k === 0) await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Finish and score' }).click();
    await expect(page.getByRole('heading', { name: '18 of 18' })).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('[data-pip="diploma"]')).toBeVisible();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `test-results/spot-${test.info().project.name}-diploma.png` });
    await expect(page.getByRole('button', { name: 'Take another one' }).first()).toBeVisible();
    await page.screenshot({ path: `test-results/exam-perfect-${round}.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}
