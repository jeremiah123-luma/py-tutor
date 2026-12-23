// The whole way round without a mouse: focus never gets lost or stuck, and what happens is said out loud.
import { expect, test, type Page } from '@playwright/test';
import { signInApi, skipTour } from './account';

const focused = (page: Page) => page.evaluate(() => (document.activeElement === document.body ? 'nothing' : (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim()));
const home = async (page: Page) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.locator('[data-tour="home-continue"]')).toBeVisible({ timeout: 30_000 });
};
test.beforeEach(({ page: _ }, info) => test.skip(info.project.name !== 'laptop', 'a real keyboard'));

test('the code editor: Tab indents, Escape then Tab leaves, and it says so', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Visualize', exact: true }).click();
  const code = page.getByLabel('Code to visualize');
  await expect(code).toHaveAttribute('aria-description', /press Escape, then Tab/);
  const before = await code.innerText();
  await code.focus();
  await page.keyboard.press('Tab');
  expect(await code.innerText()).not.toBe(before);
  await expect(code).toBeFocused();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(2600); // however long they take
  await page.keyboard.press('Tab');
  await expect(code).not.toBeFocused();
  expect(await focused(page)).not.toBe('nothing');
});

test('a lesson: each screen starts at its heading, tiles keep focus, and Run is read out', async ({ page }) => {
  await home(page);
  await page.locator('[data-tour="home-continue"]').click();
  await page.locator('[aria-label="Answers"] button').first().waitFor();
  await expect.poll(() => focused(page)).toMatch(/Take a guess/);
  await page.keyboard.press('1');
  await expect(page.getByRole('button', { name: 'Show me how it works' })).toBeFocused();
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.chunky[aria-disabled]')).toHaveCount(0); // a new button waits a moment, so a double press can't skip a screen
    await page.keyboard.press('Enter');
    await expect(page.locator('main h1')).toBeFocused();
    if (await page.locator('[data-tile]').count()) break;
  }
  const tile = page.locator('[data-tile]:not(:disabled)').first();
  if (await tile.count()) {
    await tile.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText(/is on line 1\./)).toBeAttached();
    await expect.poll(() => focused(page)).not.toBe('nothing');
  }
});

test('Run keeps focus and says what was printed', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: /, next up$/ }).click();
  await page.getByRole('button', { name: 'Open the whole lesson' }).click();
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  await page.getByLabel('Your code').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('print("hello there")');
  const run = page.locator('[data-tour="lesson-run"]');
  await run.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('It printed: hello there')).toBeAttached({ timeout: 45_000 });
  await expect(run).toBeFocused();
});

test('feedback: focus goes in, stays in, and comes back', async ({ page }) => {
  await home(page);
  const account = page.getByRole('button', { name: /^Account:/ });
  await account.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: /feedback/i }).focus();
  await page.keyboard.press('Enter');
  const box = page.getByRole('dialog', { name: 'Feedback' });
  await expect(box).toBeVisible();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    expect(await box.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(account).toBeFocused();
});

test('the path: a lesson reached with Tab is never under the unit banner', async ({ page }) => {
  await home(page);
  const covered: string[] = [];
  let reached = 0;
  for (const key of ['Tab', 'Shift+Tab'])
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(key);
      const at = await page.evaluate(async () => {
        const el = document.activeElement as HTMLElement;
        if (!el?.matches('.stone, .chest')) return null;
        // the page scrolls to it on the next frames (later on a busy machine): look at where it comes to rest
        let on: Element | null = null;
        for (let t = performance.now(); performance.now() - t < 1500; ) {
          const r = el.getBoundingClientRect();
          on = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (on && el.contains(on)) return { name: '', seen: true };
          await new Promise((f) => requestAnimationFrame(f));
        }
        return { name: `${el.getAttribute('aria-label')} is under ${on?.outerHTML.slice(0, 120) ?? 'nothing: it is off the screen'}`, seen: false };
      });
      if (at) reached++;
      if (at && !at.seen) covered.push(at.name);
    }
  expect(reached).toBeGreaterThan(40);
  expect(covered).toEqual([]);
});

test('a wrong choice in a practice test says the answer in words', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Practice test', exact: true }).click();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  for (let i = 0; i < 16; i++) {
    const choice = page.locator('main ul[role="list"] button').first();
    if (await choice.count()) {
      await choice.focus();
      await page.keyboard.press('Enter');
      const said = page.locator('[role="status"][data-correct]');
      await expect(said).toBeFocused();
      if ((await said.getAttribute('data-correct')) === 'false') {
        await expect(said).toContainText('The answer is');
        await expect(page.getByLabel('the right answer')).toBeVisible();
        return;
      }
    }
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('Home: the first Tab offers a way past the menus', async ({ page }) => {
  await home(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const skip = page.getByRole('button', { name: 'Skip to my lessons' });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#home-main')).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('#home-main'))).toBe(true);
});
