// The intro, pushed around: everything a person, a bad connection or an odd browser can do to it. Whatever happens it
// must end on the real page with nothing left behind.
import { expect, test, type Page } from '@playwright/test';

const film = (p: Page) => p.getByRole('dialog', { name: 'What py-tutor is' });
const at = async (p: Page) => Number(await film(p).getAttribute('data-at', { timeout: 2000 }).catch(() => 99));
const rolling = (p: Page) => expect(film(p)).toHaveAttribute('data-at', /^\d/, { timeout: 15_000 });
const tap = (p: Page) => p.mouse.click(200, 400);
/** The page underneath is back: nothing covers it and it can be used. */
async function home(p: Page, timeout = 25_000) {
  await expect(film(p)).toHaveCount(0, { timeout });
  await expect.poll(() => p.evaluate(() => document.getElementById('root')!.hasAttribute('inert')), { timeout: 1000 }).toBe(false); // let go of a moment after it leaves
  await p.getByRole('button', { name: 'What is py-tutor?' }).click();
  await expect(p.getByRole('button', { name: 'Watch the short intro' })).toBeVisible();
}
let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

/** Notes where in the mix the music is started, and where the film was at that moment. */
const listen = (p: Page) =>
  p.addInitScript(() => {
    const w = window as unknown as { starts: [number, number][] };
    w.starts = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when?: number, from?: number) {
      if ((this.buffer?.duration ?? 0) > 5) w.starts.push([from ?? 0, Number(document.querySelector<HTMLElement>('[data-at]')?.dataset.at ?? 0)]);
      return start.call(this, when, from);
    };
  });
const starts = (p: Page) => p.evaluate(() => (window as unknown as { starts: [number, number][] }).starts);

test('plays by itself to the real page, and only on the first visit', async ({ page }) => {
  await page.goto('/');
  await rolling(page);
  await home(page);
  await page.reload();
  await expect(page.getByRole('button', { name: 'What is py-tutor?' })).toBeVisible();
  await expect(film(page)).toHaveCount(0);
});

test('a tap pauses and a tap carries on; the first one only starts the sound', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('py-tutor.intro.sound', '0'));
  await page.goto('/');
  await rolling(page);
  await tap(page);
  await expect(page.getByText('Paused · tap to keep going')).toBeVisible();
  await page.waitForTimeout(200);
  const held = await at(page);
  await page.waitForTimeout(700);
  expect(await at(page)).toBe(held);
  await tap(page);
  await expect(page.getByText('Paused · tap to keep going')).toHaveCount(0);
  await expect.poll(() => at(page)).toBeGreaterThan(held + 0.3);
});

test('the music joins at the picture’s own place, after a tap, a pause and a jump', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await rolling(page);
  if (!(await starts(page)).length) await tap(page);
  await expect.poll(async () => (await starts(page)).length).toBeGreaterThan(0);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await expect(page.getByText('Paused · tap to keep going')).toBeVisible();
  await page.keyboard.press('ArrowRight'); // jumping while paused plays on from there
  await expect(page.getByText('Paused · tap to keep going')).toHaveCount(0);
  await page.waitForTimeout(400);
  const all = await starts(page), last = all[all.length - 1]!;
  expect(last[0]).toBeGreaterThanOrEqual(6.7);
  for (const [sound, picture] of all) expect(sound).toBeGreaterThanOrEqual(picture - 0.35);
  expect(Math.abs(all[0]![0] - all[0]![1])).toBeLessThan(0.35);
});

test('tapping while it loads doesn’t start the music early or lose the beginning', async ({ page }) => {
  await listen(page);
  await page.route('**/intro/*.mp4', async (r) => (await new Promise((ok) => setTimeout(ok, 3500)), r.continue()));
  await page.goto('/');
  await expect(film(page)).toBeVisible();
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 10_000 });
  for (let i = 0; i < 4; i++) await tap(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  expect(await starts(page)).toEqual([]);
  await rolling(page);
  expect(await at(page)).toBeLessThan(1.5);
  await expect(page.getByText('Paused · tap to keep going')).toHaveCount(0);
});

test('a hundred random presses, then it still ends properly', async ({ page }) => {
  await page.goto('/');
  await rolling(page);
  const keys = ['ArrowLeft', 'Space', 'ArrowRight', 'ArrowLeft', 'k', 'Space', 'ArrowLeft', 'ArrowRight'];
  let n = 7; // the same "random" every time
  for (let i = 0; i < 100 && (await film(page).count()); i++) {
    n = (n * 31 + 11) % 101;
    if (n % 9 === 0) await tap(page);
    else if (n % 13 === 0) await page.locator('[data-sound-toggle]').click({ timeout: 1000 }).catch(() => undefined);
    else await page.keyboard.press(keys[n % keys.length]!);
  }
  if (await film(page).count()) for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  await home(page);
});

for (const [name, block] of [
  ['the filmed shot', /\/intro\/.*\.(mp4|jpg)/],
  ['the music', /\/intro\/.*\.mp3/],
  ['the pictures', /\/art\/|\/pip-3d\//],
  ['the fonts', /\.woff2?/],
  ['all of them', /\/intro\/[^/]*\.(mp4|mp3|jpg)|\/art\/|\/pip-3d\/|\.woff2?/],
] as const)
  test(`still plays without ${name}`, async ({ page }) => {
    await page.route(block, (r) => r.abort());
    await page.goto('/');
    await rolling(page);
    await tap(page); // may only start the sound
    if (await page.getByText('Paused · tap to keep going').count()) await tap(page);
    await expect.poll(() => at(page), { timeout: 10_000 }).toBeGreaterThan(1);
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await home(page);
  });

test('a connection that never answers holds it up for a few seconds at most, and Skip works meanwhile', async ({ page }) => {
  await page.route('**/intro/*.mp4', () => undefined);
  await page.goto('/');
  await expect(film(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toBeVisible();
  await rolling(page);
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await home(page, 3000);
});

test('Skip before it has begun, and Escape pressed over and over', async ({ page }) => {
  await page.route('**/intro/*.mp4', async (r) => (await new Promise((ok) => setTimeout(ok, 2500)), r.continue().catch(() => undefined)));
  await page.goto('/');
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 10_000 });
  for (let i = 0; i < 5; i++) await page.keyboard.press('Escape');
  await home(page, 3000);
  await page.waitForTimeout(2800); // the late video arrives to a closed intro
  await expect(film(page)).toHaveCount(0);
});

test('turning the phone and resizing the window mid-film', async ({ page }) => {
  await page.goto('/');
  await rolling(page);
  const fits = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('[role=dialog] canvas')!; return Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) < 0.02 && c.width * c.height <= 2.5e6; });
  for (const [width, height] of [[844, 390], [390, 844], [320, 568], [2560, 1080], [1024, 1366], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(fits).toBe(true);
  }
  await home(page);
});

test('leaving the tab pauses it; coming back, one tap carries on', async ({ page }) => {
  await page.goto('/');
  await rolling(page);
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByText('Paused · tap to keep going')).toBeVisible();
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await tap(page);
  await expect(page.getByText('Paused · tap to keep going')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await home(page, 3000);
});

test('opened in a tab behind this one, it waits', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }));
  await listen(page);
  await page.goto('/');
  await expect(page.getByText('Paused · tap to keep going')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1000);
  expect(await at(page)).toBeLessThan(0.2);
  expect(await starts(page)).toEqual([]);
});

test('less motion: it doesn’t play by itself, but does when asked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'What is py-tutor?' })).toBeVisible();
  await home(page, 5000);
  await page.getByRole('button', { name: 'Watch the short intro' }).click();
  await rolling(page);
  await page.keyboard.press('Escape');
  await expect(film(page)).toHaveCount(0);
});

test('watched again and again, it always starts from the top and hands everything back', async ({ page }, info) => {
  await page.goto('/');
  await rolling(page);
  await page.keyboard.press('Escape');
  await home(page, 3000);
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Watch the short intro' }).click();
    await rolling(page);
    expect(await at(page)).toBeLessThan(1);
    for (let k = 0; k < i; k++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(film(page)).toHaveCount(0);
    // (Safari doesn't focus a button that is clicked, so there is nothing to hand back there)
    if (info.project.name !== 'iphone') await expect(page.getByRole('button', { name: 'Watch the short intro' })).toBeFocused();
  }
});

test('sound off is remembered, and then the music isn’t even downloaded', async ({ page }) => {
  await page.goto('/');
  await rolling(page);
  const button = page.locator('[data-sound-toggle]');
  if ((await button.getAttribute('aria-pressed')) === 'false') await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await home(page, 3000);
  let asked = 0;
  page.on('request', (r) => { if (r.url().endsWith('.mp3')) asked++; });
  await page.getByRole('button', { name: 'Watch the short intro' }).click();
  await rolling(page);
  expect(asked).toBe(0);
});

test('a browser with no Web Audio still gets the picture', async ({ page }) => {
  await page.addInitScript(() => { delete (window as unknown as Record<string, unknown>).AudioContext; });
  await page.goto('/');
  await rolling(page);
  await page.locator('[data-sound-toggle]').click();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await home(page);
});
