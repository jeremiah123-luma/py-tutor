// Onboarding end to end: sign up (no class code), add a passkey, sign back in with only the passkey,
// the first-run tour, and the used-up-help pop-up through to the admin approving more.
import { expect, test } from '@playwright/test';
import { E2E, openWhole } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');
const shot = (name: string) => `test-results/onboarding-${name}-${test.info().project.name}.png`;

test('sign up, passkey, tour, sign out, passkey sign-in', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'laptop' && info.project.name !== 'phone', 'Chromium only (virtual passkey)');
  test.skip(!local, 'the live site refuses e2e- usernames, so test accounts are only made on a dev machine');
  // A virtual Face ID / Touch ID so passkeys work headless.
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
  });

  const username = `e2e-${info.project.name.slice(0, 2)}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  await page.goto('/');
  // First visit: the intro plays before anything else, and moves on with taps or arrow keys.
  const intro = page.getByRole('dialog', { name: 'What py-tutor is' });
  await expect(intro).toBeVisible();
  await expect(intro.getByText('No more three tabs', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: shot('0-intro') });
  await page.keyboard.press('ArrowRight'); // the >_ mark -> the topic wheel
  await page.keyboard.press('ArrowRight'); // -> the tabs flying apart
  await expect(intro.getByText('No more three tabs', { exact: true })).toBeVisible();
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  await intro.getByRole('button', { name: 'Get started' }).click();
  await expect(intro).toHaveCount(0, { timeout: 5000 });
  // Get started goes straight to Pip, who asks a name; someone with an account is one tap from signing in.
  await expect(page.getByRole('heading', { name: 'Hi, I’m Pip! What should I call you?' })).toBeVisible();
  await page.getByRole('button', { name: 'I have an account' }).click();
  await expect(page.getByRole('tab', { name: 'Sign in' })).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: shot('1-sign-in') });
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'What py-tutor is' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Create account' }).click();
  // page 1: username and password
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Use at least 8 characters for your password.')).toBeVisible(); // said on page 1
  await page.getByLabel('Password').fill(E2E.password);
  await page.screenshot({ path: shot('2-create-account') });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // page 2: the name
  await expect(page.getByRole('heading', { name: 'Hi, I’m Pip. What should I call you?' })).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeFocused();
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot('2b-your-name') });
  await page.getByLabel('Your name').fill('Jordan Test');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();

  // Right after sign-up: offer a passkey.
  await expect(page.getByText('You’re in, Jordan.')).toBeVisible();
  await page.screenshot({ path: shot('3-passkey-offer') });
  await page.getByRole('button', { name: 'Add a passkey' }).click();

  // First-run tour on home.
  const tour = page.getByRole('dialog');
  await expect(tour.getByText('Hi, I’m Pip')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('4-tour-welcome') });
  await tour.getByRole('button', { name: 'Next' }).click();
  await expect(tour.getByText('Start here')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('5-tour-spotlight') });
  await tour.getByRole('button', { name: /Skip/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();

  // Sign out, then back in with only the passkey.
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: /Sign out/ }).click();
  await page.getByRole('button', { name: 'Sign in with a passkey' }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0); // the tour doesn't come back
  const me = await (await page.request.get('/api/me')).json();
  expect(me.user.username).toBe(username);
  expect(me.user.passkeys).toBe(1);

  // Removing it (for example a passkey made on the old address) brings back "Add a passkey".
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Remove my passkey' }).click();
  await expect(page.getByText('Passkey removed.')).toBeVisible();
  expect((await (await page.request.get('/api/me')).json()).user.passkeys).toBe(0);
  await page.getByRole('button', { name: /^Account:/ }).click();
  await expect(page.getByRole('menuitem', { name: /Add a passkey/ })).toBeVisible();
});

test('sign-up answers on the live site without making an account', async ({ request }, info) => {
  test.skip(info.project.name !== 'laptop', 'one browser is enough');
  // a password that is too short is turned down by the server before any account exists
  const r = await request.post('/api/auth/signup', { data: { name: 'Jordan Test', username: `check-${Date.now().toString(36)}`, password: 'short' } });
  expect(r.status()).toBe(400);
  expect((await r.json()).field).toBe('password');
  // the first sign-up page's check: a free name and a good password pass, a short one doesn't
  const ok = await request.post('/api/auth/signup/check', { data: { username: `check-${Date.now().toString(36)}`, password: 'long enough password' } });
  expect(ok.status()).toBe(200);
  const short = await request.post('/api/auth/signup/check', { data: { username: `check-${Date.now().toString(36)}`, password: 'short' } });
  expect((await short.json()).field).toBe('password');
});

test('hitting the cap: pop-up, Ask for more, admin approves', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'laptop', 'one browser is enough');
  test.skip(!local, 'needs a local admin account');
  const username = `e2e-cap-${Date.now().toString(36)}`;
  const name = `Casey ${username.slice(-5)}`; // unique, so earlier runs' approvals on the admin page don't match
  await page.request.post('/api/auth/signup', { data: { name, username, password: E2E.password } });
  await page.addInitScript(() => localStorage.setItem('py-tutor.tour.skip-all', '1'));
  // Pretend the allowance is used up for this one call (the cap math itself is unit-tested).
  await page.route('**/api/tutor', (r) =>
    r.fulfill({ status: 402, json: { error: 'cap', usage: { date: '', spentToday: 0.21, allowance: 0.2, bonus: 0, capped: true, active: 5, monthSpent: 3, budget: 30, admin: false } } }),
  );
  await page.goto('/');
  await openWhole(page);
  const next = page.getByRole('button', { name: 'Next', exact: true });
  for (let k = 0; k < 10 && !(await page.getByRole('button', { name: 'Show me an example' }).isVisible()); k++) await next.click();
  await page.getByRole('button', { name: 'Show me an example' }).click();
  await page.locator('#composer').fill('what is a key?');
  await page.locator('#composer').press('ControlOrMeta+Enter');

  const pop = page.getByRole('dialog');
  await expect(pop.getByText('That’s all my help for today')).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: shot('6-cap') });
  await pop.getByRole('button', { name: 'Ask for more' }).click();
  await expect(pop.getByText('Request saved.')).toBeVisible();

  // The admin sees the request and approves +$0.50.
  const admin = await browser.newContext({ baseURL: info.project.use.baseURL });
  const ar = admin.request;
  const login = await ar.post('/api/auth/login', { data: { username: 'e2e-admin', password: E2E.password } });
  if (!login.ok()) await ar.post('/api/auth/signup', { data: { name: 'Admin', username: 'e2e-admin', password: E2E.password, code: 'dev-admin' } });
  const ap = await admin.newPage();
  await ap.addInitScript(() => localStorage.setItem('py-tutor.tour.skip-all', '1'));
  await ap.goto('/');
  await ap.getByRole('button', { name: /^Account:/ }).click();
  await ap.getByRole('menuitem', { name: /Admin: how it’s going/ }).click();
  await expect(ap.getByText(name).first()).toBeVisible({ timeout: 20_000 }); // reads every account, slow on a busy machine
  await ap.screenshot({ path: shot('7-admin'), fullPage: true });
  const row = ap.locator('div', { hasText: `@${username}` }).filter({ has: ap.getByRole('button', { name: '+$0.50' }) }).last();
  await row.getByRole('button', { name: '+$0.50' }).click();
  await expect(ap.getByText(`${name}: approved +$0.50`, { exact: false })).toBeVisible();
  const me = await (await page.request.get('/api/me')).json();
  expect(me.usage.bonus).toBeCloseTo(0.5);
  await admin.close();
});
