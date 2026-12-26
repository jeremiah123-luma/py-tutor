// Starring a Try it problem: it shows on Home under Redo later, Redo opens it with the starter code (his old code
// gone), and taking the star off removes it.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour, openLesson } from './account';
import { concepts } from '../../src/curriculum';

test('star a Try it problem, redo it from scratch from Home, take the star off', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const saved: { stars?: Record<string, { on: boolean }> }[] = [];
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: null });
    saved.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in this test' }));
  const c = concepts.basics!;
  const lesson = c.lessons[0];
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /starred to redo/ })).toHaveCount(0); // nothing starred yet
  await openLesson(page, lesson.title);
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();

  // write something, then star it
  const editor = page.locator('.cm-content');
  await expect(editor).toHaveCount(1);
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText('# my old attempt\n');
  const star = page.getByRole('button', { name: 'Star to redo later' });
  await star.click();
  await expect(page.getByRole('button', { name: 'Starred to redo' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: `test-results/stars-${info.project.name}-starred.png` });
  await expect.poll(() => saved.some((p) => p.stars?.[`basics/${lesson.subskill}/0`]?.on === true), { timeout: 10_000 }).toBe(true);

  // Home says so on the path, and that opens the list on the Overview
  await page.getByRole('button', { name: 'Back to home' }).first().click();
  if (info.project.name !== 'laptop') await page.getByRole('button', { name: /^Today: streak/ }).click();
  await page.getByRole('button', { name: '1 starred to redo' }).click();
  const list = page.getByRole('list', { name: 'Starred to redo' });
  await expect(list).toBeVisible();
  await expect(list).toContainText(lesson.title);
  await list.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/stars-${info.project.name}-home.png` });

  // Redo: Try it with the starter code, his old attempt gone, still starred
  await list.getByRole('button', { name: new RegExp(`^Redo`) }).click();
  await expect(page.getByRole('button', { name: 'Starred to redo' })).toBeVisible();
  await expect(editor).toHaveCount(1);
  await expect(editor).not.toContainText('my old attempt');
  if (lesson.doit.starter.trim()) await expect(editor).toContainText(lesson.doit.starter.split('\n')[0]!.trim());

  // the star comes off from the lesson, and Home no longer lists it
  await page.getByRole('button', { name: 'Starred to redo' }).click();
  await expect(page.getByRole('button', { name: 'Star to redo later' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to home' }).first().click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Redo later' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
