// "What's new" goes to people who already had an account, once; new accounts get the tutorial instead.
// And finished Try it code is still there after a reload.
import { expect, test, type Page } from '@playwright/test';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { NEWS } from '../../src/news/items';
import { signInApi, skipTour } from './account';

async function start(page: Page, account: { createdAt: number; news: string | null }) {
  const seen: string[] = [];
  let news = account.news;
  await page.route('**/api/me', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    await r.fulfill({ json: { ...j, user: { ...j.user, createdAt: account.createdAt, news } } });
  });
  await page.route('**/api/news/seen', async (r) => {
    news = r.request().postDataJSON().id;
    seen.push(news!);
    const res = await r.fetch(); // the real server remembers it too
    expect(res.ok()).toBe(true);
    await r.fulfill({ response: res });
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.locator('#splash').waitFor({ state: 'detached' }).catch(() => {}); // the start-up animation is over
  return seen;
}

test('someone who already had an account sees the What’s new banner once, with every picture', async ({ page }, info) => {
  const seen = await start(page, { createdAt: NEWS.released - 86_400_000, news: null });
  const banner = page.getByRole('region', { name: 'What’s new' });
  await expect(banner).toBeVisible();
  await expect.poll(() => seen).toEqual([NEWS.id]); // marked as shown on the account the moment it is on screen
  await page.screenshot({ path: `test-results/news-banner-${info.project.name}.png` });
  await banner.getByRole('button', { name: 'See what’s new' }).click();
  const dialog = page.getByRole('dialog', { name: NEWS.title });
  await expect(dialog).toBeVisible();
  for (const it of NEWS.items) await expect(dialog.getByRole('heading', { name: it.title })).toBeAttached();
  // every change you can open has a button that opens it
  for (const it of NEWS.items) if (it.go) await expect(dialog.getByRole('button', { name: it.go.label })).toBeAttached();
  // every picture really loads
  const imgs = dialog.locator('ol img'); // the changes' pictures, not the header's object
  await expect(imgs).toHaveCount(NEWS.items.length);
  for (let i = 0; i < NEWS.items.length; i++) {
    await imgs.nth(i).scrollIntoViewIfNeeded();
    await expect.poll(() => imgs.nth(i).evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(600);
    if (i === 0 || i === 3 || i === 6) await page.screenshot({ path: `test-results/news-dialog-${i}-${info.project.name}.png` });
  }
  await dialog.getByRole('button', { name: 'Got it' }).click();
  // the server remembers: the account itself now says it was shown
  const me = await (await page.request.get('/api/me')).json();
  expect(me.user.news).toBe(NEWS.id);

  // next visit, and on any other device (nothing saved here): no banner
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('py-tutor.news.')).forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('region', { name: 'What’s new' })).toHaveCount(0);
  expect(seen).toHaveLength(1);
  // still there to read again, from the profile menu
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'What’s new' }).click();
  await expect(page.getByRole('dialog', { name: NEWS.title })).toBeVisible();
});

test('a new account never sees the banner (the tutorial covers it)', async ({ page }) => {
  const seen = await start(page, { createdAt: NEWS.released + 1000, news: null });
  await page.waitForTimeout(1500);
  await expect(page.getByRole('region', { name: 'What’s new' })).toHaveCount(0);
  expect(seen).toHaveLength(0);
});

test('finished Try it code is still there after a reload, and Start over clears it', async ({ page }) => {
  const lesson = dictionaries.lessons[0];
  await start(page, { createdAt: NEWS.released + 1000, news: null });
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: 'ok\n␞{"verdict":"none","next":"stay"}' }));
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
  await page.getByRole('textbox', { name: 'Your code' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(lesson.doit.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText(/all tests pass/i).first()).toBeVisible({ timeout: 40_000 });
  const lastLine = lesson.doit.reference.trim().split('\n').at(-1)!.trim();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Your code' })).toContainText(lastLine, { timeout: 30_000 }); // not wiped
  // go Home and come back in: still there
  await page.getByRole('button', { name: 'Home' }).first().click();
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
  await expect(page.getByRole('textbox', { name: 'Your code' })).toContainText(lastLine);
  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Start over with the starter code' }).click();
  await expect(page.getByRole('textbox', { name: 'Your code' })).not.toContainText(lastLine);
});

test('a What’s new button opens the feature it is about', async ({ page }) => {
  await start(page, { createdAt: NEWS.released - 86_400_000, news: null });
  await page.getByRole('region', { name: 'What’s new' }).getByRole('button', { name: 'See what’s new' }).click();
  const dialog = page.getByRole('dialog', { name: NEWS.title });
  await dialog.getByRole('button', { name: 'Open the cheat sheet' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Cheat sheet' })).toBeVisible();
});
