// Takes the pictures for "What's new" (public/whats-new/*.jpg) from the real app. Only runs when asked:
//   E2E_SHOTS=1 npx playwright test tests/e2e/whats-new-shots.spec.ts --project=laptop
import { expect, test, type Locator, type Page } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_SHOTS, 'set E2E_SHOTS=1 to retake the What’s new pictures');
test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

const key = (back: number) => {
  const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
  d.setHours(12), d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const saved = {
  concepts: {},
  parts: Object.fromEntries(conceptOrder.slice(0, 4).flatMap((id, u) => concepts[id]!.lessons.slice(0, u === 3 ? 3 : 99).map((l) => [`${id}/${l.subskill}`, 3]))),
  days: Object.fromEntries([0, 1, 2, 3, 4].map((n) => [key(n), true])),
  tally: { [key(0)]: { pts: 120, parts: 1 } },
  shown: { 'snow-2025': true, 'snow-2026': true, 'pic-5': true },
  wear: { hat: 'phones' },
};

/** A picture 8 wide by 5 high, `w` wide, centred on something (or placed from its top left with x and y). */
async function snap(page: Page, name: string, around: Locator, w: number, at?: { x: number; y: number }) {
  await page.waitForTimeout(900);
  const b = (await around.boundingBox())!, vp = page.viewportSize()!, h = (w * 5) / 8;
  const x = Math.max(0, Math.min(vp.width - w, at ? b.x + at.x : b.x + (b.width - w) / 2));
  const y = Math.max(0, Math.min(vp.height - h, at ? b.y + at.y : b.y + (b.height - h) / 2));
  await page.screenshot({ path: `public/whats-new/${name}.jpg`, type: 'jpeg', quality: 84, clip: { x, y, width: w, height: h } });
}

async function home(page: Page, was: object = saved) {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { ...was, updatedAt: Date.now() } }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/friends?*', (r) => r.fulfill({ json: { friends: ['Maya', 'Leo'].map((name, i) => ({ id: `f${i}`, name, streak: 4 - i, today: !i, nudged: false, nudgedMe: false })) } }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.locator('[data-tour="home-continue"]').waitFor();
  await page.waitForTimeout(2500); // the start-up screen fades away
}

test('the path, friends and the box on Overview', async ({ page }) => {
  await home(page);
  const pip = page.locator('.path-pip:not(.path-pip-later)').last();
  await pip.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 330));
  await page.screenshot({ path: 'test-results/whats-new-path-full.png' });
  await snap(page, 'parts', pip, 600, { x: -290, y: -130 });
  await page.setViewportSize({ width: 1280, height: 1100 });
  const friends = page.getByRole('region', { name: 'Friends' });
  await friends.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: 'test-results/whats-new-friends-full.png' });
  await snap(page, 'friends', friends, 520, { x: -120, y: -40 });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  const box = page.getByPlaceholder('counting with a dictionary');
  await box.fill('looping over a list of names');
  await box.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await snap(page, 'test-me', box, 760, { x: -60, y: -150 });
});

test('Pip on the profile', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Your profile' }).click();
  await expect(page.getByRole('button', { name: 'Dress Pip' })).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/whats-new-profile-full.png' });
  await snap(page, 'pip', page.getByRole('button', { name: 'Dress Pip' }), 640, { x: -390, y: -330 });
});

test('the game', async ({ page }) => {
  await home(page);
  await page.getByRole('region', { name: 'Your version' }).getByRole('button', { name: 'Play' }).click();
  const box = page.getByRole('textbox', { name: 'Type your answer' });
  for (const s of ['Maya', '7']) {
    if (await page.getByRole('button', { name: 'Play again' }).count()) break;
    await expect(box).toBeVisible({ timeout: 45_000 });
    await box.fill(s);
    await box.press('Enter');
    await page.waitForTimeout(700);
  }
  await page.screenshot({ path: 'test-results/whats-new-game-full.png' });
  await snap(page, 'game', page.getByRole('log'), 800);
});

test('name and picture', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Your profile' }).click();
  await page.getByRole('button', { name: 'Change your name and picture' }).click();
  await snap(page, 'name', page.getByRole('dialog', { name: 'Name and picture' }), 700);
});

test('what a word means, in a lesson', async ({ page }) => {
  test.setTimeout(240_000);
  // up to "view", in Looping through a dictionary
  const all = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((l) => `${id}/${l.subskill}`)), at = all.indexOf('dictionaries/loop-items');
  await home(page, { ...saved, parts: Object.fromEntries(all.slice(0, at).map((k) => [k, 3])), last: { concept: 'dictionaries', subskill: 'loop-items', step: 'define' } });
  await page.locator('[data-tour="home-continue"]').click();
  const word = page.locator('.term-pill').first(), skip = page.getByRole('button', { name: 'Skip this question' }), on = page.getByRole('button', { name: 'Continue', exact: true });
  for (let i = 0; i < 12; i++) {
    await skip.or(on).or(word).first().waitFor();
    if (await word.count()) break;
    await ((await skip.count()) ? skip : on).click();
    await page.waitForTimeout(700);
  }
  await expect(word).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/whats-new-help-full.png' });
  await snap(page, 'help', word, 650, { x: -150, y: -195 });
});

test('a lesson left half done', async ({ page }) => {
  const [a, b] = [concepts[conceptOrder[0]!]!, concepts[conceptOrder[2]!]!];
  const at = (c: number, l: number) => `${conceptOrder[c]}/${concepts[conceptOrder[c]!]!.lessons[l]!.subskill}`;
  await home(page, { ...saved, parts: { [at(0, 0)]: 3, [at(0, 1)]: 1, [at(2, 0)]: 1 }, last: { concept: conceptOrder[2], subskill: b.lessons[0]!.subskill, step: 'define' } });
  const left = page.getByRole('button', { name: `Finish what you left: ${a.lessons[1]!.title}` });
  await expect(left).toBeVisible();
  await page.screenshot({ path: 'test-results/whats-new-back-full.png' });
  await snap(page, 'back', left, 570, { x: -40, y: -228 });
});
