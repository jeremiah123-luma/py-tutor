// The tutor in Extra practice: a button in the top bar opens a chat on the side, it knows which question they are on,
// the page makes room for it on a laptop, and it is a sheet from the bottom on a phone.
//   npx playwright test tests/e2e/final-tutor.spec.ts
import { expect, test } from '@playwright/test';
import { extraSets } from '../../src/curriculum/extra-practice';
import { extraTryItsOf } from '../../src/curriculum/extra-tryit';
import { signInApi, skipTour } from './account';

const SEP = '␞';
const META = JSON.stringify({ verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' });

test('the tutor opens on the side and knows the question', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const sent: Record<string, unknown>[] = [];
  await page.route('**/api/tutor', (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, contentType: 'text/plain', body: `Look at what the loop starts at.\n${SEP}${META}` });
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Extra practice', exact: true }).first().click();
  const set = extraSets.find((x) => x.short.some((q) => q.kind === 'predict'))!;
  await page.getByRole('button', { name: new RegExp(set.title) }).click();
  await page.getByRole('button', { name: /What does this print\?/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();

  // a "what prints" question: the chips are for before he answers, and the answer is not sent as his
  await expect(page.getByRole('button', { name: 'Ask the tutor' })).toBeVisible();
  await page.screenshot({ path: `test-results/final-tutor-${info.project.name}-button.png` });
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  const side = page.getByRole('complementary', { name: 'The tutor' });
  await expect(side).toBeVisible();
  await expect(side).toContainText('Question 1');
  await expect(page.getByRole('button', { name: 'Ask the tutor' })).toHaveCount(0);
  await side.getByRole('button', { name: 'Give me a hint' }).click();
  await expect(side).toContainText('Look at what the loop starts at.');
  expect(sent[0]).toMatchObject({ kind: 'ask', step: 'quiz', concept: set.short[0].concept });
  expect(sent[0].practice).toBeUndefined(); // a "what prints" question goes the Quick check way
  expect(String(sent[0].learnerText)).toContain(String(set.short[0].code).split('\n')[0]);
  expect(String(sent[0].learnerText)).toContain('Do not tell me the answer');

  // laptop: the page moves over so nothing is hidden behind the chat; phone: a sheet over the bottom
  const box = (await side.boundingBox())!;
  const vw = page.viewportSize()!.width;
  if (info.project.name === 'laptop') {
    expect(box.x + box.width).toBeGreaterThan(vw - 2);
    const main = (await page.locator('main').boundingBox())!;
    expect(main.x + main.width).toBeLessThanOrEqual(box.x + 1);
  } else {
    expect(box.width).toBeGreaterThan(vw - 2);
  }
  await page.screenshot({ path: `test-results/final-tutor-${info.project.name}-question.png` });

  // typing his own question works too
  await side.getByLabel('Your question for the tutor').fill('why does it start at 0?');
  await side.getByRole('button', { name: 'Send to the tutor' }).click();
  await expect(side.getByText('why does it start at 0?')).toBeVisible();
  await expect.poll(() => sent.length).toBe(2);

  // closing it gives the button back; Escape closes too
  await side.getByRole('button', { name: 'Close the tutor' }).click();
  await expect(side).toHaveCount(0);
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await expect(side.getByText('Look at what the loop starts at.').first()).toBeVisible(); // the chat about this one is kept
  await page.keyboard.press('Escape');
  await expect(side).toHaveCount(0);

  // a write-it problem is a Try it: the lesson screen's own tutor, told which Extra practice problem this is
  const first = extraTryItsOf(set.id)[0];
  await page.getByRole('button', { name: /^Leave/ }).click(); // back to the set's page; his place in the trace questions is kept
  await expect(page.getByRole('heading', { name: set.title, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(first.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
  await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
  const ask = page.getByPlaceholder(/Ask anything/);
  await ask.fill('where do I start?');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect.poll(() => sent.length).toBe(3);
  expect(sent[2]).toMatchObject({ concept: first.problem.concept, more: first.more });
  expect(typeof sent[2].code).toBe('string');
  await page.screenshot({ path: `test-results/final-tutor-${info.project.name}-coding.png` });
  expect(errors).toEqual([]);
});
