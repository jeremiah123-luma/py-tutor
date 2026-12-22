// Home opens on the path: the course as one road in teaching order. The next stone has its Start button open, any
// other stone can be tapped to jump to it, each unit ends on a review, and the Overview is one tap away.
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

  // teaching order: unit 1 is the basics, and the glowing stone is its first lesson
  expect(conceptOrder[0]).toBe('basics');
  const basics = concepts.basics!;
  const units = page.getByRole('heading', { level: 2 });
  await expect(units.first()).toHaveText(basics.title);
  await expect(units).toHaveCount(conceptOrder.length);
  const start = page.getByRole('button', { name: /^Start:/ });
  await expect(start).toHaveAccessibleName(new RegExp(basics.lessons[0].title, 'i'));

  // nothing is locked: a stone further on opens its own card, and that opens the lesson
  const later = basics.lessons[3];
  await page.getByRole('button', { name: new RegExp(`^${later.title}`) }).click();
  await expect(start).toHaveCount(0); // one card at a time
  await page.getByRole('button', { name: `Jump to this lesson: ${later.title}` }).click();
  await expect(page.getByRole('progressbar', { name: 'Part 1 of 4' })).toBeVisible();
  await expect(page.getByText(later.title).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Leave this part' }).click();

  // the unit's review stone runs every question in the topic
  await page.getByRole('button', { name: new RegExp(`^Unit review: ${basics.title}`) }).click();
  await expect(page.getByRole('heading', { name: `${basics.title} practice` })).toBeVisible();
  await page.getByRole('button', { name: 'Back to home' }).first().click();

  // the Overview is still there, and Home remembers which one they left on
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('textbox', { name: /tutor/i }).or(page.getByPlaceholder('Ask Pip anything…'))).toBeVisible();
  await page.reload();
  await expect(page.getByPlaceholder('Ask Pip anything…')).toBeVisible();
  await page.getByRole('button', { name: 'Path', exact: true }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('coming back lands on the stone you are at, not the top of the course', async ({ page }) => {
  const id = conceptOrder[4];
  const c = concepts[id]!;
  const lesson = c.lessons[2];
  const progress = { concepts: { [id]: { [lesson.subskill]: { streak: 0, typedPass: false, attempts: 1, mastered: false } } }, updatedAt: Date.now(), last: { concept: id, subskill: lesson.subskill, step: 'doit' } };
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: progress }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  const go = page.getByRole('button', { name: /^Continue:/ });
  await expect(go).toHaveAccessibleName(new RegExp(lesson.title, 'i'));
  await expect(go).toBeInViewport({ timeout: 15_000 });
  // scrolled away, one button brings it back
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Back to your next lesson' }).click();
  await expect(go).toBeInViewport();
});
