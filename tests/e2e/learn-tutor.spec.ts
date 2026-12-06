// The tutor on the Learn step opens inside the lesson stage, in the spot the lesson art had, and closing it brings
// the art back. Nothing slides in over the page.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

test('Learn: Ask the tutor opens in the stage in place of the art, and closes back to it', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in this test' }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^Dictionaries/ }).first().click();
  const stage = page.getByRole('region', { name: 'Lesson slides' });
  await expect(stage).toBeVisible();
  const laptop = info.project.name === 'laptop';
  if (laptop) await expect(stage.locator('.lesson-art')).toBeVisible();

  await stage.getByRole('button', { name: 'Ask the tutor' }).click();
  const tutor = stage.getByRole('complementary', { name: 'Ask the tutor' });
  await expect(tutor).toBeVisible();
  await expect(stage.locator('.lesson-art')).toHaveCount(0);
  await expect(tutor.getByText('Stuck, or curious?')).toBeVisible();
  if (laptop) await expect(tutor.getByRole('textbox')).toBeFocused();
  // inside the stage, not over the page
  const s = (await stage.boundingBox())!, t = (await tutor.boundingBox())!;
  expect(t.x).toBeGreaterThanOrEqual(s.x);
  expect(t.x + t.width).toBeLessThanOrEqual(s.x + s.width + 1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/learn-tutor-${info.project.name}.png` });

  await page.keyboard.press('Escape');
  await expect(tutor).toHaveCount(0);
  if (laptop) await expect(stage.locator('.lesson-art')).toBeVisible();
  await expect(stage.getByRole('button', { name: 'Ask the tutor' })).toBeVisible();
});

test('the tutor can show a small example as real code, and Enter in the box starts a new line', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  const meta = { verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' };
  const said = 'Here is the idea on different data:\n```\nages = {"Ana": 19}\nages["Ben"] = 21\nprint(ages["Ben"])\n```\nNow try it with your own dictionary.\n1. Line 2: `prices` is never made.\n2. Line 5: the loop never ends.';
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: `${said}\n\u241e${JSON.stringify(meta)}` }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^Dictionaries/ }).first().click();
  const stage = page.getByRole('region', { name: 'Lesson slides' });
  await stage.getByRole('button', { name: 'Ask the tutor' }).click();
  const tutor = stage.getByRole('complementary', { name: 'Ask the tutor' });
  const box = tutor.getByRole('textbox');
  await box.fill('how do I add a key?');
  await box.press('Enter');
  await box.pressSequentially('d["x"] = 1');
  await expect(box).toHaveValue('how do I add a key?\nd["x"] = 1'); // Enter did not send
  await box.press('ControlOrMeta+Enter');
  const code = tutor.getByLabel('The tutor’s example');
  await expect(code).toBeVisible();
  await expect(code).toContainText('ages["Ben"] = 21');
  await expect(tutor.getByText('```')).toHaveCount(0);
  await expect(tutor.getByText('Now try it with your own dictionary.')).toBeVisible();
  const problems = tutor.locator('ol > li').filter({ hasText: /^\d\.Line \d/ });
  await expect(problems).toHaveCount(2);
  await expect(problems.nth(1)).toContainText('Line 5: the loop never ends.');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/tutor-code-${info.project.name}.png` });
});
