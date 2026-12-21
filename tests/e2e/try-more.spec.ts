// "Try more?": once a lesson's Try it passes, another problem like it opens in its place, with its own tests.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';
import { concepts } from '../../src/curriculum';
import { moreFor } from '../../src/curriculum/more';

test('Try more opens an extra problem, grades it with its own tests, and goes back', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in this test' }));
  const lesson = concepts.basics!.lessons[0];
  const extra = moreFor(lesson);
  expect(extra.length).toBeGreaterThanOrEqual(2);
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(`^${concepts.basics!.title}`) }).first().click();
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  const editor = page.locator('.cm-content');
  const type = async (code: string) => {
    await expect(editor).toHaveCount(1); // the screen it replaced has finished fading out
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(code);
  };
  await expect(page.getByRole('button', { name: 'Try more?' })).toHaveCount(0); // not before a pass
  await type(lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  const more = page.getByRole('button', { name: 'Try more?' }).first();
  await expect(more).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: `test-results/try-more-offer-${info.project.name}.png` });
  await more.click();

  await expect(page.getByRole('button', { name: 'Extra 1', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(extra[0].prompt.slice(0, 40))).toBeVisible();
  await page.screenshot({ path: `test-results/try-more-open-${info.project.name}.png` });
  // the lesson's own answer is not this problem's answer
  await type(extra[0].wrong[0]);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByRole('button', { name: /^Try (more\?|another)$/ })).toHaveCount(0);
  await type(extra[0].reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByRole('button', { name: 'Try another' })).toBeVisible({ timeout: 60_000 });

  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  await page.getByRole('button', { name: 'Original', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Extra 1', exact: true })).not.toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(lesson.doit.prompt.slice(0, 40))).toBeVisible();
});
