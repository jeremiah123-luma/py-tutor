// Friend streaks between two accounts, and a reminder that really goes out: signed, encrypted, sent once, and only on
// a day they haven't done anything. A tiny server here stands in for the browser's push service.
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

const LOCAL = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('a friend link starts a streak, and a nudge reaches the other side', async ({ page, browser }, info) => {
  test.skip(!LOCAL, 'changes two accounts');
  const size = info.project.name.slice(0, 2);
  const other = await browser.newContext();
  const them = await other.newPage();
  await signInApi(them, `e2e-fa-${size}`);
  await signInApi(page, `e2e-fb-${size}`);
  // start clean: an earlier run may have left them friends
  for (const f of (await (await page.request.get('/api/friends')).json()).friends ?? []) await page.request.post(`/api/friends/${f.id}/remove`, { data: {} });
  const { token } = await (await them.request.post('/api/friends/invite', { data: {} })).json();

  await skipTour(page);
  await page.goto(`/#friend=${token}`);
  await page.getByRole('button', { name: 'Start it' }).click();
  await expect(page.getByText(/have a streak now/)).toBeVisible();
  // on a phone the link opened Today by itself, so the friend is already on screen
  const friends = page.getByRole('region', { name: 'Friends' });
  await friends.getByRole('button', { name: 'Nudge' }).click();
  await expect(friends.getByRole('button', { name: 'Nudged' })).toBeDisabled();
  // the app sends its own calendar day: without it the server goes by New York's, which isn't always this machine's
  const day = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
  await expect.poll(async () => (await (await them.request.get(`/api/friends?day=${day}`)).json()).friends?.[0]?.nudgedMe).toBeTruthy();
  // it shows on the friend's own today, wherever they are: here, and where the date is already tomorrow (or still yesterday)
  for (const hours of [-12, 0, 14]) {
    const theirs = new Date(Date.now() + hours * 3_600_000).toISOString().slice(0, 10);
    const seen = async (d: string) => (await (await them.request.get(`/api/friends?day=${d}&off=${-hours * 60}`)).json()).friends[0].nudgedMe;
    expect(await seen(theirs), `${hours} hours from UTC`).toBe(true);
    expect(await seen(new Date(Date.parse(theirs) + 86_400_000).toISOString().slice(0, 10)), 'the day after').toBe(false);
  }
  // a link can't be used on yourself, and ending it clears both lists
  const mine = await (await page.request.post('/api/friends/invite', { data: {} })).json();
  expect((await page.request.post('/api/friends/accept', { data: { token: mine.token, day: '2026-01-01' } })).ok()).toBe(false);
  await friends.getByRole('button', { name: /friend streak options/ }).click();
  await page.getByRole('button', { name: 'End this friend streak' }).click();
  await expect(friends.getByText('Keep a streak with a friend.')).toBeVisible();
  expect((await (await them.request.get('/api/friends')).json()).friends).toEqual([]);
  await other.close();
});

test('the reminder goes out once, and not on a day that is done', async ({ page }, info) => {
  test.skip(!LOCAL || info.project.name !== 'laptop', 'needs the local server, and one run is enough');
  const got: { path: string; auth: string; text: string }[] = [];
  const me = createECDH('prime256v1');
  me.generateKeys();
  const secret = randomBytes(16);
  const open = (body: Buffer) => {
    const [salt, theirs, sealed] = [body.subarray(0, 16), body.subarray(21, 21 + body[20]), body.subarray(21 + body[20])];
    const ikm = hkdfSync('sha256', me.computeSecret(theirs), secret, Buffer.concat([Buffer.from('WebPush: info\0'), me.getPublicKey(), theirs]), 32);
    const key = Buffer.from(hkdfSync('sha256', Buffer.from(ikm), salt, 'Content-Encoding: aes128gcm\0', 16));
    const iv = Buffer.from(hkdfSync('sha256', Buffer.from(ikm), salt, 'Content-Encoding: nonce\0', 12));
    const d = createDecipheriv('aes-128-gcm', key, iv);
    d.setAuthTag(sealed.subarray(-16));
    return Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]).toString().replace(/\x02\0*$/, '');
  };
  const run = Date.now().toString(36);
  const server = createServer((req, res) => {
    // someone left in the local database by an earlier run, with keys this run doesn't have: gone, so they're dropped
    if (!req.url!.startsWith(`/${run}`)) {
      req.resume();
      return void res.writeHead(410).end();
    }
    const parts: Buffer[] = [];
    req.on('data', (b) => parts.push(b));
    req.on('end', () => {
      got.push({ path: req.url!, auth: String(req.headers.authorization), text: open(Buffer.concat(parts)) });
      res.writeHead(201).end();
    });
  });
  await new Promise<void>((ok) => server.listen(8799, ok));
  try {
    // somewhere on Earth it is between 6 and 22 right now, so use that clock
    const tz = ['America/New_York', 'Asia/Tokyo', 'Europe/London'].find((z) => {
      const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: z, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
      return h >= 6 && h <= 22;
    })!;
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
    const sub = (id: string) => ({ endpoint: `http://localhost:8799/${id}`, keys: { p256dh: me.getPublicKey('base64url'), auth: secret.toString('base64url') } });
    const hourly = async () => expect((await page.request.get('/cdn-cgi/handler/scheduled')).ok()).toBe(true);
    const mine = (id: string) => got.filter((g) => g.path === `/${id}`);

    await signInApi(page, `e2e-r-${run}`);
    expect((await page.request.post('/api/reminders', { data: { sub: sub(run), hour, tz } })).ok()).toBe(true);
    // an address that isn't a push service is refused
    expect((await page.request.post('/api/reminders', { data: { sub: { ...sub(run), endpoint: 'https://example.com/x' }, hour, tz } })).status()).toBe(400);
    await hourly();
    await expect.poll(() => mine(run).length).toBe(1);
    expect(mine(run)[0].auth).toMatch(/^vapid t=.+, k=.+/);
    expect(JSON.parse(mine(run)[0].text).title).toBeTruthy();
    await hourly(); // the same day again: nothing
    await page.waitForTimeout(1500);
    expect(mine(run)).toHaveLength(1);

    // someone who already did a part today hears nothing
    await page.context().clearCookies();
    await signInApi(page, `e2e-d-${run}`);
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
    expect((await page.request.put('/api/progress', { data: { concepts: {}, days: { [day]: true }, updatedAt: Date.now() } })).ok()).toBe(true);
    expect((await page.request.post('/api/reminders', { data: { sub: sub(`${run}-done`), hour, tz } })).ok()).toBe(true);
    await hourly();
    await page.waitForTimeout(1500);
    expect(mine(`${run}-done`)).toHaveLength(0);
    // leave nothing behind for the next hourly run
    await page.request.post('/api/reminders/off', { data: {} });
  } finally {
    server.close();
  }
});

test('someone brand new sees the friend who invited them, before their first part', async ({ page, browser }, info) => {
  test.skip(!LOCAL, 'makes two accounts');
  test.skip(info.project.name !== 'laptop', 'one size is enough');
  const make = async (r: import('@playwright/test').APIRequestContext, name: string) => {
    const made = await r.post('/api/auth/signup', { data: { name, username: `e2e-f${name.toLowerCase()}-${Date.now().toString(36)}`, password: 'friends-local-pass' } });
    expect(made.ok()).toBe(true);
  };
  const other = await browser.newContext({ baseURL: info.project.use.baseURL });
  await make(other.request, 'Lena');
  const { token } = await (await other.request.post('/api/friends/invite', { data: {} })).json();
  await make(page.request, 'Priya');
  const day = new Intl.DateTimeFormat('en-CA').format(new Date());
  expect((await page.request.post('/api/friends/accept', { data: { token, day } })).ok()).toBe(true);
  await skipTour(page);
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Friends' }).getByText('Lena')).toBeVisible();
  await other.close();
});
