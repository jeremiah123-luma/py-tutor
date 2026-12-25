// Quick check in a real browser: take a lesson's questions from the step row, get a perfect score, see it saved and
// shown on Home, and open a topic's practice questions. No AI is involved anywhere in a quiz.
import { expect, test, type Page } from '@playwright/test';
import { dictionariesQuiz } from '../../src/curriculum/quiz/dictionaries';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { signInApi, skipTour, openLesson } from './account';
import type { DrillQuestion } from '../../src/types';

async function answer(page: Page, q: DrillQuestion, right = true) {
  if (q.kind === 'predict') {
    await page.getByLabel('Type exactly what it prints').fill(right ? String(q.answer) : 'not it');
    await page.getByRole('button', { name: 'Lock in answer' }).click();
  } else {
    const pick = right ? Number(q.answer) : (Number(q.answer) + 1) % q.choices!.length;
    await page.getByRole('button', { name: q.choices![pick], exact: true }).click();
  }
  await expect(page.locator(right ? '[role="status"][data-correct="true"]' : '[role="status"][data-correct="false"]')).toBeVisible();
}

test('Quick check: perfect score saved, shown on Home, and topic practice opens', async ({ page }) => {
  const saved: any[] = [];
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: null });
    saved.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in this test' }));
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // Open the first lesson and jump straight to Quick check from the step row
  await openLesson(page, dictionaries.lessons[0].title);
  await page.getByRole('button', { name: /Quick check/ }).first().click();
  const lesson = dictionaries.lessons[0];
  const qs = dictionariesQuiz[lesson.subskill];
  await expect(page.getByRole('heading', { name: 'Quick check', exact: true })).toBeVisible();

  // First question wrong: it comes back once at the end, and the score counts the first try
  for (let k = 0; k < qs.length; k++) {
    await expect(page.getByText(`Question ${k + 1} of ${qs.length}`)).toBeVisible();
    await answer(page, qs[k], k !== 0);
    await page.getByRole('button', { name: 'Next question' }).click();
  }
  await expect(page.getByText(/One more look · 1 of 1/)).toBeVisible();
  await answer(page, qs[0]);
  await page.getByRole('button', { name: 'See your score' }).click();
  await expect(page.getByRole('heading', { name: `${qs.length - 1} of ${qs.length}` })).toBeVisible();
  await expect(page.locator('[data-pip="again"]')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/spot-${test.info().project.name}-quiz-again.png` });

  // Try again for a perfect score
  await page.getByRole('button', { name: 'Try again' }).click();
  for (let k = 0; k < qs.length; k++) {
    await answer(page, qs[k]);
    await page.getByRole('button', { name: k === qs.length - 1 ? 'See your score' : 'Next question' }).click();
  }
  await expect(page.getByRole('heading', { name: `${qs.length} of ${qs.length}` })).toBeVisible();
  await expect(page.getByText('Perfect score! It shows as a check on Home 🎉')).toBeVisible();
  await expect(page.locator('[data-pip="perfect"]')).toBeInViewport({ ratio: 0.9 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/spot-${test.info().project.name}-quiz-perfect.png` });
  await expect.poll(() => saved.some((p) => p?.quiz?.dictionaries?.[lesson.subskill]?.best === qs.length)).toBe(true);

  // Next skill moves on to lesson 2
  await page.getByRole('button', { name: 'Next skill' }).click();
  await expect(page.getByText(dictionaries.lessons[1].title).filter({ visible: true }).first()).toBeVisible();

  // Home counts the perfect quiz, and Practice questions runs the whole topic
  await page.getByRole('button', { name: 'Back to home' }).first().click();
  await expect(page.getByText(`1 of ${dictionaries.lessons.length} quick checks perfect`).first()).toBeVisible();
  await page.getByRole('button', { name: 'Practice questions: Dictionaries' }).click();
  const total = Object.values(dictionariesQuiz).flat().length;
  await expect(page.getByText(`Question 1 of ${total}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dictionaries practice' })).toBeVisible();

  // nothing sticks out past the screen edge on a phone
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide).toBeLessThanOrEqual(1);
});

test('Quick check is fast: keyboard answers, skip, a question for the tutor, an explanation, and a retry of only the misses', async ({ page }, info) => {
  const qs = dictionariesQuiz[dictionaries.lessons[0].subskill];
  const asks: any[] = [];
  const scores: any[] = [];
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: null });
    scores.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/tutor', (r) => {
    const body = r.request().postDataJSON();
    asks.push(body);
    const asked = /I have not answered yet/.test(body.learnerText);
    return r.fulfill({ status: 200, contentType: 'text/plain', body: `${asked ? 'Start with what n + 1 works out to.' : 'You read the number as a position, but it is a key.'}\n␞{"verdict":"none","next":"stay"}` });
  });
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openLesson(page, dictionaries.lessons[0].title);
  await page.getByRole('tab', { name: /Quick check/ }).or(page.getByRole('button', { name: /Quick check/ })).first().click();
  await expect(page.getByText(`Question 1 of ${qs.length}`)).toBeVisible();
  const laptop = info.project.name === 'laptop';
  const status = page.getByRole('status');
  let skipped = 0, missed = 0;
  // Next takes the focus once a question is answered, so on a laptop Enter moves on; on a phone you tap it
  const go = async () => {
    const nextBtn = page.getByRole('button', { name: /^(Next question|See your score)$/ });
    if (!laptop) return nextBtn.click();
    await expect(nextBtn).toBeFocused();
    await page.keyboard.press('Enter');
  };
  for (let k = 0; k < qs.length; k++) {
    const q = qs[k];
    await expect(page.getByText(`Question ${k + 1} of ${qs.length}`)).toBeVisible();
    if (k === 0) {
      // his own question before answering: the tutor answers it without giving the answer away, then skip
      await page.getByRole('button', { name: 'Ask Pip' }).click();
      // ready-made questions for a question he hasn't answered yet
      await expect(page.getByRole('button', { name: 'Give me a hint' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'What did I do wrong?' })).toHaveCount(0);
      await page.screenshot({ path: `test-results/quiz-tutor-open-${info.project.name}.png` });
      const ask = page.getByLabel('Your question for Pip');
      await expect(ask).toBeFocused();
      // Shift+Enter is a new line (on a phone the return key is); Enter sends on a computer
      await ask.fill('what does n + 1');
      await ask.press(laptop ? 'Shift+Enter' : 'Enter');
      await ask.pressSequentially('do here?');
      await expect(ask).toHaveValue('what does n + 1\ndo here?');
      expect(asks.length).toBe(0);
      await ask.fill('what does n + 1 do here?');
      await ask.press(laptop ? 'Enter' : 'ControlOrMeta+Enter');
      await expect(page.getByText('Start with what n + 1 works out to.')).toBeVisible();
      expect(asks.at(-1).learnerText).toContain('My question: what does n + 1 do here?');
      expect(asks.at(-1).learnerText).toContain('Do not tell me the answer');
      expect(asks.at(-1).learnerText).not.toContain('The right answer');
      await page.getByRole('button', { name: 'Show me the answer' }).click();
      skipped++;
      // it stays on this question with the answer showing; Next moves on
      await expect(status.filter({ hasText: 'Skipped' })).toBeVisible();
      await page.screenshot({ path: `test-results/quiz-shown-${info.project.name}.png` });
      await expect(page.getByText(`Question 1 of ${qs.length}`)).toBeVisible();
      await go();
      continue;
    }
    if (q.kind === 'predict') {
      const box = page.getByLabel('Type exactly what it prints');
      if (laptop) await expect(box).toBeFocused(); // straight to typing
      if (k === 1) {
        // right except for the capitals: counts, with a note
        // Enter is a new line while typing an answer: it must not lock it in
        await box.fill('x');
        await box.press('Enter');
        await expect(box).toHaveValue('x\n');
        await expect(page.getByRole('button', { name: 'Lock in answer' })).toBeVisible();
        await box.fill(String(q.answer).toLowerCase());
        await box.press('ControlOrMeta+Enter');
        await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible();
        if (String(q.answer).toLowerCase() !== String(q.answer)) await expect(page.getByText('Watch the capital letters, though.')).toBeVisible();
      } else if (k === 2) {
        await box.fill('nope');
        await page.getByRole('button', { name: 'Lock in answer' }).click();
        await expect(status.filter({ hasText: 'Not quite' })).toBeVisible();
        missed++;
        await page.getByRole('button', { name: 'Ask Pip' }).click();
        await page.getByRole('button', { name: 'What did I do wrong?' }).click();
        await expect(page.getByText('You read the number as a position, but it is a key.')).toBeVisible();
        expect(asks.at(-1).learnerText).toContain('I answered: nope');
        await page.screenshot({ path: `test-results/quiz-explain-${info.project.name}.png` });
      } else {
        await box.fill(String(q.answer));
        await box.press('ControlOrMeta+Enter');
        await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible();
      }
    } else if (laptop) {
      await page.keyboard.press(String(Number(q.answer) + 1)); // number keys pick a choice
      await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible();
    } else {
      await page.getByRole('button', { name: q.choices![Number(q.answer)], exact: true }).click();
    }
    await go();
  }
  // the one missed (not the skipped one) comes back once; skip the review
  await expect(page.getByText('One more look · 1 of 1')).toBeVisible();
  await page.getByRole('button', { name: 'Skip the rest and see my score' }).click();
  await expect(page.getByRole('heading', { name: `${qs.length - skipped - missed} of ${qs.length}` })).toBeVisible();
  const list = page.getByRole('list', { name: 'Your answers' });
  await expect(list.getByText('Skipped. Answer:')).toBeVisible();
  await expect(list.getByText(qs[2].explain)).toBeVisible();
  await page.screenshot({ path: `test-results/quiz-score-${info.project.name}.png`, fullPage: true });
  const before = scores.length;
  await page.getByRole('button', { name: 'Retry the 2 you missed' }).click();
  await expect(page.getByText('Question 1 of 2')).toBeVisible();
  for (const q of [qs[0], qs[2]]) {
    await answer(page, q);
    await go();
  }
  await expect(page.getByRole('heading', { name: '2 of 2' })).toBeVisible();
  await expect(page.getByText('Second go at the ones you missed')).toBeVisible();
  // 2 of 2 on a retry is not a perfect Quick check: the saved best stays what the first go scored
  await page.waitForTimeout(1500);
  const quiz = scores.at(-1)?.quiz?.dictionaries?.[dictionaries.lessons[0].subskill];
  expect(quiz).toMatchObject({ best: qs.length - 2, of: qs.length });
  expect(scores.length).toBeGreaterThanOrEqual(before);
});

test('Quick check: Back shows the last question with its answer, and Next carries on', async ({ page }) => {
  const qs = dictionariesQuiz[dictionaries.lessons[0].subskill];
  await page.route('**/api/progress', (r) => r.fulfill({ json: r.request().method() === 'GET' ? null : { ok: true } }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openLesson(page, dictionaries.lessons[0].title);
  await page.getByRole('tab', { name: /Quick check/ }).or(page.getByRole('button', { name: /Quick check/ })).first().click();
  await expect(page.getByText(`Question 1 of ${qs.length}`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveCount(0); // nothing to go back to yet
  await answer(page, qs[0]);
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(page.getByText(`Question 2 of ${qs.length}`)).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByText(`Question 1 of ${qs.length}`)).toBeVisible();
  await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible(); // his answer, as he left it
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(page.getByText(`Question 2 of ${qs.length}`)).toBeVisible();
});
