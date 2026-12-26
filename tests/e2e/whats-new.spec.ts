// What's new: the popup opens from the account menu, its pictures load, and every button lands where it says. The
// banner on Home shows once to an account older than the round (only once the round has a date, set at deploy).
import { expect, test, type Page } from '@playwright/test';
import { NEWS } from '../../src/news/items';
import { signInApi, skipTour } from './account';

test.skip(!NEWS.items.length, 'no round to show');

async function start(page: Page) {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.locator('[data-tour="home-continue"]').waitFor();
}
const open = async (page: Page) => {
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'See what’s new' }).click();
  return page.getByRole('dialog', { name: NEWS.title });
};

test('the popup: every picture loads, nothing is wider than the screen, and each button goes where it says', async ({ page }, info) => {
  test.setTimeout(300_000);
  await start(page);
  let box = await open(page);
  await expect(box.locator('img')).toHaveCount(NEWS.items.length + 1);
  for (const img of await box.locator('img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await box.getByLabel('Changes').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  // the clip stays small beside the title, which stays on one line
  expect((await box.locator('img').first().boundingBox())!.width).toBeLessThan(110);
  expect((await box.getByRole('heading', { name: NEWS.title }).boundingBox())!.height).toBeLessThan(60);
  await box.getByLabel('Changes').evaluate((e) => e.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/whats-new-${info.project.name}-1.png` });
  await box.getByLabel('Changes').evaluate((e) => e.scrollTo(0, e.clientHeight * 0.9));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/whats-new-${info.project.name}-2.png` });

  const lands: Record<string, () => Promise<void>> = {
    profile: () => expect(page.getByRole('button', { name: 'Dress Pip' })).toBeVisible(),
    part: () => expect(page.getByRole('progressbar', { name: 'Part 1 of 3' })).toBeVisible(),
    game: () => expect(page.getByRole('button', { name: 'Dress Pip' })).toBeVisible(), // no version yet: the profile's ladder
    overview: () => expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page'),
    name: () => expect(page.getByRole('dialog', { name: 'Name and picture' })).toBeVisible(),
  };
  for (const it of NEWS.items) {
    if (!it.go) continue;
    if (!(await box.count())) {
      await page.goto('/');
      const leave = page.getByRole('button', { name: 'Leave this part' }); // a part that was open opens again
      await page.getByRole('button', { name: /^Account:/ }).or(leave).first().waitFor();
      if (await leave.count()) await leave.click();
      box = await open(page);
    }
    await box.getByRole('button', { name: it.go.label }).click();
    await expect(box).toHaveCount(0);
    await lands[it.go.to]!();
  }
});

test('the banner shows once', async ({ page }, info) => {
  test.skip(!NEWS.released && !process.env.E2E_NEWS, 'the round has no date yet');
  // an account from before the round that hasn't been shown it, until the page says it has
  let seen: string | null = null;
  await page.route('**/api/me', async (r) => {
    const res = await r.fetch(), j = await res.json();
    if (j?.user) j.user = { ...j.user, createdAt: 1, news: seen };
    await r.fulfill({ response: res, json: j });
  });
  await page.route('**/api/news/seen', (r) => {
    seen = NEWS.id;
    return r.fulfill({ json: { ok: true } });
  });
  await start(page);
  const banner = page.getByRole('region', { name: 'What’s new' });
  await expect(banner).toBeVisible();
  await expect(banner).toContainText(NEWS.headline);
  await page.waitForTimeout(3000); // the start-up screen fades away
  await page.screenshot({ path: `test-results/whats-new-${info.project.name}-banner.png` });
  await banner.getByRole('button', { name: 'See what’s new' }).click();
  await page.getByRole('dialog', { name: NEWS.title }).getByRole('button', { name: 'Got it' }).click();
  await expect.poll(() => seen).toBe(NEWS.id);
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('py-tutor.news.')).forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  await page.locator('[data-tour="home-continue"]').waitFor();
  await page.waitForTimeout(800);
  await expect(banner).toHaveCount(0);
});
