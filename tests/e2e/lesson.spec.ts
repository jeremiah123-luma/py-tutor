// End-to-end in a real browser against the local Worker. Python runs for real (Pyodide);
// Claude is mocked here for determinism (live Claude is covered by tests/live).
import { expect, test, type Page } from '@playwright/test';
import { dictionaries } from '../../src/curriculum/dictionaries';
import { toSlides } from '../../src/ui/SlideDeck';
import { E2E, signInApi, skipTour, typeCode, openLesson } from './account';

const SEP = '␞';
const lesson = dictionaries.lessons[0];
let gradeCalls = 0; // AI explain-grade calls seen by the mock

async function mockTutor(page: Page) {
  await page.route('**/api/tutor', async (route) => {
    const req = route.request().postDataJSON();
    let text = 'Good question. Keys are labels.';
    let meta: any = { verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' };
    if (req.kind === 'assess-talk') {
      const ok = /bread/.test(req.learnerText);
      text = ok ? 'Yes, square brackets with the key. You nailed it.' : 'Good start, but how would you read the price back out?';
      meta = { verdict: ok ? 'pass' : 'fail', nailed: ['curly braces with pairs'], fix: ok ? [] : ['read with prices["bread"]'], highlightLines: [], next: ok ? 'advance' : 'retry' };
    }
    if (req.kind === 'explain-grade') {
      gradeCalls++;
      text = req.grade.passed ? 'Every test passes. Nice.' : 'You made the dictionary right. Line 3 prints the wrong thing.';
      meta = { verdict: req.grade.passed ? 'pass' : 'fail', nailed: ['made capitals correctly'], fix: req.grade.passed ? [] : ['use capitals[country]'], highlightLines: [3], next: 'stay' };
    }
    await route.fulfill({ status: 200, contentType: 'text/plain', body: `${text}\n${SEP}${JSON.stringify(meta)}` });
  });
}

async function unlock(page: Page) {
  // Each test starts from empty progress (no server state carried between runs).
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.split('\n').slice(0,4).join(' | ')));
  page.on('console', (m) => m.type() === 'error' && !/401|402/.test(m.text()) && console.log('CONSOLE', m.text()));
  await skipTour(page);
  await signInApi(page); // make sure the test account exists
  await page.request.post('/api/auth/logout');
  await page.goto('/');
  // Sign in through the real form: a wrong password is refused, the right one gets in.
  await page.getByLabel('Username').fill(E2E.username);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('That username and password don’t match.')).toBeVisible();
  await page.getByLabel('Password').fill(E2E.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}


/** Nothing on screen may stick out past the right edge (ignores things inside horizontal scrollers and decorative layers). */
async function expectFitsScreen(page: Page, where: string) {
  // measure the settled screen: while a page transition runs, the new screen sits in a big round window on purpose
  await page.waitForFunction(() => {
    const s = document.querySelectorAll('[data-screen]');
    return s.length === 1 && !s[0].getAttribute('style')?.includes('border-radius');
  });
  const offenders = await page.evaluate(() => {
    // A phone browser zooms out to fit a too-wide page, which would hide the problem; measure against the real screen.
    const W = Math.min(document.documentElement.clientWidth, window.screen.width);
    const bad: string[] = [];
    if (document.documentElement.scrollWidth > W + 1) bad.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${W}`);
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      if (el.closest('[aria-hidden="true"]')) continue;
      let scroller = false;
      for (let a = el.parentElement; a; a = a.parentElement) {
        const ox = getComputedStyle(a).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') { scroller = true; break; }
      }
      if (scroller) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > W + 1) bad.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 40)}" right=${Math.round(r.right)} > ${W}`);
    }
    return bad.slice(0, 5);
  });
  expect(offenders, `${where}: elements wider than the screen`).toEqual([]);
}

/** Click through the Learn slides to the example. */
async function throughSlides(page: Page) {
  const done = page.getByRole('button', { name: 'Show me an example' });
  for (let k = 0; k < 10 && !(await done.isVisible()); k++) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForTimeout(150);
  }
  await done.click();
}

async function setCode(page: Page, code: string) {
  await typeCode(page, code);
}

test('full loop for one dictionaries lesson, type mode', async ({ page }) => {
  await mockTutor(page);
  await unlock(page);
  await page.getByRole('button', { name: /^(Start|Continue):/ }).waitFor();
  await page.waitForTimeout(1200); // let the entrance animations settle
  await expectFitsScreen(page, 'home');
  await openLesson(page, lesson.title);

  // Learn is slides only: big words, no editor or terminal yet.
  await expect(page.getByText(toSlides(lesson.define)[0])).toBeVisible();
  await expect(page.getByLabel('Example code')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Console' })).toHaveCount(0);
  await expectFitsScreen(page, 'lesson');
  await throughSlides(page);
  // Run on the example runs the example itself, with nothing in the input box (regression: it once ran the hidden starter).
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('tabpanel').getByText('1.99')).toBeVisible({ timeout: 30_000 }); // first run downloads Python
  await expect(page.getByRole('tabpanel').getByText(/Error/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Go line by line' }).click();
  for (let i = 1; i < lesson.walkthrough.length; i++) {
    await expect(page.getByText(lesson.walkthrough[i - 1].text).first()).toBeVisible();
    await page.getByRole('button', { name: 'Next line' }).click();
  }
  await page.getByRole('button', { name: 'I’ve got it' }).click();

  const composer = page.locator('#composer');
  await composer.fill('I would use curly braces');
  await composer.press('ControlOrMeta+Enter');
  await expect(page.getByText('how would you read the price back out?')).toBeVisible();
  await composer.fill('prices = {"apple": 0.5, "bread": 3} then print prices["bread"]');
  await composer.press('ControlOrMeta+Enter');
  await page.getByRole('button', { name: 'Write the code' }).click();

  // Wrong first: loops back with nailed/fix feedback.
  await setCode(page, lesson.doit.wrong[0]);
  await page.getByRole('button', { name: 'Check my code' }).click();
  // The first failed check is explained for free from the test results (no AI call).
  await expect(page.getByText(/expected .* but your code printed|stopped with an error|hidden test/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check my code' })).toBeVisible();
  // Checking again is still free; the tutor only explains when asked.
  await page.getByRole('button', { name: 'Check my code' }).click();
  await page.waitForTimeout(500);
  expect(gradeCalls).toBe(0);
  await page.getByRole('button', { name: 'Ask Pip about this' }).click();
  await expect(page.getByText('Line 3 prints the wrong thing.')).toBeVisible();
  expect(gradeCalls).toBe(1);
  await expect(page.getByRole('button', { name: 'Ask Pip about this' })).toHaveCount(0);
  gradeCalls = 0;

  // Fix it: real Pyodide grading passes. Editing first marks the old results as out of date.
  await setCode(page, lesson.doit.reference);
  await expect(page.getByText('You changed your code since this check')).toBeVisible();
  // The pass sends the green distortion wave through the code panel. It only lasts a moment, so note when it
  // appears rather than hoping to catch it on screen.
  await page.evaluate(() => {
    const w = window as unknown as { __wave?: boolean };
    new MutationObserver(() => {
      if (document.querySelector('canvas[data-wave="success"]')) w.__wave = true;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Check my code' }).click();
  await expect(page.getByText(/(All \d+|Both) tests pass\. Nice work\./).first()).toBeVisible();
  // (a phone with no graphics chip skips the wave)
  if (await page.evaluate(() => !!document.createElement('canvas').getContext('webgl')))
    await expect.poll(() => page.evaluate(() => !!(window as unknown as { __wave?: boolean }).__wave)).toBe(true);
  await page.screenshot({ path: `test-results/wave-pass-${test.info().project.name}.png` });
  await expect(page.locator('canvas[data-wave]')).toHaveCount(0, { timeout: 10_000 }); // the wave clears itself (slower on a busy machine)
  expect(gradeCalls).toBe(0);
  await expect(page.getByRole('button', { name: 'Next skill' })).toBeVisible();
  await page.screenshot({ path: `test-results/loop-done-${test.info().project.name}.png`, fullPage: false });
});

test('Run uses program input, and a runaway loop is stopped', async ({ page }) => {
  await mockTutor(page);
  await unlock(page);
  await openLesson(page, lesson.title);
  await throughSlides(page);
  await page.getByRole('button', { name: 'Go line by line' }).click();
  for (let i = 1; i < lesson.walkthrough.length; i++) await page.getByRole('button', { name: 'Next line' }).click();
  await page.getByRole('button', { name: 'I’ve got it' }).click();
  const composer = page.locator('#composer');
  await composer.fill('bread with square brackets');
  await composer.press('ControlOrMeta+Enter');
  await page.getByRole('button', { name: 'Write the code' }).click();

  await setCode(page, 'x = input()\nprint("hi", x)');
  await page.getByLabel('Program input').fill('Jeremy');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText('hi Jeremy', { exact: true })).toBeVisible({ timeout: 30_000 });

  await setCode(page, 'while True:\n    pass');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText(/kept running for over 3 seconds/)).toBeVisible({ timeout: 10_000 });

  await setCode(page, 'print(2 + 2)');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText('4', { exact: true })).toBeVisible({ timeout: 10_000 });
});

test('exam drill: answer, finish, score', async ({ page }) => {
  await unlock(page);
  await page.getByRole('button', { name: 'Practice test', exact: true }).click();
  // the start screen first: the clock doesn't run until they press Start
  await expect(page.getByRole('heading', { name: 'Practice test', exact: true })).toBeVisible();
  await expectFitsScreen(page, 'exam start');
  await expect(page.getByLabel('time left')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start the clock' }).click();
  await expect(page.getByLabel(/^Level 1 of 3/)).toBeVisible(); // it starts with a warm-up
  await expect(page.getByText('1 of 18')).toBeVisible();
  await expectFitsScreen(page, 'drill');
  // it starts at 90:00 and ticks (on a slow connection the first second can already be gone)
  const first = await page.getByLabel('time left').innerText();
  expect(first).toMatch(/^(90:00|89:5\d)$/);
  await expect(page.getByLabel('time left')).not.toHaveText(first, { timeout: 10_000 }); // a busy machine can hold a tick back
  for (let i = 0; i < 17; i++) await page.getByRole('button', { name: 'Next', exact: true }).click();
  // nothing answered: it warns before scoring
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Finish (16 unanswered)' }).click();
  // finishing grades the written problems in Python first, which is slow when the whole suite is running
  await expect(page.getByRole('heading', { name: /of 18/ })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-pip="again"]')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/spot-${test.info().project.name}-exam-again.png` });
  await expect(page.getByLabel('Score by level')).toBeVisible();
  await expectFitsScreen(page, 'exam results');
  // the way out is under the score: practise the weakest topic
  await page.getByRole('button', { name: /^Practice / }).first().click();
  await expect(page.getByText(/questions from this unit, mixed up/)).toBeVisible();
});

test('cheat sheet: every topic, chips jump to a section', async ({ page }) => {
  await unlock(page);
  await page.getByRole('button', { name: 'Cheat sheet', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cheat sheet', level: 1 })).toBeVisible();
  await expectFitsScreen(page, 'cheat sheet');
  await page.getByRole('navigation', { name: 'Topics on this page' }).getByRole('button', { name: 'Exceptions' }).click();
  await expect(page.getByRole('heading', { name: 'Exceptions', level: 2 })).toBeInViewport({ timeout: 5000 });
  // a topic's practice, then Back: the same section of the cheat sheet, not Home
  await page.getByRole('button', { name: 'Practice exceptions' }).click();
  await expect(page.getByText(/questions from this unit, mixed up/)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Exceptions', level: 2 })).toBeInViewport({ timeout: 5000 });
  await page.getByRole('button', { name: 'Back to home' }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
});

test('Back from the Feedback page stays in the app', async ({ page }) => {
  await unlock(page);
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: /feedback/i }).click();
  await expect(page.getByRole('dialog', { name: 'Feedback' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog', { name: 'Feedback' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible(); // Home, not a blank page
  // and Back again from Home still works the way a browser does (leaves the page), not stuck on a blank screen
  await page.getByRole('button', { name: 'Cheat sheet', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Cheat sheet', exact: true })).toBeVisible(); // back on Home
});

test('visualize: step through code with frames, objects, and arrows', async ({ page }) => {
  await unlock(page);
  await page.getByRole('button', { name: 'Visualize' }).first().click();
  await page.getByLabel('Load an example').selectOption('dictionaries-0'); // one with objects to point at
  await page.getByRole('button', { name: 'Visualize', exact: true }).click();
  await expect(page.getByText('Ready to run line 1.')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Forward one step' }).click();
  await expect(page.getByText('Line 1 just ran.')).toBeVisible();
  await expect(page.getByText('Global frame')).toBeVisible();
  await page.getByRole('button', { name: 'Last step' }).click();
  await expect(page.getByText('The program finished.')).toBeVisible();
  await expect(page.locator('svg path[marker-end]').first()).toBeAttached(); // at least one arrow drawn
  await expectFitsScreen(page, 'visualize');
  await page.getByRole('button', { name: /Back to home/ }).click();
  await expect(page.getByRole('button', { name: /^(Start|Continue):/ })).toBeVisible();
});

test('the tutor chat can be cleared, and Undo brings it back', async ({ page }) => {
  await mockTutor(page);
  await unlock(page);
  await openLesson(page, lesson.title);
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  await page.locator('#composer').fill('what is a key?');
  await page.locator('#composer').press('ControlOrMeta+Enter');
  await expect(page.getByText('Good question. Keys are labels.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear chat' }).click();
  await expect(page.getByText('Good question. Keys are labels.')).toHaveCount(0);
  await expect(page.getByText('Stuck, or just curious? Ask me anything about this lesson.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Good question. Keys are labels.')).toBeVisible();
  // cleared stays cleared after a reload
  await page.getByRole('button', { name: 'Clear chat' }).click();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator('#composer')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Good question. Keys are labels.')).toHaveCount(0);
});

test('on a laptop the lesson page never scrolls past the window, however long the tests or chat get', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'a phone page scrolls on purpose');
  await mockTutor(page);
  await unlock(page);
  await openLesson(page, lesson.title);
  await page.locator('nav[aria-label="Lesson progress"]').getByRole('button', { name: /Try it$/ }).click();
  await page.getByRole('button', { name: 'Check my code' }).click(); // the starter fails every test: a long list
  await expect(page.getByText(/tests pass/).first()).toBeVisible({ timeout: 30_000 });
  for (const m of ['why', 'what is a key?', 'and a value?']) {
    await page.locator('#composer').fill(m);
    await page.locator('#composer').press('ControlOrMeta+Enter');
    await expect(page.getByText('Good question. Keys are labels.').last()).toBeVisible();
  }
  await page.mouse.move(200, 800);
  for (let k = 0; k < 10; k++) await page.mouse.wheel(0, 500);
  const { docH, vh, y } = await page.evaluate(() => ({ docH: document.documentElement.scrollHeight, vh: innerHeight, y: scrollY }));
  expect(docH).toBeLessThanOrEqual(vh + 1);
  expect(y).toBe(0);
});
