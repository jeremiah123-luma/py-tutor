// Takes the pictures for "What's new" (public/whats-new/*.jpg) from the real app. Only runs when asked:
//   E2E_SHOTS=1 npx playwright test tests/e2e/whats-new-shots.spec.ts --project=laptop
import { expect, test, type Locator, type Page } from '@playwright/test';
import { signInApi, skipTour } from './account';

test.skip(!process.env.E2E_SHOTS, 'set E2E_SHOTS=1 to retake the What’s new pictures');
test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

const SEP = '␞';
const reply = 'That line looks up the key "France" in capitals and prints the value it finds. What do you think happens if the key is not there?';

/** A picture of one part of the screen, always 8:5. `w` is how wide a piece; x and y place it from the anchor's top left. */
async function snap(page: Page, name: string, around: Locator | null, at: { w: number; x?: number; y?: number; bottom?: number; right?: boolean }) {
  // wait for the screen to settle: while a page transition runs, the new screen sits in a big round window
  await page.waitForFunction(() => {
    const s = document.querySelectorAll('[data-screen]');
    return s.length === 1 && !s[0].getAttribute('style')?.includes('border-radius');
  });
  await page.waitForTimeout(700);
  const b = around ? (await around.boundingBox())! : { x: 0, y: 0, height: 0, width: 0 };
  const vp = page.viewportSize()!;
  const h = (at.w * 5) / 8;
  // `right`: line the picture's right edge up with the anchor's right edge
  const x = Math.max(0, Math.min(vp.width - at.w, at.right ? b.x + b.width - at.w : b.x + (at.x ?? 0)));
  // `bottom`: line the picture's bottom edge up with the anchor's bottom edge, plus that much room under it
  const top = at.bottom !== undefined ? b.y + b.height + at.bottom - h : b.y + (at.y ?? 0);
  const y = Math.max(0, Math.min(vp.height - h, top));
  await page.screenshot({ path: `public/whats-new/${name}.jpg`, type: 'jpeg', quality: 84, clip: { x, y, width: at.w, height: h } });
}

async function home(page: Page) {
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: `${reply}\n${SEP}${JSON.stringify({ verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' })}` }));
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  const hide = page.getByRole('button', { name: 'Hide what’s new' });
  if (await hide.count()) await hide.click();
}
async function tryIt(page: Page) {
  await home(page);
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
}
const setCode = async (page: Page, code: string) => {
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
};
const CODE = 'capitals = {"France": "Paris", "Japan": "Tokyo"}\n\ncountry = input()\nprint(capitals[country])';

test('run asks for input', async ({ page }) => {
  await tryIt(page);
  await setCode(page, CODE);
  await page.getByLabel('Program input').fill('');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  const ask = page.getByLabel('Type what the program should read');
  await expect(ask).toBeVisible({ timeout: 30_000 });
  await ask.fill('Japan');
  await snap(page, 'run-input', ask, { w: 640, x: -30, bottom: 70 });
});

test('ask about a line, send a screenshot, and it is all still there', async ({ page }) => {
  await page.setViewportSize({ width: 1090, height: 1000 });
  await tryIt(page);
  await setCode(page, CODE);
  // point at line 4: the Ask tab sits on that line, at the right edge
  await page.locator('.cm-line').nth(3).hover({ position: { x: 60, y: 8 } });
  const tip = page.getByRole('button', { name: 'Ask the tutor about line 4' });
  await expect(tip).toBeVisible();
  await page.waitForTimeout(300);
  await snap(page, 'ask', page.locator('.cm-editor'), { w: 640, right: true, y: -60 });
  await tip.click();
  const composer = page.locator('#composer');
  await composer.fill('what does this line do?');
  await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 900; c.height = 520;
    const x = c.getContext('2d')!;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 900, 520);
    x.fillStyle = '#1f2937'; x.font = 'bold 34px sans-serif'; x.fillText('LAB 11.4: Country capitals', 40, 70);
    x.font = '24px sans-serif'; x.fillStyle = '#374151';
    ['Write a program that reads a country', 'name and prints its capital.', '', 'Ex: If the input is:'].forEach((t, i) => x.fillText(t, 40, 130 + i * 38));
    x.fillStyle = '#f3f4f6'; x.fillRect(40, 290, 820, 60); x.fillStyle = '#111827'; x.font = '24px monospace'; x.fillText('Japan', 60, 328);
    x.font = '24px sans-serif'; x.fillStyle = '#374151'; x.fillText('the output is:', 40, 400);
    x.fillStyle = '#f3f4f6'; x.fillRect(40, 420, 820, 60); x.fillStyle = '#111827'; x.font = '24px monospace'; x.fillText('Tokyo', 60, 458);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'lab.png', { type: 'image/png' }));
    document.querySelector('#composer')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.getByAltText('Screenshot to send')).toBeVisible();
  await snap(page, 'shots', page.locator('#composer').locator('xpath=ancestor::form'), { w: 640, x: -20, bottom: 20 });
  await composer.press('ControlOrMeta+Enter');
  await expect(page.getByText(reply)).toBeVisible();
  await composer.fill('so if I type Canada it');
  await page.reload();
  await expect(page.getByText(reply)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#composer')).toHaveValue('so if I type Canada it');
  await snap(page, 'saved', page.locator('#composer').locator('xpath=ancestor::form'), { w: 640, x: -20, bottom: 20 });
});

test.skip('practice exam (item retired Dec 3)', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 500 });
  await home(page);
  await page.getByRole('button', { name: 'Practice exam', exact: true }).click();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  for (let i = 0; i < 16; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.goto('about:blank');
  await page.goto('/');
  await expect(page.getByText('17 of 18')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1200);
  await snap(page, 'exam', null, { w: 800, x: 0, y: 0 });
});

test('learn slide and AI help', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.waitForTimeout(900);
  await snap(page, 'learn', null, { w: 1100, x: 90, y: 60 });
  await page.getByRole('button', { name: 'Home' }).first().click();
  await page.locator('[data-tour="profile"] button').last().click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await page.waitForTimeout(500);
  await snap(page, 'budget', menu, { w: 640, x: -330, y: -70 });
});

test('quick check and feedback', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.unroute('**/api/tutor').catch(() => {});
  await home(page);
  await page.route('**/api/tutor', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: `You read 3 as a position. In a dictionary the number in the brackets is a key, so grades[3] is the value stored under 3.\n${SEP}${JSON.stringify({ verdict: 'none', next: 'stay' })}` }));
  await page.getByRole('button', { name: /^(Start|Continue):/ }).click();
  await page.getByRole('tab', { name: /Quick check/ }).or(page.getByRole('button', { name: /Quick check/ })).first().click();
  await page.getByRole('button', { name: 'Show me the answer' }).click();
  const box = page.getByLabel('Exact output, one printed line per line');
  await box.fill('B');
  await box.press('ControlOrMeta+Enter');
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await page.getByRole('button', { name: 'What did I do wrong?' }).click();
  await expect(page.getByText('You read 3 as a position.')).toBeVisible();
  await page.mouse.move(5, 5);
  await snap(page, 'quiz', page.getByText('Question 2 of 5'), { w: 800, x: -400, y: -20 });

  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Send feedback' }).click();
  await page.getByLabel('What happened, and what did you expect to happen?').fill('I pressed Check my code and the last test says failed, but my output matches the expected output exactly.');
  await page.setViewportSize({ width: 800, height: 500 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'public/whats-new/feedback.jpg', type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: 800, height: 500 } });
});

test('exam levels, cheat sheet, exceptions', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Practice exam', exact: true }).click();
  const head = page.getByRole('heading', { name: '18 questions. 90 minutes.' });
  await expect(head).toBeVisible();
  await page.waitForTimeout(1200);
  await snap(page, 'exam-levels', head, { w: 760, x: -60, y: -60 });
  await page.getByRole('button', { name: 'Home' }).first().click();
  await page.getByRole('button', { name: 'Cheat sheet', exact: true }).click();
  await page.waitForTimeout(900);
  await snap(page, 'cheat', page.getByRole('heading', { name: 'Cheat sheet', level: 1 }), { w: 900, x: -120, y: -150 });
  await page.getByRole('button', { name: 'Home' }).first().click();
  const card = page.getByRole('button', { name: /^Exceptions/ }).first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await snap(page, 'exceptions', card, { w: 640, x: -40, y: -60 });
});
