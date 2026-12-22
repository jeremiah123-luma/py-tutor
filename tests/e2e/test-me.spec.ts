// "Test me on ___" end to end with the model's reply stubbed, and the list of repeated mistakes.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

const MADE = {
  title: 'Double the number',
  prompt: 'Read a whole number with input() and print it doubled. For 4 it prints 8.',
  starter: '',
  reference: 'n = int(input())\nprint(n * 2)',
  hints: ['Use int(input()).', 'Multiply by 2.', 'print(n * 2)'],
  tests: [
    { name: 'four', stdin: ['4'], expectStdout: '8', why: '' },
    { name: 'ten', stdin: ['10'], expectStdout: '20', why: '' },
    { name: 'zero', stdin: ['0'], expectStdout: '0', why: '' },
  ],
};

test('Test me makes a problem that runs and grades', async ({ page }) => {
  const at = Date.now();
  const slips = { 'missing-self': { concept: 'classes', note: 'Left out self', tip: 'Every method starts with self.', n: 3, off: false, at } };
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { concepts: {}, slips, updatedAt: at } }) : r.fulfill({ json: { ok: true } })));
  await page.route('**/api/make-problem', (r) => r.fulfill({ json: MADE }));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await expect(page.getByRole('list', { name: 'Things you keep mixing up' })).toContainText('Left out self');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/testme-home.png', fullPage: true });
  await page.getByLabel('Test me on…').fill('doubling a number');
  await page.getByRole('button', { name: 'Test me', exact: true }).click();
  await expect(page.getByText('Double the number').first()).toBeVisible({ timeout: 60_000 });
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(MADE.reference);
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText('All tests pass.')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Back to the set' })).toHaveCount(0);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/testme-pass.png' });
  // the voice switch stays in the menu and remembers
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Tutor voice: plain' }).click();
  await expect(page.getByRole('menuitem', { name: 'Tutor voice: playful' })).toBeVisible();
});
