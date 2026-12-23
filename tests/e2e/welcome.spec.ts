// First visit: Pip asks a name, they do a short part with no account, then sign up, and the part and streak are there.
import { expect, test } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { orderFor, planPart } from '../../src/loop/bites';
import { sceneFor } from '../../src/curriculum/scenes';
import { guessFor } from '../../src/curriculum/guesses';
import { E2E, fingers } from './account';

const lesson = basics.lessons[0];

test('try a lesson with no account, then sign up and keep it', async ({ page }, info) => {
  test.skip(!!process.env.E2E_URL && !process.env.E2E_URL.startsWith('http://localhost'), 'makes an account');
  test.setTimeout(240_000);
  const shot = async (name: string) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `test-results/welcome-${info.project.name}-${name}.png` });
  };
  fingers(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.getByRole('dialog', { name: 'What py-tutor is' })).toHaveCount(0, { timeout: 8000 });
  await shot('0-front');
  await page.getByRole('button', { name: 'Try a lesson, no account' }).click();
  await shot('1-name');
  await expect(page.getByRole('button', { name: 'That’s me' })).toBeDisabled();
  await page.getByLabel('Your name or nickname').fill('Jojo');
  await page.getByRole('button', { name: 'That’s me' }).click();
  await expect(page.getByRole('heading', { name: /^Nice to meet you, Jojo!/ })).toBeVisible();
  await shot('2-level');
  await page.getByRole('button', { name: /A bit, or a lot/ }).click();
  await expect(page.getByRole('heading', { name: 'Where should we start?' })).toBeVisible();
  await shot('3-unit');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: /Never, I’m new/ }).click();
  // three taps in, the first question is up
  await expect(page.locator('[aria-label="Answers"] button').first()).toBeVisible();
  await shot('4-guess');
  for (const item of planPart(lesson, basicsQuiz[lesson.subskill], 1, undefined, sceneFor('basics', lesson.subskill), guessFor('basics', lesson.subskill))) {
    if (item.kind === 'guess') {
      await page.locator('[aria-label="Answers"] button').first().click();
      await page.getByRole('button', { name: 'Show me how it works' }).click();
      await page.waitForTimeout(350);
      continue;
    }
    if (item.kind === 'question') {
      if (item.q.kind === 'predict') {
        const typeIt = page.getByRole('button', { name: 'Type it instead' });
        if (await typeIt.isVisible()) await typeIt.click();
        await page.getByLabel('Exact output, one printed line per line').fill(String(item.q.answer));
      } else await page.getByRole('radio').nth(Number(item.q.answer)).click();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
    }
    if (item.kind === 'order') {
      const order = orderFor(lesson)!;
      await expect(page.getByText('It should print:')).toBeVisible({ timeout: 90_000 });
      const left = order.pieces.map((_, i) => i);
      for (const piece of order.answer) {
        const i = order.pieces.indexOf(piece);
        await page.locator('[aria-label="Lines to place"] button').nth(left.indexOf(i)).click();
        left.splice(left.indexOf(i), 1);
      }
      await shot('5-order');
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(page.locator('[role="status"][data-correct="true"]')).toBeVisible({ timeout: 30_000 });
      await shot('6-right');
    }
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(350);
  }
  await expect(page.getByRole('button', { name: 'Save my streak' })).toBeVisible();
  await expect(page.locator('[data-pip="bulb"]')).toBeVisible();
  await page.waitForTimeout(1500);
  await shot('7-done');
  await page.getByRole('button', { name: 'Save my streak' }).click();
  await expect(page.getByRole('heading', { name: 'Keep it going, Jojo!' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Create account' })).toHaveAttribute('aria-selected', 'true');
  await shot('8-signup');
  // closing the tab here loses nothing
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Keep it going, Jojo!' })).toBeVisible();
  const username = `e2e-w${info.project.name.slice(0, 2)}${Date.now().toString(36)}`;
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(E2E.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  // the one time the recovery code is on screen
  const code = (await page.getByText(/^[2-9A-Z]{4}(-[2-9A-Z]{4}){3}$/).textContent({ timeout: 15_000 }))!.trim();
  await expect(page.locator('[data-pip="keep"]')).toBeAttached();
  await expect(page.getByText('Make an account and it’s saved')).toHaveCount(0);
  await shot('8-recovery');
  await page.getByRole('button', { name: 'I saved it, let’s go' }).click();
  await expect(page.getByText('Part 2 of 3:')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0); // Pip has already said hello
  await page.waitForTimeout(2500);
  await shot('9-path');
  // it's on the account, not only on this device
  await expect(async () => {
    const p = await (await page.request.get('/api/progress')).json();
    expect(JSON.stringify(p)).toContain('"parts"');
  }).toPass({ timeout: 15_000 });

  // forgot the password: the code sets a new one, signs them in with everything still there, and hands over a new code
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.getByRole('button', { name: 'Forgot your password?' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Recovery code').fill('2222-2222-2222-2222');
  await page.getByLabel('New password').fill(`${E2E.password}-new`);
  await page.getByRole('button', { name: 'Save and sign in' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible(); // a wrong code is refused
  await page.getByLabel('Recovery code').fill(code.toLowerCase().replace(/-/g, ' ')); // typed loosely still works
  await page.getByRole('button', { name: 'Save and sign in' }).click();
  await expect(page.getByText(/^[2-9A-Z]{4}(-[2-9A-Z]{4}){3}$/)).not.toHaveText(code);
  await page.getByRole('button', { name: 'I saved it, let’s go' }).click();
  await expect(page.getByText('Part 2 of 3:')).toBeVisible({ timeout: 15_000 });
});

test('every question before the account can be skipped', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.getByRole('button', { name: 'Try a lesson, no account' }).click();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Have you written Python before?' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip, start at the beginning' }).click();
  const skip = page.getByRole('button', { name: 'Skip this question' });
  const on = page.getByRole('button', { name: 'Continue', exact: true });
  const end = page.getByRole('button', { name: 'Save my streak' });
  await expect(skip).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await expect(skip.or(on).or(end).first()).toBeVisible();
    if (await end.isVisible()) break;
    await ((await skip.isVisible()) ? skip : on).click();
    await page.waitForTimeout(250);
  }
  // nothing was answered, so nothing is claimed
  await expect(page.getByRole('heading', { name: 'That’s part one!' })).toBeVisible();
  await page.screenshot({ path: `test-results/welcome-${info.project.name}-skipped.png` });
});
