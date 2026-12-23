// What a tester trying to break the app found, done again in a real browser.
import { expect, test, type Page } from '@playwright/test';
import { skipTour } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');
const signUp = async (page: Page, who: string) => {
  const username = `e2e-${who}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const r = await page.request.post('/api/auth/signup', { data: { name: who, username, password: 'rex-local-pass' } });
  expect(r.ok()).toBe(true);
  return (await r.json()).user.id as string;
};
const saved = async (page: Page) => (await (await page.request.get('/api/progress')).json()) as { days?: Record<string, boolean>; parts?: Record<string, number>; tally?: Record<string, { pts: number }> } | null;
const openPart = async (page: Page) => {
  await page.getByRole('button', { name: /, next up$/ }).click();
  await page.getByRole('button', { name: /^Start/ }).last().click();
};
test.beforeEach(() => test.skip(!local, 'makes accounts'));

test('a shared computer: one student’s tab can never save into the next one’s account', async ({ page, context }) => {
  await skipTour(page);
  const ann = await signUp(page, 'ann');
  await page.goto('/');
  await expect(page.locator('.stone').first()).toBeVisible();
  // Bob signs in from another tab
  const other = await context.newPage();
  await skipTour(other);
  await signUp(other, 'bob');
  // the server refuses Ann's progress on Bob's sign-in, whatever her tab does
  const put = await page.request.put('/api/progress', { headers: { 'x-progress-for': ann }, data: { concepts: {}, updatedAt: Date.now(), days: { '2026-01-01': true } } });
  expect(put.status()).toBe(409);
  // and her tab stops as soon as he is in
  await other.goto('/');
  await expect(page.getByText(/Someone else signed in/)).toBeVisible();
  await expect(page.locator('.stone')).toHaveCount(0);
  expect((await saved(other))?.days ?? {}).toEqual({});
});

test('two tabs on one account: what one earns, the other counts on from', async ({ page, context }) => {
  await skipTour(page);
  await signUp(page, 'tabs');
  await page.goto('/');
  await expect(page.locator('.stone').first()).toBeVisible();
  const other = await context.newPage();
  await skipTour(other);
  await other.goto('/');
  await expect(other.locator('.stone').first()).toBeVisible();
  const day = await page.evaluate(() => new Intl.DateTimeFormat('en-CA').format(new Date()));
  // the first tab earns 10 points: the second one hears about it and shows today as done
  await page.evaluate(async (d) => {
    const who = (await (await fetch('/api/me')).json()).user.id;
    new BroadcastChannel('py-tutor-progress').postMessage({ who, p: { concepts: {}, updatedAt: Date.now(), days: { [d]: true }, tally: { [d]: { pts: 10, parts: 1 } }, parts: { 'basics/variables': 1 } } });
  }, day);
  await expect(other.getByText(/Start a streak/)).toHaveCount(0);
});

test('a double click moves one screen, not two', async ({ page }) => {
  await skipTour(page);
  await signUp(page, 'twice');
  await page.goto('/');
  await openPart(page);
  await expect(page.getByRole('progressbar').first()).toBeVisible();
  const at = async () => Number(await page.getByRole('progressbar').first().getAttribute('aria-valuenow'));
  const go = page.locator('.bite-sheet .chunky, .bite-foot .chunky').last();
  for (let k = 0; k < 5; k++) {
    const was = await at();
    // an answer is judged as soon as it is tapped; a screen to read goes straight on
    if (!(await go.isVisible())) await page.getByRole('list', { name: 'Answers' }).getByRole('button').first().click();
    const label = (await go.textContent())!.trim();
    await page.waitForTimeout(500); // someone who has read it
    await go.dblclick();
    await page.waitForTimeout(600);
    expect(await at(), `screen ${k + 1}, ${label}`).toBe(was + 1);
    if (await page.getByText('Put the lines back in order').isVisible()) break;
  }
});

test('Python that can’t download says so, and comes back by itself', async ({ page }) => {
  await skipTour(page);
  await signUp(page, 'wifi');
  let down = true;
  await page.route('**/pyodide/**', (r) => (down ? r.abort() : r.continue()));
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualize', exact: true }).click();
  await page.locator('main, body').getByRole('button', { name: 'Visualize', exact: true }).last().click();
  await expect(page.getByText(/Python didn’t finish loading/).first()).toBeVisible({ timeout: 30_000 });
  down = false;
  await page.getByRole('button', { name: 'Visualize', exact: true }).last().click();
  await expect(page.getByText(/^Step 1 of|step 1 of/i).first()).toBeVisible({ timeout: 40_000 });
});

test('a huge printout doesn’t freeze the page', async ({ page }) => {
  await skipTour(page);
  await signUp(page, 'loud');
  await page.goto('/');
  await page.getByRole('button', { name: /, next up$/ }).click();
  await page.getByRole('button', { name: 'Open the whole lesson' }).click();
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  const { typeCode } = await import('./account');
  await typeCode(page, 'for i in range(50000):\n    print("line", i)');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText(/more lines …/)).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText('line 49999', { exact: true })).toBeAttached();
  expect(await page.locator('.console-line').count()).toBeLessThan(500);
});
