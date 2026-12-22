// A lesson in three parts, from the path: The idea (a guess, the idea, the syntax, lines in order, first questions),
// Write it (the lesson's Try it), Make it stick (the catches and the rest of the questions). A miss comes back once, leaving keeps the place, the day counts.
import { expect, test, type Page } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { orderFor, planPart, tilesFor, type BiteItem } from '../../src/loop/bites';
import { sceneFor } from '../../src/curriculum/scenes';
import { guessFor } from '../../src/curriculum/guesses';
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
    if (item.kind === 'guess') {
      await page.locator('[aria-label="Answers"] button').nth(item.choices.indexOf(item.g.right)).click();
      await expect(page.getByText('Good guess!')).toBeVisible();
      await shot('guess');
      await page.getByRole('button', { name: 'Show me how it works' }).click();
    } else if (item.kind === 'learn' || item.kind === 'read') {
      const name = item.kind === 'learn' ? item.about : 'read';
      if (name === 'syntax') {
        await page.getByRole('button', { name: 'Run it', exact: true }).click(); // the example runs, right there
        await expect(page.getByLabel('What it printed')).toBeVisible({ timeout: 90_000 });
      }
      if (!seen.has(name)) await shot(name);
      seen.add(name);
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

test('a lesson in three parts: the idea, code, questions, and the day counts', async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  const shot = (name: string) => page.screenshot({ path: `test-results/bite-${info.project.name}-${name}.png` });
  const start = page.locator('[data-tour="home-continue"]');
  await expect(start).toBeVisible();
  await expect(page.getByText('Part 1 of 3:')).toBeVisible();
  await page.waitForTimeout(2500); // the splash
  await shot('0-path');
  await start.click();

  // ---- part 1: The idea. Leave two screens in, and it opens on the same screen
  const one = planPart(lesson, questions, 1, undefined, sceneFor('basics', lesson.subskill), guessFor('basics', lesson.subskill));
  expect(one.map((i) => i.kind)).toContain('order');
  const bar = page.getByRole('progressbar', { name: 'Part 1 of 3' });
  await expect(bar).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, one.slice(0, 2), (n) => shot(`1-${n}`));
  await page.getByRole('button', { name: 'Leave this part' }).click();
  await start.click();
  await expect(bar).toHaveAttribute('aria-valuenow', '2');
  await doPart(page, one.slice(2), (n) => shot(`1-${n}`));
  await expect(page.getByRole('heading', { name: /^You get it/ })).toBeVisible();
  await expect(page.getByText('day streak')).toBeVisible();
  await expect(page.locator('.bite-done-pip')).toBeInViewport({ ratio: 1 }); // all of Pip, not his tail
  await page.waitForTimeout(900);
  await shot('1-done');

  // ---- part 2: Write it, straight into the editor
  await page.getByRole('button', { name: 'Now write it yourself' }).click();
  // the first day: their own line lights the streak, and then it carries on to where they were going
  await expect(page.getByRole('heading', { name: 'Light your streak' })).toBeVisible();
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: /^Day 1/ })).toBeVisible();
  await page.waitForTimeout(700);
  await shot('1-lit');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
  await page.waitForTimeout(1500);
  // a reload stays in part 2 of the short lesson, not the whole lesson's six steps
  await page.reload();
  await expect(page.getByRole('button', { name: 'All steps' })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await shot('2-write');
  await typeCode(page, lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('All tests pass. Part 2 of 3 done.')).toBeVisible({ timeout: 90_000 });
  await shot('2-passed');

  // ---- part 3: Make it stick. One miss, and it comes back at the end, then the lesson is done
  await page.getByRole('button', { name: 'Next: Make it stick' }).click();
  const three = planPart(lesson, questions, 3);
  const missed = three.find((i) => i.kind === 'question')!;
  if (missed.kind !== 'question') throw new Error('part 3 has no question');
  await expect(page.getByRole('progressbar', { name: 'Part 3 of 3' })).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, three, (n) => shot(`3-${n}`), missed.q.id);
  await expect(page.getByText('One more look')).toBeVisible();
  await shot('3-again');
  await answer(page, missed.q, true);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^Lesson done/ })).toBeVisible();
  // the program they wrote in part 2, run again
  await expect(page.getByText('You wrote this')).toBeVisible();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.mo-yours p.on')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(900);
  await shot('3-done');

  // ---- Home: today counts, the stone is done, and the next lesson is up
  await page.getByRole('button', { name: 'Back to my path' }).click();
  await expect(page.getByText('That’s today done. Want one more part?')).toBeVisible();
  await expect(page.getByRole('button', { name: `${lesson.title}, done` })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`^${basics.lessons[1].title}.*next up$`) })).toBeVisible();
  await page.waitForTimeout(2500);
  await shot('4-home');
});
