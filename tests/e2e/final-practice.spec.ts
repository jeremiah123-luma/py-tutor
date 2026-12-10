// Every Final practice set answered right, in a real browser: each typed answer counts as right, each coding
// problem's reference passes in the browser's Python, the score is perfect, and the list shows the best score.
//   E2E_FINAL=1 npx playwright test tests/e2e/final-practice.spec.ts --project=laptop
import { expect, test } from '@playwright/test';
import { finalSets } from '../../src/curriculum/final-practice';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_FINAL, 'set E2E_FINAL=1 to run every Final practice set');
test.setTimeout(10 * 60_000);

for (const set of finalSets) {
  test(`${set.title}: a perfect run scores ${set.short.length + set.coding.length} of ${set.short.length + set.coding.length}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
    await skipTour(page);
    await signInApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
    await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
    await expect(page.getByRole('heading', { name: 'Final practice' })).toBeVisible();
    await page.waitForTimeout(1200); // let the list finish rising in
    const shot = (name: string) => page.screenshot({ path: `test-results/final-${set.id}-${name}.png`, fullPage: true });
    if (set === finalSets[0]) await shot('list');
    await page.getByRole('button', { name: new RegExp(`^${set.title}`) }).click();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    const total = set.short.length + set.coding.length;
    for (let i = 0; i < set.short.length; i++) {
      const q = set.short[i];
      await expect(page.getByText(`${i + 1} of ${total}`, { exact: true })).toBeVisible();
      await page.getByLabel('Exact output, one printed line per line').fill(String(q.answer));
      await page.getByRole('button', { name: 'Lock in answer' }).click();
      await expect(page.locator('[role="status"][data-correct="true"]'), `${q.id} marked wrong`).toBeVisible();
      if (i === 0) await shot('question');
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    for (let k = 0; k < set.coding.length; k++) {
      const p = set.coding[k];
      if (k === 0) {
        await page.getByRole('button', { name: 'Show a hint' }).click();
        await page.getByRole('button', { name: 'Next hint' }).click();
        await expect(page.getByRole('list', { name: 'Hints' }).getByRole('listitem')).toHaveCount(2);
      }
      await page.locator('.cm-content').click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('Delete');
      await page.keyboard.insertText(p.reference);
      await page.getByRole('button', { name: 'Check my code' }).click();
      await expect(page.getByText(`${p.tests.length} of ${p.tests.length} tests pass`), `${p.id} reference failed in the browser`).toBeVisible({ timeout: 60_000 });
      if (k === 0) await shot('coding');
      if (k < set.coding.length - 1) await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Finish and score' }).click();
    await expect(page.getByRole('heading', { name: `${total} of ${total}` })).toBeVisible({ timeout: 60_000 });
    await shot('results');
    await page.getByRole('button', { name: 'All sets' }).first().click();
    await expect(page.getByText(`Best: ${total} of ${total}`)).toBeVisible();
    expect(errors).toEqual([]);
  });
}
