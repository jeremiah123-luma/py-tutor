// Test accounts. Usernames start with "e2e-" so they never count as active students in the budget.
import { expect, type Page } from '@playwright/test';

export const E2E = {
  username: `e2e-${process.env.E2E_WHO ?? 'bot'}`,
  password: process.env.E2E_PASSWORD ?? 'e2e-local-password',
};

// One sign-in per test process, reused by every test after it. Each sign-in writes a session to Cloudflare KV, and
// the free plan allows 1,000 writes a day: a full live check that signed in for every test used most of that.
const sessions = new Map<string, Awaited<ReturnType<import('@playwright/test').BrowserContext['cookies']>>>();

/** Sign in through the API (sets the session cookie), creating the test account the first time. */
export async function signInApi(page: Page, who = E2E.username) {
  const kept = sessions.get(who);
  if (kept) {
    await page.context().addCookies(kept);
    const me = await (await page.request.get('/api/me')).json().catch(() => null);
    if (me?.user?.username === who) return;
    await page.context().clearCookies();
  }
  const login = await page.request.post('/api/auth/login', { data: { username: who, password: E2E.password } });
  if (login.ok()) {
    sessions.set(who, await page.context().cookies());
    return;
  }
  const r = await page.request.post('/api/auth/signup', { data: { name: 'Test Student', username: who, password: E2E.password } });
  if (!r.ok()) throw new Error(`could not create test account: ${r.status()} ${await r.text()}`);
  sessions.set(who, await page.context().cookies());
}

/** Skip the first-run tutorial in tests that aren't about it. */
export async function skipTour(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('py-tutor.tour.skip-all', '1');
    } catch {
      /* ignore */
    }
  });
}

/** Put code in the editor, replacing what is there, and make sure all of it landed. Safari's engine is fussy here:
 *  a screen that has only just opened can drop keys, and select-all followed by Delete swallows the next one, so the
 *  new code is typed over the selection. */
export async function typeCode(page: Page, code: string) {
  const editor = page.locator('.cm-content');
  const lines = (t: string) => t.split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n');
  await expect(async () => {
    await editor.click();
    if ((await editor.innerText()).trim()) {
      await page.keyboard.press('ControlOrMeta+a');
      if (!code) await page.keyboard.press('Delete');
    }
    if (code) await page.keyboard.insertText(code);
    await page.waitForTimeout(250);
    expect(lines(await editor.innerText())).toBe(lines(code));
  }).toPass({ timeout: 30_000 });
}

/** Home opens on the path. This opens the Overview instead (topic cards, the tutor box, Redo later). */
export async function overview(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('py-tutor.home.view', 'overview');
    } catch {
      /* ignore */
    }
  });
}

/** Open a lesson whole (its own six steps) from the path on Home: tap its stone, then the link in the card under it. */
export async function openLesson(page: Page, title: string) {
  const esc = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const go = page.getByRole('button', { name: new RegExp(`: ${esc}$`, 'i') });
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor(); // the path is up
  if (!(await go.isVisible())) await page.getByRole('button', { name: new RegExp(`^${esc}(,|$)`) }).click();
  await go.waitFor();
  // a lesson not finished yet opens one short part at a time; the whole lesson is the link under the button
  const whole = page.getByRole('button', { name: 'Open the whole lesson' });
  if (await whole.isVisible()) await whole.click();
  else await go.click();
}

/** Open the lesson the path is on, whole (its own six steps), in place of its next short part. */
export async function openWhole(page: Page) {
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Open the whole lesson' }).click();
}
