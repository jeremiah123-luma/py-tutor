// Rough edges the beta left: tabs cut off on a tablet, a diagram you couldn't see while stepping, lines you couldn't swap,
// and a choice to type that was forgotten.
import { expect, test, type Page } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { guessFor } from '../../src/curriculum/guesses';
import { sceneFor } from '../../src/curriculum/scenes';
import { orderFor, planPart, tilesFor } from '../../src/loop/bites';
import { signInApi, skipTour } from './account';
import { doPart } from './play';

const lesson = basics.lessons[0]!;
const one = planPart(lesson, basicsQuiz[lesson.subskill], 1, undefined, sceneFor('basics', lesson.subskill), guessFor('basics', lesson.subskill));
async function home(page: Page) {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.locator('[data-tour="home-continue"]')).toBeVisible();
}
async function visualize(page: Page) {
  await page.locator('nav[aria-label="Sections"]').getByRole('button', { name: 'Visualize' }).click();
  await page.getByRole('region', { name: 'Code' }).getByRole('button', { name: 'Visualize', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Forward one step' })).toBeVisible({ timeout: 40_000 });
}

for (const w of [744, 810, 834, 1024]) {
  test(`every Home tab fits at ${w} wide`, async ({ page }, info) => {
    test.skip(info.project.name !== 'laptop', 'sets its own size');
    await page.setViewportSize({ width: w, height: 1010 });
    await home(page);
    const nav = page.locator('nav[aria-label="Sections"]');
    expect(await nav.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(0);
    await expect(nav.getByRole('button', { name: 'Visualize' })).toBeInViewport({ ratio: 1 });
  });
}

test('stepping never moves the page off the diagram', async ({ page }, info) => {
  if (info.project.name === 'laptop') await page.setViewportSize({ width: 640, height: 400 }); // a laptop window at 200% zoom
  await home(page);
  await visualize(page);
  const frame = page.getByText('Global frame').last();
  const next = page.getByRole('button', { name: 'Forward one step' });
  await next.click();
  await frame.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  for (let i = 0; i < 6; i++) {
    await next.click();
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(frame).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => scrollY)).toBe(y);
  // the line that runs next is still in view inside its own box
  const inBox = await page.locator('[data-listing] [aria-current="step"]').evaluate((li) => {
    const a = li.getBoundingClientRect();
    const b = li.closest('[data-listing]')!.getBoundingClientRect();
    return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  });
  expect(inBox).toBe(true);
  await page.screenshot({ path: `test-results/step-${info.project.name}.png` });
});

test('an upright iPad shows the objects beside their names', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'sets its own size');
  await page.setViewportSize({ width: 810, height: 1010 });
  await home(page);
  await visualize(page);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Forward one step' }).click();
  await expect(page.getByText("'Ben'").last()).toBeInViewport({ ratio: 1 });
});

test('two lines swap by taking them back, and typing is remembered', async ({ page }, info) => {
  test.setTimeout(75_000);
  await home(page);
  await page.locator('[data-tour="home-continue"]').click();
  const k = one.findIndex((i) => i.kind === 'order');
  await doPart(page, one.slice(0, k), async () => {});
  await expect(page.getByText('It should print:')).toBeVisible({ timeout: 90_000 });
  const order = orderFor(lesson)!;
  const tap = async (piece: string) => page.locator(`[aria-label="Lines to place"] [data-line="${order.pieces.indexOf(piece)}"]`).click();
  const back = async (piece: string) => page.getByRole('button', { name: `Take back: ${piece.trim()}`, exact: true }).click();
  const [a, b, ...rest] = order.answer as [string, string, ...string[]];
  for (const p of [b, a, ...rest]) await tap(p);
  await back(b);
  await back(a);
  await expect(page.getByText('The next line goes here')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeDisabled();
  await page.screenshot({ path: `test-results/swap-${info.project.name}.png` });
  await tap(a);
  await tap(b);
  const lines = await page.locator('[aria-label="Your program"] button').allInnerTexts();
  expect(lines.map((l) => l.trim())).toEqual(order.answer.map((l) => l.trim()));
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  // on to the first question with tiles
  const q = one.findIndex((i, n) => n > k && i.kind === 'question' && i.q.kind === 'predict' && !!tilesFor(i.q));
  test.skip(q < 0, 'no tiles in this part');
  await doPart(page, one.slice(k + 1, q), async () => {});
  await page.getByRole('button', { name: 'Type it instead' }).click();
  await expect(page.getByLabel('Type exactly what it prints')).toBeVisible();
  await page.reload(); // it opens on the same question by itself
  await expect(page.getByLabel('Type exactly what it prints')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use the tiles' })).toBeVisible();
});
