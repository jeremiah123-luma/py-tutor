// Feedback end to end: the page in the profile menu, the card the tutor opens when a student reports a glitch, the
// card under a reply that failed, and the admin's inbox. Also: a stumble on the server is retried quietly.
import { expect, test, type Page } from '@playwright/test';
import { signInApi, skipTour } from './account';

const SEP = '␞';
const meta = (extra = {}) => JSON.stringify({ verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay', ...extra });
const sent: any[] = [];

async function start(page: Page, tutor: (n: number) => { status: number; body: string }) {
  let n = 0;
  await page.route('**/api/tutor', (r) => {
    const t = tutor(++n);
    return r.fulfill({ status: t.status, contentType: t.status === 200 ? 'text/plain' : 'application/json', body: t.body });
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  page.on('request', (r) => {
    if (r.url().endsWith('/api/feedback') && r.method() === 'POST') sent.push(r.postDataJSON());
  });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.locator('#splash').waitFor({ state: 'detached' }).catch(() => {}); // the start-up animation is over
}
const tryIt = async (page: Page) => {
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
};

test('send feedback from the profile menu, and see it listed', async ({ page }, info) => {
  await start(page, () => ({ status: 200, body: `ok\n${SEP}${meta()}` }));
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Send feedback' }).click();
  await expect(page.getByRole('heading', { name: 'Tell us' })).toBeVisible();
  // nothing typed yet: it says so instead of sending
  await page.getByRole('button', { name: 'Send to us' }).click();
  await expect(page.getByRole('alert')).toHaveText('Write a few words about it first.');
  await page.getByText('An idea 💡', { exact: true }).click();
  const note = `Let me pick my own practice topics (${Date.now()})`;
  await page.getByLabel('What would make py-tutor better for you?').fill(note);
  await page.screenshot({ path: `test-results/feedback-page-${info.project.name}.png` });
  await page.getByRole('button', { name: 'Send to us' }).click();
  await expect(page.getByText('Sent. Thank you.')).toBeVisible();
  await expect(page.getByRole('list').getByText(note)).toBeVisible(); // under "What you've sent"
  const body = sent.at(-1);
  expect(body).toMatchObject({ kind: 'idea', source: 'page', text: note });
  expect(body.where.screen).toBe('home');
  expect(body.device.ua).toBeTruthy();
  await page.screenshot({ path: `test-results/feedback-sent-${info.project.name}.png` });
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
  // only an admin can read the inbox
  expect((await page.request.get('/api/admin/feedback')).status()).toBe(403);
});

test('telling the tutor about a glitch opens a card that sends it, and it stays sent after a reload', async ({ page }, info) => {
  await start(page, () => ({ status: 200, body: `That sounds like a glitch on our side. A card just opened below so you can send it straight to us.\n${SEP}${meta({ feedback: true })}` }));
  await tryIt(page);
  const composer = page.locator('#composer');
  await composer.fill('the run button is glitching, it does nothing when I press it');
  await composer.press('ControlOrMeta+Enter');
  const card = page.getByRole('region', { name: 'Send feedback' });
  await expect(card).toBeVisible();
  // what he told the tutor is already written in the card
  await expect(card.getByRole('textbox')).toHaveValue('the run button is glitching, it does nothing when I press it');
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/feedback-card-${info.project.name}.png` });
  await card.getByRole('button', { name: 'Send to us' }).click();
  await expect(card.getByText('Sent. Thank you.')).toBeVisible();
  const body = sent.at(-1);
  expect(body).toMatchObject({ kind: 'bug', source: 'tutor' });
  expect(body.where).toMatchObject({ screen: 'lesson', concept: 'dictionaries', step: 'doit' });
  expect(body.details.code).toBeTruthy();
  expect(body.details.turns.at(-1).role).toBe('tutor');
  await page.reload();
  const again = page.getByRole('region', { name: 'Send feedback' });
  await expect(again.getByText('Sent. Thank you.')).toBeVisible({ timeout: 30_000 });
  await expect(again.getByRole('textbox')).toHaveCount(0);
});

test('a reply that fails twice says it is on our side and offers to report it; one stumble is retried quietly', async ({ page }) => {
  // 1st question: the server fails, then answers on the quiet second try
  // 2nd question: it fails both times
  await start(page, (n) => (n === 2 ? { status: 200, body: `Here I am.\n${SEP}${meta()}` } : { status: 500, body: '{"error":"boom"}' }));
  await tryIt(page);
  const composer = page.locator('#composer');
  await composer.fill('first question');
  await composer.press('ControlOrMeta+Enter');
  await expect(page.getByText('Here I am.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('region', { name: 'Send feedback' })).toHaveCount(0);
  await composer.fill('second question');
  await composer.press('ControlOrMeta+Enter');
  await expect(page.getByText('The tutor hit a problem on our side, not yours. Try again in a moment.')).toBeVisible({ timeout: 15_000 });
  const card = page.getByRole('region', { name: 'Send feedback' });
  await expect(card.getByText('Report this to us')).toBeVisible();
  await card.getByRole('textbox').fill('the tutor would not answer');
  await card.getByRole('button', { name: 'Send to us' }).click();
  await expect(card.getByText('Sent. Thank you.')).toBeVisible();
  const body = sent.at(-1);
  expect(body.source).toBe('error');
  expect(body.device.lastError).toContain('tutor 500'); // he doesn't have to describe the error: it is attached
});

test('the admin sees feedback in the inbox, with a count on the profile picture', async ({ page }, info) => {
  const items = [
    { id: 'f1', at: Date.now() - 60_000, userId: 'u1', name: 'Maya Patel', username: 'maya', kind: 'bug', text: 'Check my code says a test failed but my output matches exactly.', source: 'tutor', status: 'new', where: { screen: 'lesson', concept: 'files', subskill: 'read-lines', step: 'doit' }, device: { ua: 'Mozilla/5.0 (iPhone)', screen: '393x852', lastError: '2026-12-01T20:10:00Z tutor: tutor 500' }, details: { code: 'f = open("a.txt")\nprint(f.read())', turns: [{ role: 'learner', text: 'the test is wrong' }, { role: 'tutor', text: 'That sounds like a glitch on our side.' }] }, hasShot: false },
    { id: 'f2', at: Date.now() - 3_600_000, userId: 'u2', name: 'Chris Lee', username: 'chris', kind: 'idea', text: 'Could the practice exam show which topics I missed most?', source: 'page', status: 'seen', where: { screen: 'home' }, device: {} },
  ];
  await page.route('**/api/me', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    await r.fulfill({ json: { ...j, user: { ...j.user, admin: true }, feedbackNew: items.filter((f) => f.status === 'new').length } });
  });
  await page.route('**/api/admin/overview', (r) => r.fulfill({ json: { date: '2026-12-01', budget: 40, monthSpent: 3.2, allowance: { perPerson: 1.29, active: 4 }, users: [], requests: [] } }));
  await page.route('**/api/admin/feedback', (r) => r.fulfill({ json: { items } }));
  await page.route('**/api/admin/feedback/*', async (r) => {
    const id = r.request().url().split('/').pop()!;
    const hit = items.find((f) => f.id === id);
    if (hit) hit.status = r.request().postDataJSON().status;
    await r.fulfill({ json: { ok: true } });
  });
  await start(page, () => ({ status: 200, body: `ok\n${SEP}${meta()}` }));
  await expect(page.getByLabel('1 new feedback')).toBeVisible();
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: /Admin: how it’s going/ }).click();
  await expect(page.getByRole('heading', { name: /Feedback \(1 new\)/ })).toBeVisible();
  await expect(page.getByText('Check my code says a test failed but my output matches exactly.')).toBeVisible();
  await page.getByText('What they were doing').first().click();
  await expect(page.getByText('lesson › files › read-lines › doit')).toBeVisible();
  await page.screenshot({ path: `test-results/feedback-inbox-${info.project.name}.png`, fullPage: true });
  await page.getByRole('button', { name: 'Taken care of' }).first().click();
  await expect(page.getByRole('button', { name: 'Show 1 taken care of' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Feedback$/ })).toBeVisible(); // nothing new left
});
