// Pip in the small places: each screen shows its own picture, only one of him, and nothing runs off the side.
import { expect, test, type Page } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { fingers, signInApi, skipTour } from './account';

async function pip(page: Page, id: string, shot: string, project: string) {
  await expect(page.locator(`[data-pip="${id}"] canvas`)).toBeVisible();
  await expect(page.locator('[data-pip]')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // something is drawn on it
  expect(await page.locator(`[data-pip="${id}"] canvas`).evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0))).toBe(true);
  await page.waitForTimeout(1700);
  await page.screenshot({ path: `test-results/spot-${project}-${shot}.png` });
}

test('before signing in: the name tag, making an account, a lost password', async ({ page }, info) => {
  const go = info.project.name;
  fingers(page);
  await page.route('**/api/auth/signup/check', (r) => r.fulfill({ json: { ok: true } }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.getByRole('dialog', { name: 'What py-tutor is' })).toHaveCount(0, { timeout: 8000 });
  await page.getByRole('button', { name: 'Forgot your password?' }).click();
  await pip(page, 'search', 'search', go);
  await page.getByRole('button', { name: 'Back to sign in' }).click();
  await page.getByRole('button', { name: 'Try a lesson, no account' }).click();
  await page.getByLabel('Your name or nickname').fill('Maximiliana-Rose');
  await pip(page, 'tag', 'tag', go);
});

async function home(page: Page, to = '/', progress: unknown = null) {
  await page.route('**/api/progress', (r) => r.fulfill({ json: r.request().method() === 'GET' ? progress : { ok: true } }));
  await skipTour(page);
  await signInApi(page);
  await page.goto(to);
  await page.locator('[data-tour="home-continue"]').waitFor();
}

test('on Home: a reminder and a friend’s invitation', async ({ page }, info) => {
  await page.addInitScript(() => {
    // the test browsers don't all have notifications
    const w = window as unknown as Record<string, unknown>;
    w.Notification = Object.assign(function () {}, { permission: 'default', requestPermission: async () => 'default' });
    w.PushManager ??= function () {};
  });
  await page.route('**/api/reminders', (r) => r.fulfill({ json: { key: 'BAAA', hour: null } }));
  await page.route('**/api/friends/from', (r) => r.fulfill({ json: { name: 'Maya' } }));
  await home(page, '/#friend=abc123abc123abc123abc123', { parts: { [`basics/${basics.lessons[0]!.subskill}`]: 1 }, days: { [new Date(Date.now() - 864e5).toLocaleDateString('en-CA')]: true }, updatedAt: Date.now() - 864e5 });
  await expect(page.getByRole('heading', { name: 'Start a streak with Maya?' })).toBeVisible();
  await pip(page, 'five', 'five', info.project.name);
  await page.getByRole('button', { name: 'Not now' }).click();
  const today = page.getByRole('button', { name: /^Today:/ }); // folded to one row on a phone
  if (await today.isVisible()) await today.click();
  await page.getByRole('button', { name: 'Remind me each day' }).click();
  await pip(page, 'bell', 'bell', info.project.name);
});

test('the visualizer before it runs, and feedback once it is sent', async ({ page }, info) => {
  await page.route('**/api/feedback', (r) => r.fulfill({ json: r.request().method() === 'GET' ? { items: [] } : { ok: true, id: 'x' } }));
  await home(page);
  await page.getByRole('button', { name: 'Visualize' }).first().click();
  await pip(page, 'loupe', 'loupe', info.project.name);
  await page.goto('/');
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Send feedback' }).click();
  await page.getByLabel('What happened, and what did you expect to happen?').fill('More dictionaries, please');
  await page.getByRole('button', { name: 'Send to us' }).click();
  await expect(page.getByText('Sent. Thank you.')).toBeVisible();
  await expect(page.locator('[data-pip="sent"]')).toBeInViewport({ ratio: 0.9 });
  await pip(page, 'sent', 'sent', info.project.name);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.locator('[data-tour="home-continue"]')).toBeVisible();
});

test('the day’s AI help is used up', async ({ page }, info) => {
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 402, json: { error: 'cap', usage: { daySpent: 1, dayLimit: 1, monthSpent: 1, budget: 40 } } }));
  await home(page);
  const ask = page.getByPlaceholder('Ask Pip anything…');
  await ask.fill('what is a list?');
  await ask.press('Enter');
  await expect(page.getByRole('heading', { name: 'That’s all my help for today' })).toBeVisible();
  await expect(page.locator('[data-pip="empty"] canvas')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/spot-${info.project.name}-empty.png` });
});

test('the server can’t be reached when the app opens: it says so, and Try again gets back in', async ({ page }, info) => {
  await home(page);
  await page.route('**/api/me', (r) => r.abort());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'I can’t connect' })).toBeVisible({ timeout: 15_000 });
  await page.locator('#splash').waitFor({ state: 'detached' });
  await pip(page, 'unplugged', 'unplugged', info.project.name);
  await page.unroute('**/api/me');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('[data-tour="home-continue"]')).toBeVisible();
});
