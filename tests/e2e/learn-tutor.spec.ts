// The tutor on the Learn step opens inside the lesson stage, in the spot the lesson art had, and closing it brings
// the art back. Nothing slides in over the page.
import { expect, test } from '@playwright/test';
import { openWhole, signInApi, skipTour } from './account';

test('Learn: Ask Pip opens in the stage in place of the art, and closes back to it', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 500, body: 'no AI in this test' }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openWhole(page);
  const stage = page.getByRole('region', { name: 'Lesson slides' });
  await expect(stage).toBeVisible();
  const laptop = info.project.name === 'laptop';
  if (laptop) await expect(stage.getByRole('figure', { name: 'The idea, acted out' })).toBeVisible();

  await stage.getByRole('button', { name: 'Ask Pip' }).click();
  const tutor = stage.getByRole('complementary', { name: 'Ask Pip' });
  await expect(tutor).toBeVisible();
  await expect(stage.getByRole('figure', { name: 'The idea, acted out' })).toHaveCount(0);
  await expect(tutor.getByText(/^Stuck, or just curious/)).toBeVisible();
  if (laptop) await expect(tutor.getByRole('textbox')).toBeFocused();
  // inside the stage, not over the page
  const s = (await stage.boundingBox())!, t = (await tutor.boundingBox())!;
  expect(t.x).toBeGreaterThanOrEqual(s.x);
  expect(t.x + t.width).toBeLessThanOrEqual(s.x + s.width + 1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/learn-tutor-${info.project.name}.png` });

  await page.keyboard.press('Escape');
  await expect(tutor).toHaveCount(0);
  if (laptop) await expect(stage.getByRole('figure', { name: 'The idea, acted out' })).toBeVisible();
  await expect(stage.getByRole('button', { name: 'Ask Pip' })).toBeVisible();
});

test('the tutor can show a small example as real code, and the box sends with Enter on a computer', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  const meta = { verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' };
  const said = 'Here is the idea on different data:\n```\nages = {"Ana": 19}\nages["Ben"] = 21\nprint(ages["Ben"])\n```\nNow try it with your own dictionary.\n1. Line 2: `prices` is never made.\n2. Line 5: the loop never ends.';
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: `${said}\n\u241e${JSON.stringify(meta)}` }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openWhole(page);
  const stage = page.getByRole('region', { name: 'Lesson slides' });
  await stage.getByRole('button', { name: 'Ask Pip' }).click();
  const tutor = stage.getByRole('complementary', { name: 'Ask Pip' });
  const box = tutor.getByRole('textbox');
  await box.fill('how do I add a key?');
  // a computer says so once, above the box; a phone's return key is a new line and the button sends
  const laptop = info.project.name === 'laptop';
  const tip = tutor.getByRole('note').filter({ hasText: 'Shift + Enter makes a new line' });
  await expect(tip).toHaveCount(laptop ? 1 : 0);
  if (laptop) {
    // really on screen: nothing cuts it off or sits on top of it
    await expect(tip).toHaveCSS('opacity', '1');
    await expect(tip).toBeInViewport({ ratio: 1 });
    expect(await tip.evaluate((n) => { const b = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(b.left + 20, b.top + b.height / 2)); })).toBe(true);
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: `test-results/enter-tip-${info.project.name}.png` });
  await box.press(laptop ? 'Shift+Enter' : 'Enter');
  await expect(tip).toHaveCount(0); // they know now
  await box.pressSequentially('d["x"] = 1');
  await expect(box).toHaveValue('how do I add a key?\nd["x"] = 1'); // that did not send
  if (laptop) await box.press('Enter');
  else await tutor.getByRole('button', { name: 'Send', exact: true }).click();
  const code = tutor.getByLabel('Pip’s example');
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
