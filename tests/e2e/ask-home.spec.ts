// A question asked on Home opens the lesson with Pip's answer on the screen, even when that lesson was left at Try it
// (on a phone the chat is under the code there).
import { expect, test } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { signInApi, skipTour } from './account';

for (const step of ['define', 'doit'])
  test(`a question from Home, lesson left at ${step}: the answer is on the screen`, async ({ page }, info) => {
    const at = Date.now() - 6e4, subskill = basics.lessons[0]!.subskill;
    await page.route('**/api/progress', (r) => r.fulfill({ json: r.request().method() === 'GET' ? { concepts: {}, last: { concept: 'basics', subskill, step }, spots: { basics: { subskill, step, slide: 0, line: 0, at } }, updatedAt: at } : { ok: true } }));
    await page.route('**/api/tutor', async (r) => {
      await new Promise((ok) => setTimeout(ok, 1200));
      await r.fulfill({ status: 200, contentType: 'text/plain', body: 'You can’t add text and a number. Turn the number into text with str(1).' });
    });
    await skipTour(page);
    await signInApi(page);
    await page.goto('/');
    await page.getByPlaceholder('Ask Pip anything…').fill('Why does print("a" + 1) give me an error?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const answer = page.getByText('Turn the number into text with').first();
    await expect(answer).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `test-results/ask-home-${step}-${info.project.name}.png` });
    await expect(answer).toBeInViewport();
  });
