// The big moments, in the real app: a finished part leads through one of them at most, the student's own line makes it
// happen, and the game runs in real Python.
import { expect, test, type Page } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import type { Concept } from '../../src/types';
import { quizFor } from '../../src/curriculum/quiz';
import { planPart } from '../../src/loop/bites';
import { signInApi, skipTour } from './account';
import { doPart } from './play';

const units = conceptOrder.map((id) => concepts[id]!) as Concept[];
const done = (n: number) => Object.fromEntries(units.slice(0, n).flatMap((c) => c.lessons.map((l) => [`${c.id}/${l.subskill}`, 3])));
const key = (back: number) => {
  const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
  d.setHours(12), d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
/** Sign in with this progress; what the app saves is kept in the returned box. */
async function start(page: Page, progress: object) {
  const box: { saved: Record<string, any> } = { saved: {} };
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { concepts: {}, updatedAt: Date.now(), ...progress } });
    box.saved = r.request().postDataJSON();
    return r.fulfill({ json: { ok: true } });
  });
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  return box;
}
const inWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('the chest is opened by running it, pays once, and its level says how the unit went', async ({ page }, info) => {
  const c = units[0]!;
  const quiz = { [c.id]: Object.fromEntries(c.lessons.map((l) => [l.subskill, { best: 6, last: 6, of: 6 }])) };
  const box = await start(page, { parts: done(1), quiz });
  await page.getByRole('button', { name: `Show unit 1: ${c.title}` }).click();
  await page.getByRole('button', { name: `Open the ${c.title} chest` }).click();
  await expect(page.getByRole('heading', { name: 'Unit finished!' })).toBeVisible();
  await expect(page.getByText('Prism chest')).toBeVisible();
  await page.screenshot({ path: info.outputPath('1-chest.png') });
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: '+40 points' })).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath('2-open.png') });
  expect(await inWidth(page)).toBe(true);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: `Show unit 1: ${c.title}` }).click();
  await expect(page.getByRole('button', { name: `${c.title} chest, opened` })).toBeDisabled();
  await expect.poll(() => box.saved.freezes?.[`unit-${c.id}`]).toBeTruthy();
});

test('a streak goal: the number goes in range(), and it stays with the account', async ({ page }, info) => {
  const box = await start(page, { parts: done(0), days: { [key(1)]: true, [key(0)]: true } });
  if (info.project.name !== 'laptop') await page.getByRole('button', { name: /^Today: streak/ }).click();
  await page.getByRole('button', { name: /Pick a streak goal/ }).click();
  await page.getByRole('radio', { name: /^14/ }).click();
  await expect(page.getByRole('listitem').first()).toContainText('range(14)');
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: '14 days it is.' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('goal.png') });
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => box.saved.aim?.n).toBe(14);
  if (info.project.name !== 'laptop') await page.getByRole('button', { name: /^Today: streak/ }).click();
  await expect(page.getByRole('button', { name: /Goal: 14 days/ })).toContainText('12 to go');
});

test('the game at the version they are at, in real Python', async ({ page }, info) => {
  test.setTimeout(90_000);
  await start(page, { parts: done(11) });
  if (info.project.name !== 'laptop') await page.getByRole('button', { name: /^Today: streak/ }).click();
  const card = page.getByRole('region', { name: 'Your version' });
  await expect(card).toContainText('5.0');
  await page.screenshot({ path: info.outputPath('home.png') });
  await card.getByRole('button', { name: 'Play' }).click();
  const box = page.getByRole('textbox', { name: 'Type your answer' });
  const say = async (s: string) => {
    await expect(box).toBeVisible({ timeout: 45_000 });
    await box.fill(s);
    await box.press('Enter');
  };
  await say('jojo');
  await say('seven');
  await expect(page.getByRole('log')).toContainText('Numbers only');
  // halve the numbers left until it is found, as any good player would
  for (let lo = 1, hi = 100, turn = 0; turn < 8 && (await page.getByRole('button', { name: 'Play again' }).count()) === 0; turn++) {
    const mid = Math.floor((lo + hi) / 2), before = ((await page.getByRole('log').textContent()) ?? '').length;
    await say(String(mid));
    await expect.poll(async () => ((await page.getByRole('log').textContent()) ?? '').length).toBeGreaterThan(before + 8);
    const last = ((await page.getByRole('log').textContent()) ?? '').slice(before);
    if (last.includes('Higher')) lo = mid + 1;
    else if (last.includes('Lower')) hi = mid - 1;
    else break;
  }
  await expect(page.getByRole('log')).toContainText(/Fewest tries ---\s*Jojo \d/);
  await page.screenshot({ path: info.outputPath('game.png') });
  expect(await inWidth(page)).toBe(true);
  // the scoreboard is still there for the next player
  await page.getByRole('button', { name: 'Play again' }).click();
  await say('maya');
  await expect(page.getByRole('log')).not.toContainText('First game ever');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'Your path through Python' })).toBeAttached();
});

test('back after a few days: Pip wakes up, nothing is lost, and it goes on to the next lesson', async ({ page }, info) => {
  const box = await start(page, { parts: done(2), days: { [key(8)]: true, [key(7)]: true } });
  await expect(page.getByRole('heading', { name: 'Shh. Pip’s asleep.' })).toBeVisible();
  await expect(page.getByText('It’s been 6 days.')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/moment-${info.project.name}-back-1.png` });
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: 'You’re back, Test!' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText(`All ${units[0]!.lessons.length + units[1]!.lessons.length} lessons you finished are still here. Next up: ${units[2]!.lessons[0]!.title}.`);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/moment-${info.project.name}-back-2.png` });
  expect(await inWidth(page)).toBe(true);
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(page.getByRole('progressbar', { name: 'Part 1 of 3' })).toBeVisible();
  await expect.poll(() => box.saved.shown?.[`back-${key(7)}`]).toBe(true);
});

// everything done but the last part of the last lesson, with a freeze used two days ago
const lastUnit = units[units.length - 1]!, last = lastUnit.lessons[lastUnit.lessons.length - 1]!;
const nearly = {
  parts: { ...done(units.length), [`${lastUnit.id}/${last.subskill}`]: 2 },
  days: { [key(7)]: true, [key(6)]: true, [key(4)]: true, [key(3)]: true, [key(1)]: true },
  freezes: { ...Object.fromEntries(units.map((c) => [`unit-${c.id}`, key(60)])), 'aim-1': key(7) },
};
const finish = async (page: Page) => {
  await page.locator('[data-tour="home-continue"]').click();
  await expect(page.getByRole('progressbar', { name: 'Part 3 of 3' })).toBeVisible();
  await page.waitForTimeout(1200);
  await doPart(page, planPart(last, quizFor(lastUnit.id, last.subskill), 3), async () => undefined, undefined, last);
  await page.getByRole('button', { name: 'Back to my path' }).click();
};

test('a freeze that was used is said once, after the next part', async ({ page }, info) => {
  test.setTimeout(150_000);
  const box = await start(page, nearly);
  await finish(page);
  await expect(page.getByRole('heading', { name: /^You missed / })).toBeVisible();
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: 'Still 6 days' })).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-results/moment-${info.project.name}-saved.png` });
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => box.saved.shown?.[`saved-${key(2)}`]).toBe(true);
  await expect(page.getByRole('heading', { name: 'Your path through Python' })).toBeAttached();
});

test('the end of the course, and on to the profile', async ({ page }, info) => {
  test.setTimeout(150_000);
  const box = await start(page, { ...nearly, shown: { [`saved-${key(2)}`]: true, 'version-5': true } });
  await finish(page);
  await expect(page.getByRole('heading', { name: 'All 74 lessons. Done.' })).toBeVisible();
  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(page.getByRole('heading', { name: 'You did it, Test!' })).toBeVisible();
  await expect(page.getByText('Test can code')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/moment-${info.project.name}-grad.png` });
  expect(await inWidth(page)).toBe(true);
  await page.getByRole('button', { name: 'See how far you’ve come' }).click();
  await expect(page.getByRole('button', { name: 'Dress Pip' })).toBeVisible();
  await expect.poll(() => box.saved.shown?.grad).toBe(true);
});
