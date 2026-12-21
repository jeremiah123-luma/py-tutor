// The lesson picker in the lesson top bar: open any lesson in the topic, ahead or behind.
import { expect, test, type Page } from '@playwright/test';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { signInApi, skipTour } from './account';

/** Wait for the page transition to finish: while it runs, the old and the new screen are both on the page. */
const settled = (page: Page) =>
  page.waitForFunction(() => {
    const s = document.querySelectorAll('[data-screen]');
    return s.length === 1 && !s[0].getAttribute('style')?.includes('border-radius');
  });

test('any lesson in a topic can be opened from the top bar', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).first().click();
  await settled(page);
  const pick = page.getByLabel('Go to a lesson in this topic');
  await expect(pick).toBeVisible();
  await expect(pick).toContainText('1. ');
  const choose = async (i: number) => {
    await page.getByLabel('Go to a lesson in this topic').click();
    await page.getByRole('menuitem').nth(i).click();
  };

  // ahead: a lesson not reached yet
  const far = dictionaries.lessons.length - 1;
  await choose(far);
  await expect(page.getByRole('heading', { name: dictionaries.lessons[far].title }).first()).toBeVisible();
  await settled(page);
  await expect(page.getByLabel('Go to a lesson in this topic')).toContainText(`${far + 1}. `);
  await page.screenshot({ path: info.outputPath('picked.png') });

  // and back
  await choose(1);
  await settled(page);
  await expect(page.getByRole('heading', { name: dictionaries.lessons[1].title })).toBeVisible();
  await expect(page.getByLabel('Go to a lesson in this topic')).toContainText('2. ');

  // nothing sticks out past the right edge
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide).toBeLessThanOrEqual(1);
});
