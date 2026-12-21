// Part A and Part B of a two-part question open each other from the switch next to "Back to the set".
import { expect, test } from '@playwright/test';
import { extraSets, OFFICIAL_SET } from '../../src/curriculum/extra-practice';
import { signInApi, skipTour } from './account';

test('Part A and Part B switch back and forth', async ({ page }) => {
  const set = extraSets.find((s) => s.id === OFFICIAL_SET)!;
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.getByRole('button', { name: 'Final practice', exact: true }).first().click();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: new RegExp(set.title) }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Question 37, Part A/ }).click();
  await expect(page.getByText('Official practice test · 1 of 7')).toBeVisible();
  const parts = page.getByRole('group', { name: 'Parts of this question' });
  await expect(parts.getByRole('button', { name: 'Part A' })).toHaveAttribute('aria-current', 'page');
  await parts.getByRole('button', { name: 'Part B' }).click();
  await expect(page.getByText('Official practice test · 2 of 7')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: test.info().outputPath('part-b.png') });
  await parts.getByRole('button', { name: 'Part A' }).click();
  await expect(page.getByText('Official practice test · 1 of 7')).toBeVisible();
  // a one-part question has no switch
  await page.getByRole('button', { name: /Back to/ }).first().click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Question 38/ }).click();
  await expect(page.getByText('Official practice test · 3 of 7')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Parts of this question' })).toHaveCount(0);
});
