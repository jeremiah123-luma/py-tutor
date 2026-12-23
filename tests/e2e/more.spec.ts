// The screenshot capture button, a picture dragged into the message box, and a practice test picked back up after the page closes.
import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { openWhole, signInApi, skipTour } from './account';

const SEP = '␞';
const asks: any[] = [];

async function home(page: Page) {
  await page.route('**/api/tutor', async (route) => {
    asks.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: 'text/plain', body: `I can see it.\n${SEP}${JSON.stringify({ verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' })}` });
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
}
async function tryIt(page: Page) {
  await home(page);
  await openWhole(page);
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
}
/** How bright and how varied the sent picture is: a blank or black capture has no spread. */
const spread = (page: Page, b64: string) =>
  page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${data}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, c.width, c.height).data;
    let lo = 255, hi = 0;
    for (let i = 0; i < px.length; i += 4 * 97) { lo = Math.min(lo, px[i + 1]); hi = Math.max(hi, px[i + 1]); }
    return { w: c.width, h: c.height, lo, hi };
  }, b64);

// The capture button asks the browser for a window or tab. A headless browser refuses, so this one test opens a real
// window (E2E_CAPTURE=1) and the browser picks that window by its title, with no dialog.
test.use({ headless: !process.env.E2E_CAPTURE, launchOptions: { args: ['--auto-select-desktop-capture-source=py-tutor'] } });
test.describe('capture', () => {
  test('the capture button takes a picture of the tab and sends it', async ({ page }, info) => {
    test.skip(info.project.name !== 'laptop' || !process.env.E2E_CAPTURE, 'needs a visible browser window: run with E2E_CAPTURE=1 on the laptop project');
    await tryIt(page);
    await page.getByRole('button', { name: 'Take a screenshot to send' }).click();
    await expect(page.getByAltText('Screenshot to send')).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: 'test-results/capture-compose.png' });
    await page.locator('#composer').press('ControlOrMeta+Enter'); // a picture alone is enough to send
    await expect(page.getByText('I can see it.')).toBeVisible();
    const req = asks.at(-1);
    expect(req.image.mediaType).toBe('image/jpeg');
    const s = await spread(page, req.image.data);
    console.log('captured picture', s);
    expect(Math.max(s.w, s.h)).toBeGreaterThan(600);
    expect(Math.max(s.w, s.h)).toBeLessThanOrEqual(1568);
    expect(s.hi - s.lo).toBeGreaterThan(60); // a real picture of the page, not a blank frame
    await expect(page.getByAltText('Screenshot you sent')).toBeVisible();
    writeFileSync('test-results/capture-sent.jpg', Buffer.from(req.image.data, 'base64'));
  });
});

test('a picture dragged into the message box is attached and sent', async ({ page }) => {
  await tryIt(page);
  await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 2400; c.height = 1200; // bigger than the limit, so it must be shrunk
    const x = c.getContext('2d')!; x.fillStyle = '#135'; x.fillRect(0, 0, 2400, 1200); x.fillStyle = '#fff'; x.font = '120px sans-serif'; x.fillText('Lab 11.2', 200, 600);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'lab.png', { type: 'image/png' }));
    const form = document.querySelector('#composer')!.closest('form')!;
    form.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
    form.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.getByAltText('Screenshot to send')).toBeVisible();
  await page.locator('#composer').fill('what is this asking?');
  await page.locator('#composer').press('ControlOrMeta+Enter');
  await expect(page.getByText('I can see it.')).toBeVisible();
  const req = asks.at(-1);
  expect(req.learnerText).toContain('what is this asking?');
  const s = await spread(page, req.image.data);
  expect(s.w).toBe(1568);
  expect(s.h).toBe(784);
});

const secs = async (page: Page) => {
  const [m, s] = (await page.getByLabel('time left').innerText()).split(':').map(Number);
  return m * 60 + s;
};

test('a practice test comes back where it was left, with its answers, code and clock', async ({ page }, info) => {
  await home(page);
  await page.getByRole('button', { name: 'Practice test', exact: true }).click();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  await expect(page.getByText('1 of 18')).toBeVisible();
  // answer question 1, whichever kind it is
  const box = page.locator('main textarea, textarea').first();
  if (await box.count()) {
    await box.fill('my answer 123');
    await page.getByRole('button', { name: 'Lock in answer' }).click();
  } else {
    await page.locator('ul[role="list"] button').first().click();
  }
  // the answer's verdict (not the start-up splash, which can still be fading out)
  const status = page.locator('[role="status"][data-correct]');
  await expect(status).toBeVisible();
  const verdict = (await status.textContent())!;
  // on to the first coding problem
  for (let i = 0; i < 16; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('17 of 18')).toBeVisible();
  const prompt = await page.locator('[data-problem]').first().innerText();
  await page.locator('.cm-content').click();
  await page.keyboard.insertText('total = 41 + 1\nprint(total)');
  await page.waitForTimeout(2500);
  const before = await secs(page);
  expect(before).toBeLessThan(90 * 60);

  // close the page and open the site again, 3 seconds later
  await page.goto('about:blank');
  await page.waitForTimeout(3000);
  await page.goto('/');
  await expect(page.getByText('17 of 18')).toBeVisible({ timeout: 30_000 }); // straight back in the exam, same question
  expect(await page.locator('[data-problem]').first().innerText()).toBe(prompt); // the same exam, not a new one
  await expect(page.locator('.cm-content')).toContainText('total = 41 + 1');
  const after = await secs(page);
  console.log('clock before', before, 'after', after);
  expect(after).toBeLessThanOrEqual(before - 3); // the clock kept running while the page was closed
  expect(after).toBeGreaterThan(before - 30);
  await page.screenshot({ path: `test-results/exam-resumed-${info.project.name}.png` });
  for (let i = 16; i > 0; i--) {
    await page.getByRole('button', { name: /Back|Previous/ }).click();
    await expect(page.getByText(`${i} of 18`)).toBeVisible();
  }
  await expect(page.getByText('1 of 18')).toBeVisible();
  await expect(page.locator('[role="status"][data-correct]')).toHaveText(verdict); // question 1 is still answered

  // a reload keeps the results; leaving them is what clears it, and the best score stays on Home
  for (let i = 0; i < 17; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  page.once('dialog', (d) => void d.accept()); // "15 questions have no answer yet. Finish anyway?"
  await page.getByRole('button', { name: /^Finish/ }).click();
  await expect(page.getByRole('heading', { name: /of 18/ })).toBeVisible({ timeout: 45_000 }); // scoring runs the code problems' tests first
  await page.reload();
  await expect(page.getByRole('heading', { name: /of 18/ })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Home', exact: true }).last().click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: /of 18/ })).toHaveCount(0);
});

test('leaving a practice test on purpose does not bring it back', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Practice test', exact: true }).click();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  await expect(page.getByText('1 of 18')).toBeVisible();
  await page.locator('ul[role="list"] button, textarea').first().waitFor();
  page.on('dialog', (d) => void d.accept()); // "Leave the practice test?"
  await page.getByRole('button', { name: 'Leave the practice test' }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 20_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('1 of 18')).toHaveCount(0);
});

test('Cmd or Ctrl + Enter checks the code, in a practice test too', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'a real keyboard');
  await home(page);
  await page.getByRole('button', { name: 'Practice test', exact: true }).click();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  for (let i = 0; i < 16; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  const code = page.getByLabel('Your code');
  await code.click();
  await page.keyboard.type('x = 1');
  const before = await code.innerText();
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(page.getByText(/tests? pass|of \d+ tests/).first()).toBeVisible({ timeout: 45_000 });
  expect(await code.innerText()).toBe(before); // no new line was added
});
