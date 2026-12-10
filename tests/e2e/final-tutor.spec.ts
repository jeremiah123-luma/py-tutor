// The tutor in Final practice: a button in the top bar opens a chat on the side, it knows which question he is on,
// the page makes room for it on a laptop, and it is a sheet from the bottom on a phone.
//   npx playwright test tests/e2e/final-tutor.spec.ts
import { expect, test } from '@playwright/test';
import { finalSets } from '../../src/curriculum/final-practice';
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
  await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  const set = finalSets[0];
  await page.getByRole('button', { name: new RegExp(`^${set.title}`) }).click();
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

  // on to a coding problem: the chat follows, and sends his code and the problem
  await page.goto('/');
  await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('py-tutor.final.'))!;
    const v = JSON.parse(localStorage.getItem(k)!);
    v.i = v.drill.short.length; // jump to the first coding problem
    localStorage.setItem(k, JSON.stringify(v));
  });
  await page.reload();
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await page.getByRole('button', { name: new RegExp(`^${set.title}`) }).click();
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await expect(side).toContainText('Write it 1');
  await side.getByRole('button', { name: 'Where do I start?' }).click();
  await expect.poll(() => sent.length).toBe(3);
  expect(sent[2]).toMatchObject({ kind: 'ask', step: 'doit', concept: set.coding[0].concept });
  expect(String(sent[2].practice)).toContain(set.coding[0].prompt.slice(0, 30));
  expect(typeof sent[2].code).toBe('string');
  await page.screenshot({ path: `test-results/final-tutor-${info.project.name}-coding.png` });

  // closing it gives the button back; Escape closes too
  await side.getByRole('button', { name: 'Close the tutor' }).click();
  await expect(side).toHaveCount(0);
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await expect(side.getByText('Look at what the loop starts at.')).toBeVisible(); // the chat about this one is kept
  await page.keyboard.press('Escape');
  await expect(side).toHaveCount(0);
  expect(errors).toEqual([]);
});
