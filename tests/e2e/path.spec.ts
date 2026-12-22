// Home opens on the path: the course as one road in teaching order. Continue is at the top, any stone can be tapped to
// jump to it, each unit ends on a review and a chest, and the Overview is one tap away.
import { expect, test } from '@playwright/test';
import { concepts, conceptOrder } from '../../src/curriculum';
import { signInApi, skipTour } from './account';

test('the path starts at the start of the course, lets you jump, and keeps the Overview', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');

  // teaching order: unit 1 is the basics, and Continue is its first lesson
  expect(conceptOrder[0]).toBe('basics');
  const basics = concepts.basics!;
  await expect(page.locator('[data-tour="home-continue"]')).toHaveAccessibleName(new RegExp(`^Start: ${basics.lessons[0].title}`, 'i'));
  await expect(page.getByRole('heading', { name: basics.title })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Unit review:/ })).toHaveCount(conceptOrder.length);
  // Pip stands in one spot per unit, in grey until they get there, and nowhere else on Home
  await expect(page.locator('.path-pip')).toHaveCount(conceptOrder.length);
  await expect(page.locator('.path-pip-later')).toHaveCount(conceptOrder.length - 1);
  await expect(page.locator('img.pip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tap Pip for a fact' }).click();
  await expect(page.getByText(/named after Monty Python/)).toBeVisible();
  // a chest stays shut until its unit is finished
  await expect(page.getByRole('button', { name: /chest: finish all/ }).first()).toBeDisabled();

  // nothing is locked: a stone further on opens its own card, and that opens the lesson
  const later = basics.lessons[3];
  await page.getByRole('button', { name: new RegExp(`^${later.title}`) }).click();
  await page.getByRole('button', { name: `Jump to this lesson: ${later.title}` }).click();
  await expect(page.getByRole('progressbar', { name: 'Part 1 of 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Leave this part' }).click();

  // the unit's review stone runs every question in the topic
  await page.getByRole('button', { name: new RegExp(`^Unit review: ${basics.title}`) }).click();
  await expect(page.getByRole('heading', { name: `${basics.title} practice` })).toBeVisible();
  await page.getByRole('button', { name: 'Back to home' }).first().click();

  // the Overview is still there, and Home remembers which one they left on
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Path', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Unit review:/ }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('coming back: Continue is the lesson you are at, finished units fold, and their chest opens once', async ({ page }) => {
  const [done, at] = [concepts[conceptOrder[0]]!, concepts[conceptOrder[1]]!];
  const parts = Object.fromEntries(done.lessons.map((l) => [`${done.id}/${l.subskill}`, 3]));
  let saved: { chests?: unknown } = {};
  await page.route('**/api/progress', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { concepts: {}, parts, updatedAt: Date.now() } });
    saved = r.request().postDataJSON();
    return r.fulfill({ json: { ok: true } });
  });
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.locator('[data-tour="home-continue"]')).toHaveAccessibleName(new RegExp(at.lessons[0].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  await page.getByRole('button', { name: `Show unit 1: ${done.title}` }).click();
  await page.getByRole('button', { name: `Open the ${done.title} chest` }).click();
  await page.getByRole('button', { name: 'Run it' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: `Show unit 1: ${done.title}` }).click();
  await expect(page.getByRole('button', { name: `${done.title} chest, opened` })).toBeDisabled();
  await expect.poll(() => JSON.stringify(saved)).toContain('"unit-');
});
