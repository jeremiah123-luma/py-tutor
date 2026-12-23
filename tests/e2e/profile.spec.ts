// The profile: their own first and latest programs, run for real; the game; and an outfit for Pip that a unit earned.
import { expect, test } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import { signInApi, skipTour } from './account';

const key = (back: number) => {
  const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
  d.setHours(12), d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const two = {
  parts: Object.fromEntries(conceptOrder.slice(0, 5).flatMap((id, u) => concepts[id]!.lessons.slice(0, u === 4 ? 2 : 9).map((l) => [`${id}/${l.subskill}`, 3]))),
  quiz: { basics: Object.fromEntries(concepts.basics!.lessons.map((l) => [l.subskill, { best: 6, last: 6, of: 6 }])) },
  days: Object.fromEntries([0, 1, 2, 3, 4].map((n) => [key(n), true])),
  tally: { [key(0)]: { pts: 1340, parts: 3 } },
  shown: { 'snow-2025': true, 'pic-5': true },
  programs: { first: { code: 'print("Hi, I am Jojo")', key: 'basics/variables', at: Date.now() - 14 * 864e5 }, last: { code: 'def total(prices):\n    bill = 0\n    for p in prices:\n        bill += p\n    return bill\n\nprint(total([4, 6, 2]))', key: 'functions/nope', at: Date.now() } },
};

test('two weeks in: run both programs, dress Pip, and it is saved', async ({ page }, info) => {
  const shot = (n: string) => page.screenshot({ path: `test-results/profile-${info.project.name}-${n}.png`, fullPage: false });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let saved: { wear?: { hat: string } } = {};
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { concepts: {}, updatedAt: Date.now(), ...two } });
    saved = r.request().postDataJSON();
    return r.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/friends?*', (r) => r.fulfill({ json: { friends: ['Maya R', 'Leo'].map((name, i) => ({ id: `f${i}`, name, streak: 4 - i * 4, today: !i, nudged: false, nudgedMe: false })) } }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Your profile' }).click();
  await expect(page.getByRole('heading', { name: 'Look how far you’ve come' })).toBeVisible();
  await expect(page.getByText('4 of 11 done')).toBeAttached();
  await page.waitForTimeout(1200);
  await shot('1');
  for (const [name, says] of [['Your first', 'Hi, I am Jojo'], ['Your latest', '12']] as const) {
    await page.getByRole('button', { name: new RegExp(`^Run: ${name}`) }).click();
    await expect(page.locator('.mo-yours', { hasText: name }).getByRole('status')).toHaveText(says, { timeout: 45_000 });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const [i, id] of ['pf-friends', 'pf-game', 'pf-pics', 'pf-units'].entries()) {
    await page.evaluate((x) => document.getElementById(x)!.scrollIntoView(), id);
    await page.waitForTimeout(500);
    await shot(`${i + 2}`);
  }
  // an outfit from a finished unit goes on; one from a unit ahead says how to earn it
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Dress Pip' }).click();
  await page.getByRole('button', { name: /^Headphones/ }).click();
  await expect(page.getByRole('button', { name: /^Headphones/ })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => saved.wear?.hat).toBe('phones');
  await page.waitForTimeout(700);
  await shot('6');
  await page.getByRole('button', { name: /^Chef hat/ }).click();
  await expect(page.getByRole('status')).toHaveText('Finish Functions to earn the chef hat.');
  expect(saved.wear?.hat).toBe('phones');
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Look how far you’ve come' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the first day: nothing looks broken, and it leads to writing something', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Your profile' }).click();
  await expect(page.getByRole('heading', { name: 'Your programs' })).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `test-results/profile-${info.project.name}-fresh.png` });
  await page.getByRole('button', { name: 'Go to my next lesson' }).click();
  await expect(page.getByRole('progressbar', { name: 'Part 1 of 3' })).toBeVisible();
});
