// "Name and picture", and the way back to a lesson they left half done.
import { expect, test, type Page } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import { signInApi, skipTour } from './account';

const png = async (page: Page, w: number, h: number) =>
  Buffer.from(
    await page.evaluate(([w, h]) => {
      const c = document.createElement('canvas');
      c.width = w!, c.height = h!;
      const x = c.getContext('2d')!;
      x.fillStyle = '#2f6fed', x.fillRect(0, 0, w!, h!);
      x.fillStyle = '#ffd166', x.beginPath(), x.arc(w! / 2, h! / 2, h! / 3, 0, 7), x.fill();
      return c.toDataURL('image/png').split(',')[1]!;
    }, [w, h]),
    'base64',
  );
const openSheet = async (page: Page) => {
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Your profile' }).click();
  await page.getByRole('button', { name: 'Change your name and picture' }).click();
  return page.getByRole('dialog', { name: 'Name and picture' });
};

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('change a name and a picture, and take the picture off', async ({ page }, info) => {
  test.skip(!local, 'uses its own test accounts, which only a dev machine can make');
  const who = `e2e-name-${info.project.name}`;
  await skipTour(page);
  await signInApi(page, who);
  await page.request.post('/api/account/name', { data: { name: 'Test Student' } });
  await page.request.post('/api/account/picture', { data: { jpeg: null } });
  await page.goto('/');
  let sheet = await openSheet(page);
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled(); // nothing changed yet
  await sheet.getByLabel('Your name').fill('   ');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet.getByText('Type a name.')).toBeVisible();
  await sheet.getByLabel('Your name').fill('Zoë  Park');
  // something that isn't a picture says so and changes nothing
  await sheet.getByLabel('Choose a picture').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await expect(sheet.getByText('That picture didn’t open. Try a JPG or PNG.')).toBeVisible();
  await sheet.getByLabel('Choose a picture').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: await png(page, 1600, 900) });
  await expect(sheet.locator('img')).toBeVisible();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/name-sheet-${info.project.name}.png` });
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  // it is on the account, not only on this page
  await page.reload();
  const me = page.getByRole('button', { name: 'Account: Zoë Park' });
  await expect(me.locator('img')).toBeVisible();
  expect(await me.locator('img').evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([256, 256]);
  await page.screenshot({ path: `test-results/name-profile-${info.project.name}.png` });

  sheet = await openSheet(page);
  await sheet.getByRole('button', { name: 'Remove' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Account: Zoë Park' }).locator('img')).toHaveCount(0);
  expect((await page.request.get('/api/account/picture')).status()).toBe(404);
});

test('the server only takes a small JPEG and a real name, and shows a picture to nobody else', async ({ page }, info) => {
  test.skip(!local, 'uses its own test accounts, which only a dev machine can make');
  await signInApi(page, `e2e-face-${info.project.name}`);
  const post = (path: string, data: object) => page.request.post(path, { data }).then((r) => r.status());
  expect(await post('/api/account/picture', { jpeg: Buffer.from('<svg onload="alert(1)">').toString('base64') })).toBe(400);
  expect(await post('/api/account/picture', { jpeg: '/9j/<script>' })).toBe(400);
  expect(await post('/api/account/picture', {})).toBe(400);
  expect(await post('/api/account/picture', { jpeg: `/9j/${'A'.repeat(130_000)}` })).toBe(413);
  expect(await post('/api/account/name', { name: ' \n\t ' })).toBe(400);
  expect(await post('/api/account/name', { name: { a: 1 } })).toBe(400);
  const long = await (await page.request.post('/api/account/name', { data: { name: `Ana\n${'x'.repeat(90)}` } })).json();
  expect(long.user.name).toBe(`Ana ${'x'.repeat(36)}`);
  expect(await post('/api/account/picture', { jpeg: '/9j/AAAA' })).toBe(200);
  const got = await page.request.get('/api/account/picture');
  expect(got.headers()['content-type']).toBe('image/jpeg');
  await signInApi(page, `e2e-name-${info.project.name}`);
  expect((await page.request.get('/api/account/picture')).status()).toBe(404); // someone else sees their own (none)
  await page.context().clearCookies();
  expect((await page.request.get('/api/account/picture')).status()).toBe(401);
});

test('a lesson left half done has a way back under Continue', async ({ page }, info) => {
  const [a, b] = [conceptOrder[0]!, conceptOrder[2]!];
  const [left, now] = [concepts[a]!.lessons[1]!, concepts[b]!.lessons[0]!];
  const progress = {
    concepts: {}, updatedAt: Date.now(),
    parts: { [`${a}/${concepts[a]!.lessons[0]!.subskill}`]: 3, [`${a}/${left.subskill}`]: 1, [`${b}/${now.subskill}`]: 1 },
    last: { concept: b, subskill: now.subskill, step: 'define' },
  };
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: progress }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.locator('[data-tour="home-continue"]')).toContainText(now.title);
  const back = page.getByRole('button', { name: `Finish what you left: ${left.title}` });
  await expect(back).toBeVisible();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/left-${info.project.name}.png` });
  await back.click();
  await expect(page.locator('[data-tour="home-continue"]')).toHaveCount(0);
  await expect(page.getByText(left.title).filter({ visible: true }).first()).toBeVisible();
});
