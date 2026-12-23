// "Take a screenshot to send": the button must come back whatever happens in the browser's sharing window.
import { expect, test } from '@playwright/test';
import { concepts } from '../../src/curriculum';
import { openLesson, signInApi, skipTour } from './account';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'laptop', 'phones can’t share a screen'));

for (const how of ['closed', 'no picture', 'works'] as const) {
  test(`sharing window: ${how}`, async ({ page }) => {
    await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
    await page.addInitScript((how) => {
      navigator.mediaDevices.getDisplayMedia = async () => {
        if (how === 'closed') throw new DOMException('Permission denied', 'NotAllowedError');
        const canvas = document.createElement('canvas');
        const pen = canvas.getContext('2d')!;
        const stream = canvas.captureStream(30);
        (window as unknown as { shared: MediaStream }).shared = stream;
        if (how === 'works') setInterval(() => pen.fillRect(0, 0, 50 + Math.random() * 50, 50), 30);
        return stream;
      };
    }, how);
    await skipTour(page);
    await signInApi(page);
    await page.goto('/');
    await openLesson(page, concepts.basics!.lessons[0]!.title);
    await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
    const button = page.getByRole('button', { name: 'Take a screenshot to send' });
    await button.click();
    if (how === 'no picture') await expect(page.getByText('The screenshot didn’t work.', { exact: false })).toBeVisible({ timeout: 9000 });
    if (how === 'works') await expect(page.getByRole('button', { name: /remove.*(picture|screenshot)/i })).toBeVisible({ timeout: 9000 });
    await expect(button).toBeEnabled();
    // nothing is left being shared
    if (how !== 'closed') expect(await page.evaluate(() => (window as unknown as { shared: MediaStream }).shared.getTracks().every((t) => t.readyState === 'ended'))).toBe(true);
  });
}
