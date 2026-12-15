// Admin only: the Source button on a question shows where it lives and what it is based on. A student sees no
// button, and the server refuses a student who asks for a source directly. Local only: it needs the dev admin code.
import { expect, test } from '@playwright/test';
import { E2E, signInApi, skipTour } from './account';

const local = !process.env.E2E_URL || process.env.E2E_URL.startsWith('http://localhost');

test('admin sees where a question is from; a student does not', async ({ page, browser }, info) => {
  test.skip(!local, 'needs an admin account, which only a dev machine can make');
  test.setTimeout(120_000);

  // a student: no button, and the API says no
  await signInApi(page);
  await skipTour(page);
  expect((await page.request.get('/api/admin/sources/fp-ex-line-stats')).status()).toBe(403);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await page.getByRole('button', { name: /Like her practice exams/ }).click();
  await page.getByRole('button', { name: /What does this print\?/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('What does this print?').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Source/ })).toHaveCount(0);

  // the admin
  const admin = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: page.viewportSize() ?? undefined });
  const ap = await admin.newPage();
  const login = await ap.request.post('/api/auth/login', { data: { username: 'e2e-admin', password: E2E.password } });
  if (!login.ok()) await ap.request.post('/api/auth/signup', { data: { name: 'Admin', username: 'e2e-admin', password: E2E.password, code: 'dev-admin' } });
  const api = await (await ap.request.get('/api/admin/sources/fp-ex-line-stats')).json();
  expect(api.origins.filter((o: { kind: string }) => o.kind === 'twin').map((o: { text: string }) => o.text).join(' ')).toContain('Practice Exam 1 Q13');
  expect((await ap.request.get('/api/admin/sources/no-such-question')).status()).toBe(404);

  await ap.addInitScript(() => localStorage.setItem('py-tutor.tour.skip-all', '1'));
  await ap.goto('/');
  await ap.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await ap.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await ap.getByRole('button', { name: /Like her practice exams/ }).click();
  await ap.getByRole('button', { name: /What does this print\?/ }).click();
  await ap.getByRole('button', { name: 'Start', exact: true }).click();
  const tag = ap.getByRole('button', { name: /Source/ });
  await expect(tag).toBeVisible();
  await tag.click();
  const panel = ap.getByRole('region', { name: 'Where this question is from' });
  await expect(panel).toContainText('Final practice › Like her practice exams › Question 1 of 11');
  await expect(panel).toContainText('fp-ex-dict-then-string');
  await expect(panel).toContainText('Twin of her question');
  await expect(panel).toContainText('Practice Exam 1 Q5');
  await expect(panel.getByRole('link', { name: /src\/curriculum\/final-practice\.ts:\d+/ })).toHaveAttribute('href', /github\.com\/jeremiah123-luma\/py-tutor\/blob\/[0-9a-z]+\/src\/curriculum\/final-practice\.ts#L\d+$/);
  await ap.locator('#splash').waitFor({ state: 'detached' }).catch(() => {});
  await ap.screenshot({ path: `test-results/source-${info.project.name}.png` });

  // it stays open on the next question, now for that question
  await ap.locator('#a-fp-ex-dict-then-string').fill('x');
  await ap.getByRole('button', { name: 'Lock in answer' }).click();
  await ap.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(panel).toContainText('Question 2 of 11');
  await expect(panel).toContainText('fp-ex-dict-index-error');
  await ap.getByRole('button', { name: 'Hide source' }).click();
  await expect(panel).toHaveCount(0);
  await expect(ap.getByRole('button', { name: /^Source/ })).toBeVisible();

  // her own question, opened as a Try it, says it is hers word for word
  await ap.goto('/');
  await ap.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await ap.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await ap.getByRole('button', { name: /Official practice exam questions/ }).click();
  await ap.getByRole('button', { name: /Question 38: lengthStats\(\)/ }).click();
  await ap.getByRole('button', { name: /^Source/ }).click();
  await expect(panel).toContainText('Final practice › Official practice exam questions › Write it 3 of 7');
  await expect(panel).toContainText('Her question, word for word');
  await expect(panel).toContainText('Practice final Q38');
  await ap.locator('#splash').waitFor({ state: 'detached' }).catch(() => {});
  await ap.screenshot({ path: `test-results/source-official-${info.project.name}.png` });
  await ap.getByRole('button', { name: 'Hide source' }).click();

  // a lesson's Try it has one too
  await ap.goto('/');
  await ap.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await ap.getByRole('tab', { name: /Try it/ }).or(ap.getByRole('button', { name: /Try it/ })).first().click();
  await ap.getByRole('button', { name: /^Source/ }).click();
  await expect(panel).toContainText('Try it problem');
  await expect(panel).toContainText('Written for py-tutor');
  await ap.locator('#splash').waitFor({ state: 'detached' }).catch(() => {});
  await ap.screenshot({ path: `test-results/source-lesson-${info.project.name}.png` });
  await ap.getByRole('button', { name: 'Hide source' }).click();
  await admin.close();
});
