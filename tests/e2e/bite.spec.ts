// A lesson in four short parts, from the path: The idea (ideas, the syntax, lines in order), Write it (the lesson's
// Try it), Watch out and Quick check (questions). A miss comes back once, leaving keeps the place, the day counts.
import { expect, test, type Page } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { orderFor, planPart, tilesFor, type BiteItem } from '../../src/loop/bites';
import { sceneFor } from '../../src/curriculum/scenes';
import type { DrillQuestion } from '../../src/types';
import { signInApi, skipTour, typeCode } from './account';

const lesson = basics.lessons[0]; // a new student starts at the start of the course
const questions = basicsQuiz[lesson.subskill];
const sheet = (page: Page, right: boolean) => page.locator(`[role="status"][data-correct="${right}"]`);

/** Answer the question on screen, right or wrong. */
async function answer(page: Page, q: DrillQuestion, right: boolean) {
  if (q.kind !== 'predict') {
    const k = right ? Number(q.answer) : (Number(q.answer) + 1) % q.choices!.length;
    await page.getByRole('radio').nth(k).click();
  } else {
    const tiles = tilesFor(q);
    if (tiles && right) {
      // tap the output together, a printed line at a time
      const lines = String(q.answer).split('\n');
      for (const [i, line] of lines.entries()) {
        if (lines.length > 1) await page.getByRole('button', { name: new RegExp(`^Printed line ${i + 1}`) }).click();
        for (const word of line.trim().split(/\s+/)) await page.locator('[aria-label="Tiles"] button:not([disabled])').getByText(word, { exact: true }).first().click();
      }
    } else {
      if (tiles) await page.getByRole('button', { name: 'Type it instead' }).click();
      await page.getByLabel('Exact output, one printed line per line').fill(right ? String(q.answer) : 'not this');
    }
  }
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(sheet(page, right)).toBeVisible();
}

/** Go through one part's screens. `miss`: the id of a question to get wrong the first time. */
async function doPart(page: Page, items: BiteItem[], shot: (name: string) => Promise<unknown>, miss?: string) {
  const seen = new Set<string>();
  for (const item of items) {
    if (item.kind === 'scene') {
      for (let s = 0; s < item.steps.length; s++) {
        await expect(page.getByText(item.steps[s].say).filter({ visible: true }).first()).toBeVisible();
        if (s === item.steps.length - 1) await shot('scene');
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
      }
    } else if (item.kind === 'idea' || item.kind === 'read') {
      if (!seen.has(item.kind)) await shot(item.kind);
      seen.add(item.kind);
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
    } else if (item.kind === 'order') {
      const order = orderFor(lesson)!;
      await expect(page.getByText('It should print:')).toBeVisible({ timeout: 90_000 }); // Python starts up
      const left = order.pieces.map((_, i) => i);
      for (const piece of order.answer) {
        const i = order.pieces.indexOf(piece);
        await page.locator('[aria-label="Lines to place"] button').nth(left.indexOf(i)).click();
        left.splice(left.indexOf(i), 1);
      }
      await shot('order');
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(sheet(page, true)).toBeVisible({ timeout: 30_000 });
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
    } else {
      const wrong = item.q.id === miss;
      if (!seen.has(item.q.kind)) await shot(`q-${item.q.kind}`);
      seen.add(item.q.kind);
      await answer(page, item.q, !wrong);
      if (wrong) {
        await expect(page.getByText('It comes back once more at the end.')).toBeVisible();
        await shot('miss');
        await page.getByRole('button', { name: 'Got it', exact: true }).click();
      } else {
        if (!seen.has('right')) await shot('right');
        seen.add('right');
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
      }
    }
    await page.waitForTimeout(350); // the slide between screens
  }
}

test('a lesson in four short parts: ideas, code, questions, and the day counts', async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  const shot = (name: string) => page.screenshot({ path: `test-results/bite-${info.project.name}-${name}.png` });
  const start = page.getByRole('button', { name: /^Start: / });
  await expect(start).toBeVisible();
  await expect(page.getByText('Part 1 of 4:')).toBeVisible();
  await page.waitForTimeout(2500); // the splash
  await shot('0-path');
  await start.click();

  // ---- part 1: The idea. Leave two screens in, and it opens on the same screen
  const one = planPart(lesson, questions, 1, undefined, sceneFor('basics', lesson.subskill));
  expect(one.map((i) => i.kind)).toContain('order');
  const bar = page.getByRole('progressbar', { name: 'Part 1 of 4' });
  await expect(bar).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, one.slice(0, 2), (n) => shot(`1-${n}`));
  await page.getByRole('button', { name: 'Leave this part' }).click();
  await page.getByRole('button', { name: /^(Start|Continue): / }).click();
  await expect(bar).toHaveAttribute('aria-valuenow', '2');
  await doPart(page, one.slice(2), (n) => shot(`1-${n}`));
  await expect(page.getByRole('heading', { name: /^You get it/ })).toBeVisible();
  await expect(page.getByText('day streak')).toBeVisible();
  await page.waitForTimeout(900);
  await shot('1-done');

  // ---- part 2: Write it, straight into the editor
  await page.getByRole('button', { name: 'Now write it yourself' }).click();
  await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
  await page.waitForTimeout(1500);
  // a reload stays in part 2 of the short lesson, not the whole lesson's six steps
  await page.reload();
  await expect(page.getByRole('button', { name: 'All steps' })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await shot('2-write');
  await typeCode(page, lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('All tests pass. Part 2 of 4 done.')).toBeVisible({ timeout: 90_000 });
  await shot('2-passed');

  // ---- part 3: Watch out. One miss, and it comes back at the end
  await page.getByRole('button', { name: 'Next: Watch out' }).click();
  const three = planPart(lesson, questions, 3);
  const missed = three.find((i) => i.kind === 'question')!;
  if (missed.kind !== 'question') throw new Error('part 3 has no question');
  await expect(page.getByRole('progressbar', { name: 'Part 3 of 4' })).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, three, (n) => shot(`3-${n}`), missed.q.id);
  await expect(page.getByText('One more look')).toBeVisible();
  await answer(page, missed.q, true);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Part 3 of 4 done' })).toBeVisible();

  // ---- part 4: Quick check, and the lesson is done
  await page.getByRole('button', { name: 'Next part: Quick check' }).click();
  await expect(page.getByRole('progressbar', { name: 'Part 4 of 4' })).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, planPart(lesson, questions, 4), (n) => shot(`4-${n}`));
  await expect(page.getByRole('heading', { name: /^Lesson done/ })).toBeVisible();
  await page.waitForTimeout(900);
  await shot('4-done');

  // ---- Home: today counts, the stone is done, and the next lesson is up
  await page.getByRole('button', { name: 'Back to my path' }).click();
  await expect(page.getByRole('button', { name: /^Today counts/ })).toBeVisible();
  await expect(page.getByRole('button', { name: `${lesson.title}, done` })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`^${basics.lessons[1].title}.*next up$`) })).toBeVisible();
  await page.waitForTimeout(2500);
  await shot('5-home');
});
