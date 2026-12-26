// The first-run intro and tour are saved on the account: finish them in one browser, sign in from another (nothing
// saved there), and neither starts over. "Show the tutorial again" still brings them back.
import { expect, test } from '@playwright/test';
import { TOUR_STEPS } from '../../src/tour/steps';
import { E2E } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('signing in somewhere new doesn’t start the tutorial over', async ({ browser }, info) => {
  test.skip(!local, 'uses a test account, which only a dev machine allows');
  test.setTimeout(240_000); // every card, in two browsers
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
  await expect(tour.getByText('Hi, I’m Pip')).toBeVisible();
  // every card, to the end: what it points at is on screen, and the card doesn't cover it
  const cards = TOUR_STEPS.filter((s) => s.screen === 'home');
  for (const [i, s] of cards.entries()) {
    await expect(tour.getByText(s.title, { exact: true })).toBeVisible({ timeout: 20_000 });
    await pa.waitForTimeout(1000);
    if (s.target) {
      const spot = (await pa.locator(`[data-tour="${s.target}"]`).filter({ visible: true }).first().boundingBox())!, card = (await tour.boundingBox())!;
      expect(spot.y, s.id).toBeGreaterThanOrEqual(0);
      expect(spot.y + Math.min(spot.height, 80) <= card.y || spot.y >= card.y + card.height || spot.x + spot.width <= card.x || spot.x >= card.x + card.width, `${s.id} is under its card`).toBe(true);
    }
    await pa.screenshot({ path: `test-results/tour-${info.project.name}-${i + 1}.png` });
    await tour.getByRole('button', { name: i === cards.length - 1 ? 'Done' : 'Next', exact: true }).click();
  }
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
  await expect(pb.getByRole('dialog').getByText('Hi, I’m Pip')).toBeVisible();
  await expect.poll(async () => (await (await pb.request.get('/api/me')).json()).user.tours).toEqual([]);
  await b.close();
});
