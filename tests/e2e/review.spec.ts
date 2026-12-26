// Miss a question, star one, then find both under Review on Home; retry only what was missed.
import { expect, test } from '@playwright/test';
import { extraSets } from '../../src/curriculum/extra-practice';
import { signInApi, skipTour } from './account';

test('missed and starred questions come back in Review', async ({ page }, info) => {
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Extra practice', exact: true }).first().click();
  await page.getByRole('button', { name: /Multiple-choice review/ }).click();

  // one topic only
  const set = extraSets.find((s) => s.id === 'review')!;
  const inTopic = set.short.filter((q) => q.concept === 'dictionaries');
  await page.getByRole('group', { name: 'One topic only' }).getByRole('button', { name: /^Dictionaries/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText(`1 of ${inTopic.length}`)).toBeVisible();

  // the first one wrong and starred, the rest skipped past
  const first = inTopic[0];
  const wrong = (Number(first.answer) + 1) % first.choices!.length;
  await page.getByRole('listitem').getByRole('button').nth(wrong).click();
  await page.getByRole('button', { name: 'Star this question to review later' }).click();
  await expect(page.getByRole('button', { name: 'Take the star off this question' })).toBeVisible();
  for (let i = 1; i < inTopic.length; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: /^Finish/ }).click();
  await page.getByRole('button', { name: `Retry the ${inTopic.length} you missed` }).first().click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText(`1 of ${inTopic.length}`)).toBeVisible();

  await page.getByRole('button', { name: 'py-tutor home' }).click(); // back to the set
  await page.getByRole('button', { name: 'All sets' }).click();
  await page.getByRole('button', { name: 'Back to home' }).click();
  const review = page.getByRole('button', { name: /^Review 1 question you missed or starred/ });
  if (info.project.name !== 'laptop') await page.getByRole('button', { name: /^Today: streak/ }).click();
  await review.click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('1 of 1', { exact: true })).toBeVisible();
  await page.getByRole('listitem').getByRole('button').nth(Number(first.answer)).click();
  await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible();
  await page.screenshot({ path: 'test-results/review.png' });
  await page.getByRole('button', { name: 'py-tutor home' }).click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/review-home.png' });
});
