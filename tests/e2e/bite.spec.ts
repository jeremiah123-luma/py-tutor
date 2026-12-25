// A lesson in three parts, from the path: The idea (a guess, the idea, the syntax, lines in order, first questions),
// Write it (the lesson's Try it), Make it stick (the catches and the rest of the questions). A miss comes back once, leaving keeps the place, the day counts.
import { expect, test } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { planPart, taughtFirst } from '../../src/loop/bites';
import { sceneFor } from '../../src/curriculum/scenes';
import { guessFor } from '../../src/curriculum/guesses';
import { concepts, conceptOrder } from '../../src/curriculum';
import { termsBySlide } from '../../src/curriculum/glossary';
import { toSlides } from '../../src/ui/slides';
import { signInApi, skipTour, typeCode } from './account';
import { answer, doPart, sheet } from './play';

const lesson = basics.lessons[0]; // a new student starts at the start of the course
const questions = basicsQuiz[lesson.subskill];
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
  await expect(page.locator('.bite-done-spot')).toBeInViewport({ ratio: 1 }); // all of Pip, not his tail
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

test('a word a lesson uses before explaining it has its meaning under the line, and it fits', async ({ page }, info) => {
  await skipTour(page);
  await signInApi(page);
  // "view", in Looping through a dictionary: the word that started this
  const all = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((l) => ({ id, l })));
  const at = all.findIndex((x) => x.id === 'dictionaries' && x.l.subskill === 'loop-items'), lesson = all[at]!.l;
  const opening = toSlides(lesson.define).slice(0, taughtFirst(toSlides(lesson.define)));
  expect(termsBySlide('dictionaries', opening).flat().map((t) => t.term)).toContain('view');
  const parts = Object.fromEntries(all.slice(0, at).map((x) => [`${x.id}/${x.l.subskill}`, 3]));
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { concepts: {}, parts, shown: { 'snow-2025': true, 'snow-2026': true }, updatedAt: Date.now() } }) : r.fulfill({ json: { ok: true } })));
  await page.goto('/');
  await page.locator('[data-tour="home-continue"]').click();
  await expect(page.getByRole('progressbar', { name: 'Part 1 of 3' })).toBeVisible();
  const pill = page.locator('.term-pill').first();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Skip this question' }).click();
  for (let i = 0; i < 6 && !(await pill.count()); i++) {
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(500);
  }
  await expect(pill).toBeVisible();
  await expect(pill).toContainText('view');
  await pill.scrollIntoViewIfNeeded();
  expect(await pill.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-results/term-${info.project.name}.png` });
});
