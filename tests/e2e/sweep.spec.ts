// The whole course, every lesson, in a real browser, the way a student goes through it: open each step, walk the
// example line by line, write the right answer and check it, then take the Quick check and get every question
// right. Fails on any page error, anything sticking out past the screen edge, a Try it the right answer can't
// pass, or a Quick check answer that doesn't count as right. Slow (all lessons), so it only runs when asked:
//   E2E_SWEEP=1 E2E_URL=http://localhost:8799 npx playwright test tests/e2e/sweep.spec.ts --project=phone
import { expect, test, type Page } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import { quizFor } from '../../src/curriculum/quiz';
import type { DrillQuestion } from '../../src/types';
import { openLesson, openWhole, signInApi, skipTour, typeCode } from './account';

test.skip(!process.env.E2E_SWEEP, 'set E2E_SWEEP=1 to run the full-course sweep');
test.setTimeout(60 * 60_000);

async function fits(page: Page, where: string, problems: string[]) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(document.documentElement.clientWidth, window.screen.width));
  if (wide > 1) problems.push(`${where}: page scrolls sideways by ${wide}px`);
}

async function answer(page: Page, q: DrillQuestion) {
  if (q.kind === 'predict') {
    await page.getByLabel('Type exactly what it prints').fill(String(q.answer));
    await page.getByRole('button', { name: 'Lock in answer' }).click();
  } else {
    await page.getByRole('button', { name: q.choices![Number(q.answer)], exact: true }).click();
  }
}

async function tab(page: Page, label: string) {
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: new RegExp(`${label}$`) }).click();
}

test('every lesson works end to end', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in the sweep' }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');

  // E2E_SWEEP=2/3 does the second third of the course, so the parts can run side by side
  const all = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((l, i) => ({ id, i, l })));
  const [part, of] = /^\d+\/\d+$/.test(process.env.E2E_SWEEP!) ? process.env.E2E_SWEEP!.split('/').map(Number) : [1, 1];
  const order = all.slice(Math.floor(((part - 1) * all.length) / of), Math.floor((part * all.length) / of));
  if (part === 1) await openWhole(page);
  else await openLesson(page, order[0].l.title);
  for (const { id, i, l } of order) {
    const where = `${id} ${i + 1} ${l.subskill}`;
    try {
      await expect(page.getByText(l.title).filter({ visible: true }).first(), `${where}: lesson didn't open`).toBeVisible({ timeout: 15_000 });
      await fits(page, `${where} learn`, problems);
      await tab(page, 'Example');
      await expect(page.getByLabel('Example code')).toBeVisible();
      await fits(page, `${where} example`, problems);
      // walk every line; the last button says I've got it
      await tab(page, 'Line by line');
      // blank lines are skipped
      const stops = l.walkthrough.map((w) => w.line).filter((n) => l.example.split('\n')[n - 1].trim() !== '');
      for (const [k, n] of stops.entries()) {
        await expect(page.getByText(`Line ${n} of ${l.walkthrough.length}`), `${where}: walkthrough line ${n}`).toBeVisible();
        if (k < stops.length - 1) await page.getByRole('button', { name: 'Next line' }).click();
      }
      await tab(page, 'Try it');
      await typeCode(page, l.doit.reference);
      await page.getByRole('button', { name: 'Check my code' }).click();
      const passed = await page.getByText('All tests pass.').first().isVisible({ timeout: 60_000 }).catch(() => false)
        || await page.getByText('All tests pass.').first().waitFor({ timeout: 60_000 }).then(() => true, () => false);
      if (!passed) {
        problems.push(`${where}: the reference solution didn't pass Check in the browser`);
        await page.screenshot({ path: `test-results/sweep-${id}-${i}-check.png` });
      }
      await fits(page, `${where} try it`, problems);
      // Quick check: every question right first time
      const qs = quizFor(id, l.subskill);
      await page.getByRole('button', { name: 'Quick check', exact: true }).first().click();
      for (let k = 0; k < qs.length; k++) {
        await expect(page.getByText(`Question ${k + 1} of ${qs.length}`), `${where}: quiz question ${k + 1}`).toBeVisible();
        await answer(page, qs[k]);
        const right = await page.locator('[role="status"][data-correct="true"]').isVisible({ timeout: 5000 }).catch(() => false)
          || await page.locator('[role="status"][data-correct="true"]').waitFor({ timeout: 5000 }).then(() => true, () => false);
        if (!right) problems.push(`${where}: quiz ${qs[k].id} right answer was marked wrong`);
        await fits(page, `${where} quiz ${k + 1}`, problems);
        await page.getByRole('button', { name: k === qs.length - 1 ? 'See your score' : 'Next question' }).click();
      }
      await expect(page.getByRole('heading', { name: `${qs.length} of ${qs.length}` }), `${where}: quiz score`).toBeVisible();
      await page.getByRole('button', { name: /^(Next skill|Next topic|Back to Home)$/ }).click();
    } catch (e) {
      problems.push(`${where}: ${(e as Error).message.split('\n')[0]}`);
      await page.screenshot({ path: `test-results/sweep-${id}-${i}-fail.png` }).catch(() => {});
      // carry on from the next lesson: open its topic from Home
      return expect(problems, problems.join('\n')).toEqual([]);
    }
  }
  console.log(`swept ${order.length} lessons`);
  expect(problems, problems.join('\n')).toEqual([]);
});
