// An iPad held upright, sideways and in a short window: nothing needed may ever leave the screen.
import { expect, test, type Page } from '@playwright/test';
import { concepts } from '../../src/curriculum';
import { openLesson, signInApi, skipTour, typeCode } from './account';

const lesson = concepts.basics!.lessons[0]!;
const tab = (page: Page, name: RegExp) => page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name }).click();
async function open(page: Page, progress: unknown = null) {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: progress }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openLesson(page, lesson.title);
}
test.beforeEach(({}, info) => test.skip(info.project.name !== 'laptop', 'sets its own sizes'));

for (const [w, h] of [[744, 1133], [810, 1010], [834, 1112], [1024, 768], [1080, 740], [1180, 820]] as const) {
  test(`${w} by ${h}: Run, Check and Ask Pip stay on screen after a miss`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    await tab(page, /Example$/);
    await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeInViewport({ ratio: 1 });
    await tab(page, /Try it$/);
    await typeCode(page, 'print("no")');
    await page.getByRole('button', { name: 'Check my code' }).click();
    await expect(page.getByRole('button', { name: 'Ask Pip about this' })).toBeInViewport({ ratio: 1, timeout: 40_000 });
    for (const name of ['Check my code', 'Run', 'Start over with the starter code']) await expect(page.getByRole('button', { name, exact: true }), name).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `test-results/ipad-${w}-miss.png` });
  });
}

test('upright: a lesson read on one page scrolls to its end', async ({ page }) => {
  await page.setViewportSize({ width: 810, height: 1010 });
  await open(page);
  await tab(page, /Learn$/);
  await page.screenshot({ path: 'test-results/ipad-slides.png' });
  await page.getByRole('button', { name: 'Read it all on one page' }).click();
  const on = page.getByRole('button', { name: 'Show me an example' });
  await page.mouse.move(400, 600);
  await page.mouse.wheel(0, 4000);
  await expect(on).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: 'test-results/ipad-onepage.png' });
});

test('a short window keeps room to write', async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 440 });
  await open(page);
  await tab(page, /Try it$/);
  const box = (await page.locator('[data-tour="lesson-editor"]').boundingBox())!;
  expect(box.height).toBeGreaterThan(80);
});

test('writing a mastered lesson again: Check, the tabs and the results all stay', async ({ page }) => {
  const done = { streak: 2, typedPass: true, attempts: 2, mastered: true };
  await open(page, { concepts: { basics: { [lesson.subskill]: done } }, updatedAt: 1 });
  await tab(page, /Try it$/);
  await typeCode(page, lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('All tests pass', { exact: false }).or(page.getByText('You’ve got this one.')).first()).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText('You’ve got this one.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Tests' })).toBeVisible();
  if (lesson.more?.length) await expect(page.getByRole('group', { name: 'Problems in this lesson' })).toBeVisible();
  // still theirs to change and check again
  await typeCode(page, `${lesson.doit.reference}\nprint("more")`);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.console-line', { hasText: 'more' })).toBeVisible({ timeout: 20_000 });
});
