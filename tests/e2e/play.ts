// Plays a part of a lesson the way a student would: guesses, reads, puts lines in order and answers.
import { expect, type Page } from '@playwright/test';
import { basics } from '../../src/curriculum/basics';
import { orderFor, tilesFor, type BiteItem } from '../../src/loop/bites';
import type { DrillQuestion, Lesson } from '../../src/types';

export const sheet = (page: Page, right: boolean) => page.locator(`[role="status"][data-correct="${right}"]`);

/** Answer the question on screen, right or wrong. */
export async function answer(page: Page, q: DrillQuestion, right: boolean) {
  if (q.kind !== 'predict') {
    const k = right ? Number(q.answer) : (Number(q.answer) + 1) % q.choices!.length;
    await page.getByRole('radio').nth(k).click();
  } else {
    const tiles = tilesFor(q);
    if (tiles && right) {
      const useTiles = page.getByRole('button', { name: 'Use the tiles' });
      if (await useTiles.isVisible()) await useTiles.click();
      // tap the output together, a printed line at a time
      const lines = String(q.answer).split('\n');
      for (const [i, line] of lines.entries()) {
        if (lines.length > 1) await page.getByRole('button', { name: new RegExp(`^Printed line ${i + 1}`) }).click();
        for (const word of line.trim().split(/\s+/)) await page.locator('[aria-label="Tiles"] button:not([disabled])').getByText(word, { exact: true }).first().click();
      }
    } else {
      // the choice is remembered, so it may be typing already
      const typeIt = page.getByRole('button', { name: 'Type it instead' });
      await expect(typeIt.or(page.getByLabel('Type exactly what it prints')).first()).toBeVisible();
      if (await typeIt.isVisible()) await typeIt.click();
      await page.getByLabel('Type exactly what it prints').fill(right ? String(q.answer) : 'not this');
    }
  }
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(sheet(page, right)).toBeVisible();
}

/** Go through one part's screens. `miss`: the id of a question to get wrong the first time. */
export async function doPart(page: Page, items: BiteItem[], shot: (name: string) => Promise<unknown>, miss?: string, lesson: Lesson = basics.lessons[0]!) {
  const seen = new Set<string>();
  for (const item of items) {
    if (item.kind === 'guess') {
      await page.locator('[aria-label="Answers"] button').nth(item.choices.indexOf(item.g.right)).click();
      await expect(page.getByText('Good guess!')).toBeVisible();
      await shot('guess');
      await page.getByRole('button', { name: 'Show me how it works' }).click();
    } else if (item.kind === 'learn' || item.kind === 'read') {
      const name = item.kind === 'learn' ? item.about : 'read';
      if (name === 'syntax') {
        await page.getByRole('button', { name: 'Run it', exact: true }).click(); // the example runs, right there
        await expect(page.getByLabel('What it printed')).toBeVisible({ timeout: 90_000 });
      }
      if (!seen.has(name)) await shot(name);
      seen.add(name);
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
    } else if (item.kind === 'order') {
      const order = orderFor(lesson)!;
      await expect(page.getByText('It should print:')).toBeVisible({ timeout: 90_000 }); // Python starts up
      const left = order.pieces.map((_, i) => i);
      for (const piece of order.answer) {
        const i = order.pieces.indexOf(piece);
        await page.locator('[aria-label="Lines to place"] button').nth(left.indexOf(i)).click();
        left.splice(left.indexOf(i), 1);
      }
      await shot('order');
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(sheet(page, true)).toBeVisible({ timeout: 30_000 });
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
    } else {
      const wrong = item.q.id === miss;
      if (!seen.has(item.q.kind)) await shot(`q-${item.q.kind}`);
      seen.add(item.q.kind);
      await answer(page, item.q, !wrong);
      if (wrong) {
        await expect(page.getByText('It comes back once more at the end.')).toBeVisible();
        await shot('miss');
        await page.getByRole('button', { name: 'Got it', exact: true }).click();
      } else {
        if (!seen.has('right')) await shot('right');
        seen.add('right');
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
      }
    }
    await page.waitForTimeout(350); // the slide between screens
  }
}
