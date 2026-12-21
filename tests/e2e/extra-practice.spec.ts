// Every Extra practice set done right, in a real browser: each typed trace answer counts as right and the score is
// perfect; each write-it problem opens as a Try it and its reference passes in the browser's Python; the set's page
// ticks it. Then the ways it can go wrong on a Try it: wrong code, broken code, an empty editor, Back, a reload.
//   E2E_FINAL=1 npx playwright test tests/e2e/extra-practice.spec.ts --project=laptop
import { expect, test, type Page } from '@playwright/test';
import { extraSets } from '../../src/curriculum/extra-practice';
import { extraTryItsOf } from '../../src/curriculum/extra-tryit';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_FINAL, 'set E2E_FINAL=1 to run every Extra practice set');
test.setTimeout(10 * 60_000);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function openExtra(page: Page) {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Extra practice', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Extra practice' })).toBeVisible();
  await page.waitForTimeout(1200); // let the list finish rising in
}

async function openSet(page: Page, title: string) {
  await page.getByRole('button', { name: new RegExp(esc(title)) }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await page.waitForTimeout(900);
}

async function write(page: Page, code: string) {
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  if (code) await page.keyboard.insertText(code);
}

for (const set of extraSets) {
  test(`${set.title}: every trace answer right, every write-it passes as a Try it`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const shot = (name: string) => page.screenshot({ path: `test-results/final-${info.project.name}-${set.id}-${name}.png`, fullPage: true });
    await openExtra(page);
    if (set === extraSets[0]) await shot('list');
    await openSet(page, set.title);
    await shot('set');

    if (set.short.length) {
      await page.getByRole('button', { name: /What does this print\?|Pick the answer/ }).click();
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      const total = set.short.length;
      for (let i = 0; i < total; i++) {
        const q = set.short[i];
        await expect(page.getByText(`${i + 1} of ${total}`, { exact: true })).toBeVisible();
        if (q.kind === 'predict') {
          await page.getByLabel('Exact output, one printed line per line').fill(String(q.answer));
          await page.getByRole('button', { name: 'Lock in answer' }).click();
        } else {
          await page.locator('body').click({ position: { x: 2, y: 2 } });
          await page.keyboard.press(String(Number(q.answer) + 1)); // number keys pick a choice
        }
        if (q.kind === 'predict') await expect(page.locator('[role="status"][data-correct="true"]'), `${q.id} marked wrong`).toBeVisible();
        else {
          await expect(page.getByText('Right.', { exact: true }), `${q.id} marked wrong`).toBeVisible();
          await page.waitForTimeout(400);
        }
        if (i < total - 1) await page.getByRole('button', { name: 'Next', exact: true }).click();
      }
      await page.getByRole('button', { name: 'Finish and score' }).click();
      await expect(page.getByRole('heading', { name: `${total} of ${total}` })).toBeVisible({ timeout: 60_000 });
      await expect(page.getByText(`${total} of ${total} trace questions right.`)).toBeVisible();
      await shot('trace-results');
      await page.getByRole('button', { name: 'Back to the set' }).first().click();
      await expect(page.getByText(`Best: ${total} of ${total}`)).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: /What does this print\?/ })).toHaveCount(0);
    }

    const problems = extraTryItsOf(set.id);
    if (!problems.length) return;
    await page.getByRole('button', { name: new RegExp(esc(problems[0].title)) }).click();
    await page.waitForTimeout(900);
    for (let k = 0; k < problems.length; k++) {
      const t = problems[k];
      await expect(page.getByText(`${set.official ? 'Official practice test' : 'Extra practice'} · ${k + 1} of ${problems.length}`)).toBeVisible();
      // it is a Try it screen, with no lesson steps and nothing of the lesson it sits on
      await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
      await expect(page.locator('[data-tour="lesson-steps"]')).toHaveCount(0);
      if (k === 0) await shot('problem');
      await write(page, t.problem.reference);
      await page.getByRole('button', { name: 'Check my code' }).click();
      await expect(page.getByText('All tests pass.'), `${t.problem.id} reference failed in the browser`).toBeVisible({ timeout: 60_000 });
      if (k === 0) {
        await page.waitForTimeout(1500);
        await shot('passed');
      }
      if (k < problems.length - 1) {
        // Part A of a two-part question sends him on to its Part B by name
        const partB = /\da$/.test(t.problem.id) && problems[k + 1].problem.id === t.problem.id.replace(/a$/, 'b');
        if (partB) await shot(`part-a-passed-${t.problem.id}`);
        await page.getByRole('button', { name: partB ? 'On to Part B' : 'Next problem' }).first().click();
        await page.waitForTimeout(900); // the page transition
      }
      else await page.getByRole('button', { name: 'Back to the set' }).last().click();
    }
    await expect(page.getByRole('heading', { name: set.title, level: 1 })).toBeVisible();
    await expect(page.getByText(`${problems.length} of ${problems.length} passed`)).toBeVisible();
    await page.waitForTimeout(900);
    await shot('set-done');
    await page.getByRole('button', { name: 'All sets' }).click();
    await expect(page.getByText(`Written: ${problems.length} of ${problems.length}`)).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('a write-it Try it when things go wrong: wrong code, broken code, nothing typed, Back, a reload, a star', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const set = extraSets.find((s) => s.official)!;
  const problems = extraTryItsOf(set.id);
  const q40 = problems.find((t) => t.problem.id === 'op-40')!;
  const shot = (name: string) => page.screenshot({ path: `test-results/final-${info.project.name}-errors-${name}.png`, fullPage: true });
  await openExtra(page);
  await openSet(page, set.title);
  await expect(page.getByText('These are the real ones.')).toBeVisible();
  await page.getByRole('button', { name: new RegExp(esc(q40.title)) }).click();
  await expect(page.getByText('Write a function calculateAverage() that prompts the user')).toBeVisible();
  const passed = page.getByText('All tests pass.');

  // nothing but the starter line: the check fails and says so, and nothing is ticked
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText(/SyntaxError|IndentationError|expected an indented block/i).first()).toBeVisible({ timeout: 60_000 });
  await expect(passed).toHaveCount(0);
  await shot('starter-only');

  // an empty editor
  await write(page, '');
  await page.getByRole('button', { name: 'Check my code' }).click();
  await page.waitForTimeout(2500);
  await expect(passed).toHaveCount(0);

  // code that doesn't parse, run rather than checked: the error shows in the output, the page stays up
  await write(page, 'def calculateAverage(:\n    return 0');
  await page.getByRole('button', { name: /^Run/ }).click();
  await page.getByRole('tab', { name: 'Output' }).click();
  await expect(page.getByText(/SyntaxError/).first()).toBeVisible({ timeout: 60_000 });
  await shot('syntax-error');

  // every wrong answer fails and never ticks the problem
  for (const wrong of q40.problem.wrong) {
    await write(page, wrong);
    await page.getByRole('button', { name: 'Check my code' }).click();
    await page.waitForTimeout(2500);
    await expect(passed).toHaveCount(0);
  }
  await shot('wrong-answer');

  // a loop that never ends is stopped, and the page still works afterwards
  await write(page, 'def calculateAverage():\n    while True:\n        pass');
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('Timed out: a loop probably never ends.').first()).toBeVisible({ timeout: 240_000 });
  await expect(passed).toHaveCount(0);
  await write(page, q40.problem.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(passed).toBeVisible({ timeout: 120_000 });

  // star it, then Back (the browser's) lands on the set, where it is ticked and starred
  await page.getByRole('button', { name: 'Star to redo later' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: set.title, level: 1 })).toBeVisible();
  await expect(page.getByText('1 of 7 passed')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Write it problems' }).getByText('Starred to redo')).toBeVisible();

  // Back again is the list of sets, and again is Home, where the star is under Redo later
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Extra practice' })).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await expect(page.getByText(q40.title).first()).toBeVisible();

  // reloading on a write-it problem opens Home, not the lesson it borrows the screen of
  await page.getByRole('button', { name: 'Extra practice', exact: true }).first().click();
  await openSet(page, set.title);
  await page.getByRole('button', { name: new RegExp(esc(problems[0].title)) }).click();
  await expect(page.getByText('Official practice test · 1 of 7')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await expect(page.locator('[data-tour="lesson-steps"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
