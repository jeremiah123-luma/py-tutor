// Screenshots of Final practice for review: Home, the list, each set's start screen, a right and a wrong typed
// answer, an error-name question, a coding problem with hints and a failing check, and results.
//   E2E_SHOTS=1 SHOTS_DIR=~/Desktop/x npx playwright test tests/e2e/final-shots.spec.ts
import { expect, test } from '@playwright/test';
import { finalSets } from '../../src/curriculum/final-practice';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_SHOTS, 'set E2E_SHOTS=1 to take Final practice screenshots');
test.setTimeout(10 * 60_000);

const dir = process.env.SHOTS_DIR ?? 'test-results/final-shots';

test('Final practice screenshots', async ({ page }, info) => {
  const tag = info.project.name;
  let n = 0;
  const shot = async (name: string, full = true) => {
    await page.waitForTimeout(900);
    n++;
    await page.screenshot({ path: `${dir}/${tag}/${String(n).padStart(2, '0')}-${name}.png`, fullPage: full });
  };
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await page.addInitScript(() => {
    for (const k of Object.keys(localStorage)) if (k.startsWith('py-tutor.final')) localStorage.removeItem(k);
  });
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.waitForTimeout(1500);
  if (process.env.ONLY_REST) n = 19;
  if (!process.env.ONLY_REST) {
  await page.getByText('Final practice', { exact: true }).last().scrollIntoViewIfNeeded();
  await shot('home-card', false);

  await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Final practice' })).toBeVisible();
  await shot('list');

  for (const set of finalSets) {
    await page.getByRole('button', { name: new RegExp(`^${set.title}`) }).click();
    await shot(`${set.id}-start`);
    if (set !== finalSets[0]) {
      await page.getByRole('button', { name: 'All sets' }).click();
      continue;
    }
    // the full walk-through on the first set
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await shot(`${set.id}-q1-blank`);
    await page.getByLabel('Exact output, one printed line per line').fill(String(set.short[0].answer));
    await page.getByRole('button', { name: 'Lock in answer' }).click();
    await shot(`${set.id}-q1-right`);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel('Exact output, one printed line per line').fill('Apple\npear');
    await page.getByRole('button', { name: 'Lock in answer' }).click();
    await shot(`${set.id}-q2-wrong`);
    for (let i = 2; i < set.short.length; i++) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
      if (i === 3 || i === 8) await shot(`${set.id}-q${i + 1}-level${set.short[i].level}`);
      await page.getByLabel('Exact output, one printed line per line').fill(String(set.short[i].answer));
      await page.getByRole('button', { name: 'Lock in answer' }).click();
    }
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await shot(`${set.id}-coding-blank`);
    await page.getByRole('button', { name: 'Show a hint' }).click();
    await page.getByRole('button', { name: 'Next hint' }).click();
    // a common mistake: starting at 0
    await page.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(set.coding[0].wrong[0]);
    await page.getByRole('button', { name: 'Check my code' }).click();
    await expect(page.getByText(/tests pass/)).toBeVisible({ timeout: 60_000 });
    await shot(`${set.id}-coding-mistake`);
    await page.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(set.coding[0].reference);
    await page.getByRole('button', { name: 'Check my code' }).click();
    await expect(page.getByText(`${set.coding[0].tests.length} of ${set.coding[0].tests.length} tests pass`)).toBeVisible({ timeout: 60_000 });
    await shot(`${set.id}-coding-pass`);
    for (let k = 1; k < set.coding.length; k++) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
      if (k === 2) await shot(`${set.id}-coding${k + 1}-file-problem`);
    }
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: /^Finish/ }).click();
    await expect(page.getByRole('heading', { name: /of 15/ })).toBeVisible({ timeout: 60_000 });
    await shot(`${set.id}-results`);
    await page.getByRole('button', { name: 'All sets' }).first().click();
    await shot('list-after-a-set');
  }

  }
  // one question from each other set, to show the range
  const show = async (setIdx: number, qIdx: number, name: string) => {
    const set = finalSets[setIdx];
    // start the set fresh: a set left part-way opens where it stopped
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('py-tutor.final.')) localStorage.removeItem(k);
    });
    await page.goto('/');
    await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
    await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
    await page.getByRole('button', { name: new RegExp(`^${set.title}`) }).click();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    for (let i = 0; i < qIdx; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
    await shot(name);
    await page.getByRole('button', { name: 'Leave' }).click();
  };
  if (process.env.ONLY_REST) await show(1, 6, 'averages-error-name-question');
  await show(1, 11, 'averages-coding-until-stop');
  await show(2, 7, 'swapping-function-question');
  await show(2, 12, 'swapping-pair-class');
  await show(3, 10, 'walking-two-pointers');
  await show(4, 5, 'her-exams-file-trace');
  await show(4, 11, 'her-exams-bookshelf-part-a');
  await show(4, 12, 'her-exams-bookshelf-part-b');
  await show(4, 14, 'her-exams-line-stats');
  await show(4, 16, 'her-exams-binary');
});

