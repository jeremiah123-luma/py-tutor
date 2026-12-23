// Test accounts. Usernames start with "e2e-" so they never count as active students in the budget.
import { expect, type Page } from '@playwright/test';

export const E2E = {
  username: `e2e-${process.env.E2E_WHO ?? 'bot'}`,
  password: process.env.E2E_PASSWORD ?? 'e2e-local-password',
};

/** On the iPhone size every click is a finger's tap, as it is on a phone. (The test browser's mouse also lands in the
 *  wrong place when the Mac has a second screen plugged in.) */
export function fingers(page: Page) {
  if (page.context().browser()?.browserType().name() !== 'webkit') return;
  const proto = Object.getPrototypeOf(page.locator('body')) as { click: unknown; tap: (o?: object) => Promise<void>; fingers?: boolean };
  if (proto.fingers) return;
  proto.fingers = true;
  proto.click = function (this: { tap: (o?: object) => Promise<void> }, o?: object) {
    return this.tap(o);
  };
}

// One sign-in per test process, reused by every test after it. Each sign-in writes a session to Cloudflare KV, and
// the free plan allows 1,000 writes a day: a full live check that signed in for every test used most of that.
const sessions = new Map<string, Awaited<ReturnType<import('@playwright/test').BrowserContext['cookies']>>>();

/** Sign in through the API (sets the session cookie), creating the test account the first time. */
export async function signInApi(page: Page, who = E2E.username) {
  fingers(page);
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
  // two runs side by side can both find no account and both try to make it: the slower one signs in
  if (r.status() === 409 && (await page.request.post('/api/auth/login', { data: { username: who, password: E2E.password } })).ok()) {
    sessions.set(who, await page.context().cookies());
    return;
  }
  if (!r.ok()) throw new Error(`could not create test account: ${r.status()} ${await r.text()}`);
  sessions.set(who, await page.context().cookies());
}

/** Skip the first-run tutorial in tests that aren't about it. */
export async function skipTour(page: Page) {
  fingers(page);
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
  await page.locator('[data-tour="home-continue"]').waitFor(); // Home is up
  const stone = page.getByRole('button', { name: new RegExp(`^${esc}(,|$)`) });
  // units already behind them are folded to a line each
  const bundle = page.getByRole('button', { name: /^Units 1 to/ });
  if (await bundle.count()) await bundle.click();
  for (const fold of await page.getByRole('button', { name: /^Show unit/ }).all()) if (!(await stone.count())) await fold.click();
  await stone.first().click();
  const whole = page.getByRole('button', { name: 'Open the whole lesson' });
  const go = page.locator('ol').getByRole('button', { name: new RegExp(`: ${esc}$`, 'i') });
  await go.waitFor();
  if (await whole.isVisible()) await whole.click();
  else await go.click();
}

/** Open the lesson the path is on, whole (its own six steps), in place of its next short part. */
export async function openWhole(page: Page) {
  await page.locator('[data-tour="home-continue"]').waitFor();
  await page.getByRole('button', { name: /, next up$/ }).click();
  await page.getByRole('button', { name: 'Open the whole lesson' }).click();
}
