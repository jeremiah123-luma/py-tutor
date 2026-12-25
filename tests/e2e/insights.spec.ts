// The admin's "How it's going": a real student uses a lesson, and the admin sees it counted. Local only, because it
// needs a student account that isn't a test account (the live site refuses those, and they are never counted).
import { expect, test } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { E2E, openWhole, skipTour } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('a student’s lesson shows up on the admin page', async ({ page, browser }, info) => {
  test.skip(!local, 'needs a non-test student account, which only a dev machine allows');
  test.skip(info.project.name !== 'laptop', 'one run is enough: it counts into the same days');
  // one local student, reused (sign-up allows only 10 new accounts per network per 15 minutes)
  const username = 'insights-student';
  const login = await page.request.post('/api/auth/login', { data: { username, password: E2E.password } });
  if (!login.ok()) {
    const made = await page.request.post('/api/auth/signup', { data: { name: 'Maya Student', username, password: E2E.password } });
    // another copy of this test may have just made it
    if (!made.ok()) expect((await page.request.post('/api/auth/login', { data: { username, password: E2E.password } })).ok()).toBe(true);
  }
  await page.route('**/api/progress', (rt) => (rt.request().method() === 'GET' ? rt.fulfill({ json: null }) : rt.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await page.goto('/');
  await openWhole(page);
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
  await page.getByRole('button', { name: 'Check my code' }).click(); // the starter code fails
  await expect(page.getByText(/Check my code\./).first()).toBeVisible({ timeout: 30_000 }); // Python may still be loading
  await page.getByRole('button', { name: /^Hint/ }).first().click();
  // the counts go out when the page is hidden
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(800);

  const admin = await browser.newContext({ baseURL: info.project.use.baseURL });
  const adminIn = await admin.request.post('/api/auth/login', { data: { username: 'e2e-admin', password: E2E.password } });
  if (!adminIn.ok()) await admin.request.post('/api/auth/signup', { data: { name: 'Admin', username: 'e2e-admin', password: E2E.password, code: 'dev-admin' } });
  const data = await (await admin.request.get('/api/admin/insights?days=7')).json();
  const f = (name: string) => data.features.find((x: { name: string }) => x.name === name);
  expect(f('check:fail')?.students).toBeGreaterThanOrEqual(1);
  expect(f('hint:written')?.n).toBeGreaterThanOrEqual(1);
  expect(data.steps.find((s: { name: string }) => s.name === 'step:doit').students).toBeGreaterThanOrEqual(1);
  expect(data.lessons.find((l: { key: string }) => l.key === `basics/${basics.lessons[0]!.subskill}`).fails).toBeGreaterThanOrEqual(1);

  const ap = await admin.newPage();
  await ap.addInitScript(() => localStorage.setItem('py-tutor.tour.skip-all', '1'));
  await ap.goto('/');
  await ap.getByRole('button', { name: /^Account:/ }).click();
  await ap.getByRole('menuitem', { name: /Admin: how it’s going/ }).click();
  await expect(ap.getByRole('heading', { name: 'How it’s going' })).toBeVisible();
  await expect(ap.getByText('Check my code: failed')).toBeVisible();
  await expect(ap.getByText(basics.lessons[0]!.title).first()).toBeVisible();
  await ap.locator('#splash').waitFor({ state: 'detached' }).catch(() => {});
  await ap.waitForTimeout(600);
  await ap.locator('section[aria-labelledby="insights-h"]').screenshot({ path: 'test-results/admin-insights.png' });
  await admin.close();
});
