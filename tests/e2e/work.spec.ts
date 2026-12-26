// Run asks for input instead of crashing; ask about selected code; send a screenshot; everything comes back after a reload.
import { expect, test, type Page } from '@playwright/test';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { signInApi, skipTour, typeCode, openLesson } from './account';

const SEP = '␞';
const lesson = dictionaries.lessons[0];
const asks: any[] = [];

async function open(page: Page) {
  await page.route('**/api/tutor', async (route) => {
    asks.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: 'text/plain', body: `That part looks a key up.\n${SEP}${JSON.stringify({ verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' })}` });
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openLesson(page, lesson.title);
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
}
const setCode = async (page: Page, code: string) => {
  await typeCode(page, code);
};

test('Run works on the first press, and an empty input box asks instead of crashing', async ({ page }) => {
  await open(page);
  // the box starts with the first test's input
  const sample = (lesson.doit.tests.find((t) => t.stdin?.length && !t.hidden) ?? lesson.doit.tests[0]).stdin!.join('\n');
  await expect(page.getByLabel('Program input')).toHaveValue(sample);
  await setCode(page, 'a = input("First: ")\nb = input("Second: ")\nprint("got", a, b)');
  await page.getByLabel('Program input').fill('');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  const ask = page.getByLabel('Type what the program should read');
  await expect(ask).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('EOFError')).toHaveCount(0);
  await ask.fill('one');
  await ask.press('Enter');
  await expect(page.getByRole('tabpanel')).toContainText('First: Second:');
  await page.getByLabel('Type what the program should read').fill('two');
  await page.getByLabel('Type what the program should read').press('Enter');
  await expect(page.locator('.console-line', { hasText: 'got one two' })).toBeVisible();
  await expect(page.getByLabel('Program input')).toHaveValue('one\ntwo');
  await page.screenshot({ path: 'test-results/new-run-input.png' });
});

test('ask about selected code, send a screenshot, and it all comes back after a reload', async ({ page }, info) => {
  await open(page);
  await setCode(page, 'capitals = {"France": "Paris"}\nprint(capitals["France"])');
  // select line 2
  await page.locator('.cm-line').nth(1).click({ clickCount: 3 });
  if (info.project.name === 'iphone') {
    // a finger's tap has no triple click: put the cursor on the line, then stretch the selection over it
    await page.keyboard.press('Meta+ArrowLeft');
    await page.keyboard.press('Shift+Meta+ArrowRight');
  } else if (await page.evaluate(() => getSelection()!.isCollapsed)) {
    await page.keyboard.press('Home'); // a real Android phone: the same
    await page.keyboard.press('Shift+End');
  }
  await page.screenshot({ path: `test-results/new-ask-tip-${info.project.name}.png` });
  const tab = page.getByRole('button', { name: 'Ask Pip about the selected code' });
  await expect(tab).toHaveText('Ask about this');
  await tab.click();
  await expect(page.getByText('Line 2', { exact: true })).toBeVisible();
  const composer = page.locator('#composer');
  await composer.fill('what does this line do?');
  // paste a picture into the message box
  await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 400; c.height = 200;
    const x = c.getContext('2d')!; x.fillStyle = '#246'; x.fillRect(0, 0, 400, 200); x.fillStyle = '#fff'; x.font = '30px sans-serif'; x.fillText('Lab 10.4', 40, 100);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
    document.querySelector('#composer')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.getByAltText('Screenshot to send')).toBeVisible();
  await page.screenshot({ path: `test-results/new-ask-compose-${info.project.name}.png` });
  await composer.press('ControlOrMeta+Enter');
  await expect(page.getByText('That part looks a key up.')).toBeVisible();
  const req = asks.at(-1);
  expect(req.selection.fromLine).toBe(2);
  expect(req.selection.text).toContain('print(capitals["France"])');
  expect(req.image.mediaType).toBe('image/jpeg');
  expect(req.image.data.length).toBeGreaterThan(500);
  expect(req.code).toContain('capitals = {"France": "Paris"}');
  await expect(page.getByAltText('Screenshot you sent')).toBeVisible();

  // half-typed message, changed input: close the page and open the site again
  await composer.fill('half a thought');
  await page.getByLabel('Program input').fill('Japan');
  await page.reload();
  await expect(page.locator('.cm-content')).toContainText('print(capitals["France"])', { timeout: 30_000 }); // straight back in the lesson
  await expect(page.getByText('what does this line do?')).toBeVisible();
  await expect(page.getByText('That part looks a key up.')).toBeVisible();
  await expect(page.getByAltText('Screenshot you sent')).toBeVisible();
  await expect(page.locator('#composer')).toHaveValue('half a thought');
  await expect(page.getByLabel('Program input')).toHaveValue('Japan');
  await page.screenshot({ path: `test-results/new-after-reload-${info.project.name}.png` });
  // going Home on purpose stays Home after a reload
  await page.getByRole('button', { name: 'Home' }).first().click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 20_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible({ timeout: 30_000 });
});

test('the Ask tab sits on the line under the pointer, follows it, and asks about that line', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'needs a pointer that hovers');
  await open(page);
  await setCode(page, 'capitals = {"France": "Paris"}\n\ncountry = input()\nprint(capitals[country])');
  const lines = page.locator('.cm-line');
  const top = async (l: ReturnType<typeof page.locator>) => (await l.boundingBox())!;
  await lines.nth(0).hover({ position: { x: 40, y: 8 } });
  const tab1 = page.getByRole('button', { name: 'Ask Pip about line 1' });
  await expect(tab1).toBeVisible();
  await page.waitForTimeout(250);
  // on the right edge of the editor, level with line 1
  const ed = (await page.locator('.cm-editor').boundingBox())!;
  let t = await top(tab1), l = await top(lines.nth(0));
  expect(Math.abs(t.x + t.width - (ed.x + ed.width))).toBeLessThan(2);
  expect(Math.abs(t.y + t.height / 2 - (l.y + l.height / 2))).toBeLessThan(4);
  // a blank line has nothing to ask about
  await lines.nth(1).hover({ position: { x: 40, y: 8 } });
  await expect(page.locator('.cm-ask-tab')).toHaveAttribute('data-on', '0');
  // it follows to line 4
  await lines.nth(3).hover({ position: { x: 40, y: 8 } });
  const tab4 = page.getByRole('button', { name: 'Ask Pip about line 4' });
  await expect(tab4).toBeVisible();
  await page.waitForTimeout(250);
  t = await top(tab4); l = await top(lines.nth(3));
  expect(Math.abs(t.y + t.height / 2 - (l.y + l.height / 2))).toBeLessThan(4);
  await page.screenshot({ path: 'test-results/ask-tab.png' });
  // moving across the line onto the tab keeps it there, and a press quotes that line
  await tab4.hover();
  await expect(tab4).toBeVisible();
  await tab4.click();
  await expect(page.getByText('Line 4', { exact: true })).toBeVisible();
  await page.locator('#composer').fill('why the square brackets?');
  await page.locator('#composer').press('ControlOrMeta+Enter');
  await expect(page.getByText('That part looks a key up.')).toBeVisible();
  expect(asks.at(-1).selection).toMatchObject({ fromLine: 4, toLine: 4, text: 'print(capitals[country])' });
  // leaving the editor hides it
  await page.mouse.move(5, 5);
  await expect(page.locator('.cm-ask-tab')).toHaveAttribute('data-on', '0');
});

test('stop an answer, send a message again, edit it, copy it, and paste from anywhere', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  let n = 0;
  await page.route('**/api/tutor', async (route) => {
    n++;
    const body = route.request().postDataJSON();
    asks.push(body);
    if (n === 1) await new Promise((r) => setTimeout(r, 30_000)); // slow enough to press Stop, on a busy machine too
    await route.fulfill({ status: 200, contentType: 'text/plain', body: `Answer ${n} to: ${body.learnerText}. Use \`capitals["France"]\` here.\n${SEP}${JSON.stringify({ verdict: 'partial', nailed: ['Used dict[key] = value shape'], fix: ['Key must match case: "Ana"', 'Read the old value with `scores["Ana"]`'], highlightLines: [], next: 'stay' })}` }).catch(() => {});
  });
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  await skipTour(page);
  await signInApi(page);
  await page.goto('/');
  await openLesson(page, lesson.title);
  await page.getByRole('tab', { name: /Try it/ }).or(page.getByRole('button', { name: /Try it/ })).first().click();
  const composer = page.locator('#composer');
  const talk = page.getByLabel('Your chat with Pip').locator('ol'); // the messages, not the box

  // Stop: the Send button turns into Stop while the answer is on its way
  await composer.fill('frist question');
  await composer.press('ControlOrMeta+Enter');
  await page.getByRole('button', { name: 'Stop the answer' }).click();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();
  await expect(talk.getByText('Thinking')).toHaveCount(0);

  // Edit: the message comes back into the box, and it and its (stopped) answer leave the conversation
  await talk.getByText('frist question').hover();
  await page.getByRole('button', { name: 'Edit your message' }).click();
  await expect(composer).toHaveValue('frist question');
  await expect(talk.getByText('frist question')).toHaveCount(0);
  await composer.fill('first question');
  await composer.press('ControlOrMeta+Enter');
  await expect(talk.getByText(/Answer 2 to: first question/)).toBeVisible();
  // code in backticks is shown as code, without the backticks
  await expect(talk.locator('code', { hasText: 'capitals["France"]' }).first()).toBeVisible();
  await expect(talk.getByText('`')).toHaveCount(0);
  await expect(talk.getByText('What to fix')).toBeVisible();
  await page.screenshot({ path: `test-results/message-actions-${info.project.name}.png` });

  // Send it again: one copy of the message, a fresh answer
  await talk.getByText('first question', { exact: true }).hover();
  await page.getByRole('button', { name: 'Send it again for a new answer' }).click();
  await expect(talk.getByText(/Answer 3 to: first question/)).toBeVisible();
  await expect(talk.getByText(/Answer 2 to/)).toHaveCount(0);
  await expect(talk.getByText('first question', { exact: true })).toHaveCount(1);
  expect(asks.at(-1).learnerText).toBe('first question');

  if (info.project.name === 'laptop') {
    // Copy the tutor's answer
    await talk.getByText(/Answer 3 to/).hover();
    await page.getByRole('button', { name: 'Copy Pip’s answer' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Answer 3 to: first question');
    // the keyboard works in the editor: select all, copy, paste twice
    await page.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText('x = 1');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+c');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ControlOrMeta+v');
    await expect(page.locator('.cm-line')).toHaveText(['x = 1', 'x = 1']);
  }
  // Paste with the cursor nowhere in particular: text lands in the message box, a picture is attached
  await page.evaluate(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    const dt = new DataTransfer();
    dt.setData('text/plain', 'pasted words');
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const c = document.createElement('canvas');
    c.width = 300; c.height = 200;
    c.getContext('2d')!.fillRect(0, 0, 300, 200);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
    const img = new DataTransfer();
    img.items.add(new File([blob], 'p.png', { type: 'image/png' }));
    document.querySelector('.cm-content')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: img, bubbles: true, cancelable: true }));
  });
  await expect(composer).toHaveValue('pasted words');
  await expect(page.getByAltText('Screenshot to send')).toBeVisible();
});
