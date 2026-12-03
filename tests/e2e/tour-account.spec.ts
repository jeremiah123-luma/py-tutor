// The first-run intro and tour are saved on the account: finish them in one browser, sign in from another (nothing
// saved there), and neither starts over. "Show the tutorial again" still brings them back.
import { expect, test } from '@playwright/test';
import { E2E } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('signing in somewhere new doesn’t start the tutorial over', async ({ browser }, info) => {
  test.skip(!local, 'uses a test account, which only a dev machine allows');
  const username = `e2e-tour-${info.project.name}`;
  const progress = (r: import('@playwright/test').Route) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } }));

  // first browser: a new account sees the intro and the Home tour, and finishes them
  const a = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport, isMobile: info.project.use.isMobile, hasTouch: info.project.use.hasTouch });
  const pa = await a.newPage();
  await pa.route('**/api/progress', progress);
  // one account per layout, reused (sign-up has a limit per network); its tours start empty, like a new account's
  const login = await pa.request.post('/api/auth/login', { data: { username, password: E2E.password } });
  if (!login.ok()) expect((await pa.request.post('/api/auth/signup', { data: { name: 'Tour Test', username, password: E2E.password } })).ok()).toBe(true);
  expect((await (await pa.request.post('/api/tour/reset', { data: {} })).json()).user.tours).toEqual([]);
  await pa.goto('/');
  await pa.getByRole('button', { name: 'Skip intro' }).click();
  const tour = pa.getByRole('dialog');
  await expect(tour.getByText('Welcome to py-tutor')).toBeVisible();
  await tour.getByRole('button', { name: /Skip/ }).click();
  await expect(pa.getByRole('dialog')).toHaveCount(0);
  await expect.poll(async () => (await (await pa.request.get('/api/me')).json()).user.tours).toEqual(expect.arrayContaining(['intro', 'home']));
  await a.close();

  // second browser, nothing saved in it: straight to Home, no intro, no tour
  const b = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport, isMobile: info.project.use.isMobile, hasTouch: info.project.use.hasTouch });
  const pb = await b.newPage();
  await pb.route('**/api/progress', progress);
  expect((await pb.request.post('/api/auth/login', { data: { username, password: E2E.password } })).ok()).toBe(true);
  await pb.goto('/');
  await expect(pb.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  await pb.waitForTimeout(2500);
  await expect(pb.getByRole('dialog')).toHaveCount(0);
  await expect(pb.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);

  // the menu still replays it, and that clears it on the account too
  await pb.getByRole('button', { name: /^Account:/ }).click();
  await pb.getByRole('menuitem', { name: /tutorial again/ }).click();
  await expect(pb.getByRole('button', { name: 'Skip intro' })).toBeVisible();
  await expect.poll(async () => (await (await pb.request.get('/api/me')).json()).user.tours).toEqual([]);
  await b.close();
});
