// A panel size dragged on a tall window must not push the code pane off the bottom of a shorter one: on a laptop
// the lesson page does not scroll, so anything past the window's edge could not be reached.
import { expect, test } from '@playwright/test';
import { signInApi, skipTour } from './account';

test('saved panel sizes are held to the window', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'the panels are only resizable on a laptop');
  await page.setViewportSize({ width: 1288, height: 709 });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await page.addInitScript(() => localStorage.setItem('py-tutor.layout', JSON.stringify({ sh: 1400, lw: 3000, ch: 1400 })));
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('button', { name: /Line by line/ }).first().click(); // a step that shows the code pane
  await page.locator('[data-tour="lesson-editor"]').waitFor();
  await page.waitForTimeout(800);
  const m = await page.evaluate(() => {
    const ed = document.querySelector('[data-tour="lesson-editor"]')!.getBoundingClientRect();
    // the tutor chat box sits under the lesson panel: a tall saved lesson panel once pushed it off the window (Dec 15)
    const chat = document.querySelector('[data-tour="lesson-convo"] textarea')!.getBoundingClientRect();
    return { top: ed.top, bottom: ed.bottom, left: ed.left, right: ed.right, w: innerWidth, h: innerHeight, chatTop: chat.top, chatBottom: chat.bottom };
  });
  expect(m.chatTop).toBeGreaterThanOrEqual(0);
  expect(m.chatBottom).toBeLessThanOrEqual(m.h);
  expect(m.bottom).toBeLessThanOrEqual(m.h);
  expect(m.right).toBeLessThanOrEqual(m.w);
  expect(m.right - m.left).toBeGreaterThan(200);
  expect(m.bottom - m.top).toBeGreaterThan(100);
});
