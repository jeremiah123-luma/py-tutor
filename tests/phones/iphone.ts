// A student's first day in real Safari on an iPhone (Apple's simulator), with real finger taps and the real on-screen
// keyboard. Playwright can't drive Safari on iOS, so this uses Appium. Run by .github/workflows/phones.yml.
import { mkdirSync, writeFileSync } from 'node:fs';
import { remote, type Browser } from 'webdriverio';
import { basics } from '../../src/curriculum/basics';
import { basicsQuiz } from '../../src/curriculum/quiz/basics';
import { guessFor } from '../../src/curriculum/guesses';
import { sceneFor } from '../../src/curriculum/scenes';
import { orderFor, planPart, type BiteItem } from '../../src/loop/bites';

const LOCAL = 'http://localhost:8787', LIVE = 'https://pytutor.jeremiahsleman.com', OUT = 'phone-results';
mkdirSync(OUT, { recursive: true });
const lesson = basics.lessons[0]!, questions = basicsQuiz[lesson.subskill]!;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const results: { step: string; ok: boolean; note: string }[] = [];
let d: Browser, web = '', n = 0;

async function shot(name: string) {
  await d.saveScreenshot(`${OUT}/${String(++n).padStart(2, '0')}-${name}.png`).catch(() => {});
}
/** The day is split over phones that run at the same time: WALK=lesson, tabs or live (none: all of it). */
const WALK = process.env.WALK ?? '';
let part = 'lesson';
async function step(name: string, f: () => Promise<string | void>) {
  if (WALK && WALK !== part) return;
  const t = Date.now();
  let ok = true, note = '';
  try {
    note = (await f()) ?? '';
  } catch (e) {
    ok = false;
    note = (e as Error).message.split('\n')[0]!.slice(0, 300);
    await shot(`FAIL-${name.replace(/\W+/g, '-')}`);
    await native(async () => writeFileSync(`${OUT}/${n}-source.xml`, await d.getPageSource())).catch(() => {});
  }
  results.push({ step: name, ok, note });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} (${Math.round((Date.now() - t) / 1000)}s) ${note}`);
}
async function native<T>(f: () => Promise<T>): Promise<T> {
  await d.switchContext('NATIVE_APP');
  try {
    return await f();
  } finally {
    if (web) await d.switchContext(web);
  }
}
/** The first native thing that matches, or nothing. */
async function one(q: string) {
  const all = await d.$$(`-ios predicate string:${q}`).getElements();
  return all.length ? all[0] : undefined;
}
/** Safari's own tips cover the whole page until they are closed. */
const closeTips = () =>
  native(async () => {
    for (let i = 0; i < 4; i++) {
      const tip = await one('name == "PopoverDismissRegion"');
      if (!tip) return;
      await ((await one('name == "xmark.circle.fill" AND visible == 1')) ?? tip).click();
      await wait(1000);
    }
  });
async function findWeb() {
  for (let i = 0; i < 30; i++) {
    const c = ((await d.getContexts()) as string[]).filter((x) => String(x).startsWith('WEBVIEW'));
    if (c.length) {
      web = String(c[c.length - 1]);
      await d.switchContext(web);
      return;
    }
    await wait(1000);
  }
  throw new Error('Safari’s page never showed up');
}

/** Open a page. Safari can put a tip over it, and the page answers nothing until that is closed. */
async function open(url: string) {
  await d.url(url);
  await wait(5000);
  await closeTips();
  // a busy test Mac can take longer than the app waits for the server: do what it says
  if (await box(B('Try again'))) {
    console.log('  the app said it can’t connect; tapping Try again');
    await tap(B('Try again'));
    await wait(5000);
  }
}

/** Something to find: a CSS selector and, if given, its name (aria-label, else its words). */
type Spot = { css: string; name?: string | RegExp; nth?: number };
const B = (name: string | RegExp, nth = 0): Spot => ({ css: 'button,[role=button],[role=menuitem],[role=radio],[role=tab],a', name, nth });
const args = (s: Spot) => [s.css, s.name == null ? null : typeof s.name === 'string' ? s.name : s.name.source, s.name instanceof RegExp, s.nth ?? 0] as const;
type Box = { x: number; y: number; w: number; h: number; top: number; bottom: number; hidden: boolean; vw: number; vh: number };
/** Where it is: null if it isn't there, or can't be pressed. `hidden`: off the screen, or behind a bar. */
const box = (s: Spot) =>
  (d.execute(
    (css, name, re, nth) => {
      const named = (e: Element) => (e.getAttribute('aria-label') ?? (e as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim();
      const all = [...document.querySelectorAll<HTMLElement>(css as string)].filter((e) => {
        const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        if (!r.width || !r.height || c.visibility === 'hidden' || (e as HTMLButtonElement).disabled) return false;
        return name == null || (re ? new RegExp(name as string).test(named(e)) : named(e) === name);
      });
      const e = all[nth as number];
      if (!e) return null;
      const r = e.getBoundingClientRect(), v = window.visualViewport!, x = r.x + r.width / 2, y = r.y + Math.min(r.height / 2, 200);
      const on = document.elementFromPoint(x, y);
      return { x, y, w: r.width, h: r.height, top: r.top, bottom: r.bottom, vw: innerWidth, vh: v.height, hidden: !on || !e.contains(on) || x < 8 || x > innerWidth - 8 };
    },
    ...args(s),
  ) as Promise<null | Box>).catch(async (e: Error) => {
    if (!/did not respond/.test(e.message)) throw e;
    await closeTips(); // one came up late
    return null;
  });
/** Where the page starts on the glass, under the clock (an iPhone 17 held upright). */
const TOP = 62;
/** Swipe with a finger until it can be tapped, as a person would (Safari loses track of its place when a script scrolls). */
async function bring(s: Spot) {
  // judged on the glass: with the keyboard up, Safari's own numbers for what is showing don't match what is showing
  const look = async () => {
    await measure();
    const b = await see(s), y = b.y + off.y;
    return { ...b, glass: y, hidden: b.hidden || y < TOP + 10 || y > TOP + b.vh - 20 };
  };
  let b = await look();
  for (let i = 0; i < 8 && b.hidden; i++) {
    const mid = TOP + b.vh / 2, clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));
    const sideways = b.x < 8 || b.x > b.vw - 8;
    const dx = sideways ? clamp(b.x - b.vw / 2, 150) : 0, dy = sideways ? 0 : clamp(b.glass - mid, b.vh * 0.3) || 60;
    const from = { x: b.vw / 2 + dx / 2, y: sideways ? b.glass : mid + dy / 2 };
    await d.execute('mobile: dragFromToForDuration', { duration: 0.1, fromX: Math.round(from.x), fromY: Math.round(from.y), toX: Math.round(from.x - dx), toY: Math.round(from.y - dy) });
    await wait(1500);
    b = await look();
  }
  if (b.hidden) throw new Error(`a finger can’t scroll to it: ${s.name ?? s.css} ${JSON.stringify(b)}`);
  return b;
}
async function see(s: Spot, ms = 20_000) {
  for (const end = Date.now() + ms; ; ) {
    const b = await box(s);
    if (b) return b;
    if (Date.now() > end) throw new Error(`not on screen: ${s.name ?? s.css}`);
    await wait(250);
  }
}
const text = () => d.execute(() => document.body.innerText) as Promise<string>;
async function read(want: string | RegExp, ms = 20_000) {
  for (const end = Date.now() + ms; ; ) {
    const t = (await text()).replace(/\s+/g, ' ');
    if (typeof want === 'string' ? t.includes(want) : want.test(t)) return t;
    if (Date.now() > end) throw new Error(`never said: ${want}`);
    await wait(300);
  }
}

// ---- fingers. Where the page starts on the glass moves with Safari's bars, so a first tap the page never sees measures it.
let off = { key: '', x: 0, y: 0 };
async function measure() {
  const key = (await d.execute(() => [innerWidth, innerHeight, visualViewport!.height, Math.round(visualViewport!.offsetTop)].join())) as string;
  if (off.key === key) return;
  await closeTips();
  await d.execute(() => {
    const w = window as unknown as { __hit?: number[] | null };
    w.__hit = null;
    const names = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];
    const eat = (e: Event) => {
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
      if (e.type === 'pointerdown') w.__hit = [(e as PointerEvent).clientX, (e as PointerEvent).clientY];
    };
    names.forEach((t) => window.addEventListener(t, eat, { capture: true, passive: false }));
    (w as { __done?: () => void }).__done = () => names.forEach((t) => window.removeEventListener(t, eat, { capture: true }));
  });
  // a busy machine can be slow to pass a tap on: listen until it lands
  let hit: number[] | null = null;
  for (let i = 0; i < 3 && !hit; i++) {
    await d.execute('mobile: tap', { x: 200, y: 330 });
    for (let j = 0; j < 20 && !hit; j++) {
      await wait(250);
      hit = (await d.execute(() => (window as unknown as { __hit?: number[] }).__hit ?? null)) as number[] | null;
    }
  }
  await wait(700); // the click that follows the finger
  await d.execute(() => (window as unknown as { __done: () => void }).__done());
  if (!hit) throw new Error('the measuring tap never reached the page');
  off = { key, x: 200 - hit[0]!, y: 330 - hit[1]! };
}
async function tap(s: Spot, ms = 20_000) {
  await see(s, ms);
  await wait(400);
  let was = await bring(s);
  for (let i = 0; i < 12; i++) {
    await wait(300); // let it stop moving
    const now = await bring(s);
    if (Math.abs(now.y - was.y) < 1 && Math.abs(now.x - was.x) < 1) break;
    was = now;
  }
  await measure();
  // where the finger really lands is noted, so a tap that missed says so instead of failing three steps later
  await d.execute(() => {
    const w = window as unknown as { __down?: string | null };
    w.__down = null;
    window.addEventListener('pointerdown', (e) => {
      const t = (e.target as Element).closest('button,a,input,textarea,[role=radio],[role=tab],.cm-content') ?? (e.target as Element);
      w.__down = `${Math.round(e.clientX)},${Math.round(e.clientY)} on ${t.tagName} "${(t.getAttribute('aria-label') ?? (t as HTMLElement).innerText ?? '').slice(0, 40)}"`;
      const r = t.getBoundingClientRect();
      (w as { __at?: number[] }).__at = [r.x + r.width / 2, r.y + r.height / 2];
    }, { capture: true, once: true });
  });
  const b = await see(s);
  await d.execute('mobile: tap', { x: Math.round(b.x + off.x), y: Math.round(b.y + off.y) });
  await wait(450);
  const down = (await d.execute(() => (window as unknown as { __down?: string | null }).__down ?? null)) as string | null;
  const xy = down?.match(/^(-?\d+),(-?\d+)/);
  if (down === null || Math.abs(Number(xy![1]) - b.x) > 12 || Math.abs(Number(xy![2]) - b.y) > 12)
    console.log(`  MISSED? ${s.name ?? s.css}: meant ${Math.round(b.x)},${Math.round(b.y)}, landed ${down}; off ${JSON.stringify(off)}, now ${await d.execute(() => [innerWidth, innerHeight, visualViewport!.height, visualViewport!.offsetTop, scrollY].join())}`);
}
const keyboardUp = () => native(async () => (await d.$$('//XCUIElementTypeKeyboard').getElements()).length > 0);
/** Type on the phone's keyboard, into whatever has the cursor. */
const type = (t: string) =>
  native(async () => {
    const actions = [...t].flatMap((c) => [{ type: 'keyDown', value: c === '\n' ? '\uE007' : c }, { type: 'keyUp', value: c === '\n' ? '\uE007' : c }]);
    await d.performActions([{ type: 'key', id: 'keys', actions }]);
    await wait(400);
  });
const value = (css: string) => d.execute((c) => (document.querySelector(c as string) as HTMLInputElement)?.value ?? '', css) as Promise<string>;
const code = () => d.execute(() => [...document.querySelectorAll<HTMLElement>('.cm-line')].map((l) => l.innerText.replace(/\n/g, '')).join('\n')) as Promise<string>;
/** Empty the editor the way a student would: put the cursor at the end and hold delete. */
async function write(t: string) {
  await tap({ css: '.cm-content' });
  if (!(await keyboardUp())) throw new Error('tapping the code didn’t bring up the keyboard');
  const have = await code();
  if (have.trim()) {
    await d.execute(() => {
      const e = document.querySelector('.cm-content')!;
      getSelection()!.selectAllChildren(e);
    });
    await wait(300);
    await type('\uE003');
  }
  await type(t);
}
const same = (a: string, b: string) => a.split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n') === b.split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n');
const wide = () => d.execute(() => document.documentElement.scrollWidth - innerWidth) as Promise<number>;

async function play(items: BiteItem[]) {
  for (const item of items) {
    if (item.kind === 'guess') {
      await tap({ css: '[aria-label="Answers"] button', nth: item.choices.indexOf(item.g.right) });
      await read('Good guess!');
      await tap(B('Show me how it works'));
    } else if (item.kind === 'learn' || item.kind === 'read') {
      if (item.kind === 'learn' && item.about === 'syntax') {
        await tap(B('Run it'));
        await see({ css: '[aria-label="What it printed"]' }, 90_000);
        await shot('python-ran-in-the-lesson');
      }
      await tap(B('Continue'));
    } else if (item.kind === 'order') {
      const o = orderFor(lesson)!, left = o.pieces.map((_, i) => i);
      await read('It should print:', 90_000);
      for (const p of o.answer) {
        const i = o.pieces.indexOf(p);
        await tap({ css: '[aria-label="Lines to place"] button', nth: left.indexOf(i) });
        left.splice(left.indexOf(i), 1);
      }
      await tap(B('Check'));
      await see({ css: '[role="status"][data-correct="true"]' }, 30_000);
      await tap(B('Continue'));
    } else {
      if (item.q.kind === 'predict') {
        if (await box(B('Type it instead'))) await tap(B('Type it instead'));
        await tap({ css: '[aria-label="Type exactly what it prints"]' });
        await type(String(item.q.answer));
      } else await tap({ css: '[role=radio]', nth: Number(item.q.answer) });
      await tap(B('Check'));
      await see({ css: '[role="status"][data-correct="true"]' });
      await tap(B('Continue'));
    }
    await wait(400);
  }
}

/** Sign in the way the page does, without the form (the form has its own step). */
async function signIn(how: 'login' | 'signup', username = 'e2e-bot') {
  await d.execute((how, username) => {
    const w = window as unknown as { __in?: number }, done = (n: number) => void (w.__in = n);
    localStorage.setItem('py-tutor.tour.skip-all', '1');
    fetch(`/api/auth/${how}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Jojo', username, password: 'e2e-local-password' }) }).then((r) => done(r.status), () => done(0));
  }, how, username);
  for (let i = 0; i < 40; i++) {
    await wait(500);
    const st = (await d.execute(() => (window as unknown as { __in?: number }).__in ?? null)) as number | null;
    if (st != null) return st;
  }
  return null;
}
async function localIn() {
  await open(LOCAL);
  await see(B(/^(Skip intro|Try a lesson, no account)$/), 90_000);
  const st = await signIn('signup', user);
  if (st !== 200 && st !== 201) throw new Error(`signing up answered ${st}`);
}

const start = () => remote({
  hostname: '127.0.0.1',
  port: 4723,
  logLevel: 'error',
  connectionRetryTimeout: 900_000,
  connectionRetryCount: 1,
  capabilities: {
    platformName: 'iOS',
    browserName: 'Safari',
    'wdio:enforceWebDriverClassic': true,
    'appium:automationName': 'XCUITest',
    'appium:udid': process.env.UDID,
    'appium:connectHardwareKeyboard': false,
    'appium:forceSimulatorSoftwareKeyboardPresence': true,
    'appium:wdaLaunchTimeout': 600_000,
    'appium:newCommandTimeout': 600,
    'appium:safariInitialUrl': LOCAL,
    'appium:webviewConnectTimeout': 60_000,
    'appium:webviewAtomWaitTimeout': 90_000,
  } as never,
});
// the first start builds Appium's helper app, which a busy Mac doesn't always manage in time
for (let i = 1; ; i++) {
  try {
    d = await start();
    break;
  } catch (e) {
    console.log(`start ${i} failed: ${(e as Error).message.slice(0, 300)}`);
    if (i === 4) throw e;
    await wait(15_000);
  }
}
const user = `e2e-ios${Date.now().toString(36)}`;
try {
  await findWeb();
  await step('Opens in Safari, and the intro can be skipped', async () => {
    await open(LOCAL);
    await see(B(/^(Skip intro|Try a lesson, no account)$/), 60_000);
    await wait(4000);
    await closeTips();
    await shot('intro');
    if (await box(B('Skip intro'))) await tap(B('Skip intro'));
    await see(B('Try a lesson, no account'), 40_000);
    await wait(1200);
    await shot('front-page');
    const w = await wide();
    if (w > 0) throw new Error(`the page is ${w}px wider than the screen`);
    return `Safari: ${await d.execute(() => navigator.userAgent.match(/iPhone OS [\d_]+|Version\/[\d.]+/g)?.join(' '))}`;
  });
  await step('Type a name on the phone’s keyboard', async () => {
    await tap(B('Try a lesson, no account'));
    await tap({ css: '[aria-label="Your name or nickname"], input' });
    if (!(await keyboardUp())) throw new Error('no keyboard');
    await shot('name-keyboard');
    await type('Jojo');
    const got = await value('input');
    if (got !== 'Jojo') throw new Error(`typed Jojo, the box says ${got}`);
    await tap(B('That’s me'));
    await read('Nice to meet you, Jojo!');
    await tap(B(/Never, I’m new/));
  });
  await step('Part 1 with taps: guess, Python runs, order lines, questions', async () => {
    await play(planPart(lesson, questions, 1, undefined, sceneFor('basics', lesson.subskill), guessFor('basics', lesson.subskill)));
    await see(B('Save my streak'));
    await wait(1500);
    await shot('part-1-done');
  });
  await step('Create an account and save the recovery code', async () => {
    await tap(B('Save my streak'));
    await read('Keep it going, Jojo!');
    await tap({ css: 'input[name="username"]' });
    await type(user);
    const got = await value('input[name="username"]');
    if (got.toLowerCase() !== user) throw new Error(`the username box says ${got}`);
    await tap({ css: 'input[name="password"]' });
    await type('e2e-local-password');
    await shot('signup');
    await tap(B('Create account', 0));
    if (!/I saved it/.test(await text())) await tap(B('Create account', 1)).catch(() => {});
    await see(B('I saved it, let’s go'));
    await shot('recovery-code');
    await tap(B('I saved it, let’s go'));
    await read('Part 2 of 3:');
    await wait(2500);
    await shot('home');
  });
  await step('The flame opens streak, quest and friends', async () => {
    await tap(B(/^Today: streak/));
    const t = await read(/Remind me each day/);
    for (const w of ['Invite a friend']) if (!t.includes(w)) throw new Error(`missing: ${w}`);
    await wait(700);
    await shot('flame');
  });
  await step('The reminder explains Add to Home Screen', async () => {
    await tap(B(/^Remind me each day/));
    await read('Add to Home Screen');
    await wait(700);
    await shot('reminder');
    await d.refresh();
    await see({ css: '[data-tour="home-continue"]' });
  });
  await step('Part 2: write code on the phone’s keyboard, quotes stay straight', async () => {
    await tap({ css: '[data-tour="home-continue"]' });
    for (let i = 0; i < 40 && !(await box(B('Check my code'))); i++) {
      if (await box(B('Run it'))) {
        await tap(B('Run it'));
        await tap(B('Continue'), 30_000);
      }
      const skip = await box(B(/^Skip( tutorial)?$/));
      if (skip) await tap(B(/^Skip( tutorial)?$/));
      await wait(500);
    }
    await wait(1500);
    if (await box(B(/^Skip( tutorial)?$/))) await tap(B(/^Skip( tutorial)?$/));
    await write('print("it\'s")');
    await wait(500);
    await shot('code-keyboard');
    const got = await code();
    if (!same(got, 'print("it\'s")')) throw new Error(`typed print("it's"), the editor has ${JSON.stringify(got)}`);
    // the line being typed is above the keyboard
    const line = (await d.execute(() => {
      const r = [...document.querySelectorAll('.cm-line')].pop()!.getBoundingClientRect(), v = visualViewport!;
      return { bottom: r.bottom, end: v.offsetTop + v.height, inner: innerHeight, left: r.left };
    })) as { bottom: number; end: number; inner: number };
    if (line.bottom > line.end) throw new Error(`the code is under the keyboard: ${JSON.stringify(line)}`);
    const go = await box(B('Check my code'));
    return go && go.bottom <= line.end ? 'code and Check both show above the keyboard' : 'code shows above the keyboard; Check needs a scroll';
  });
  await step('Wrong code is caught, right code passes', async () => {
    await tap(B('Check my code'));
    await wait(6000);
    if (/All tests pass/.test(await text())) throw new Error('wrong code passed');
    await shot('wrong-code');
    await write(lesson.doit.reference);
    const got = await code();
    if (!same(got, lesson.doit.reference)) throw new Error(`the editor has ${JSON.stringify(got)}`);
    await tap(B('Check my code'));
    await read('Part 2 of 3 done.', 60_000);
    await shot('right-code');
  });
  await step('Part 3, and the lesson is done', async () => {
    await tap(B('Next: Make it stick'));
    await wait(1500);
    await play(planPart(lesson, questions, 3));
    await read('Lesson done');
    await wait(1200);
    await shot('lesson-done');
    await tap(B('Back to my path'));
    await see({ css: '[data-tour="home-continue"]' });
    await wait(2500);
    await shot('home-after');
  });
  await step('Your profile, Dress Pip, and the name sheet', async () => {
    await tap(B(/^Account:/));
    await tap(B('Your profile'));
    await see(B('Change your name and picture'));
    await wait(1200);
    await shot('profile');
    await tap(B('Change your name and picture'));
    await read('Name and picture');
    await wait(700);
    await shot('name-sheet');
    await tap(B('Close'));
    await tap(B('Dress Pip'));
    await wait(1200);
    await shot('dress-pip');
    if ((await wide()) > 0) throw new Error('wider than the screen');
  });
  part = 'tabs';
  for (let i = 1; WALK === 'tabs'; i++) {
    try {
      await localIn();
      await open(LOCAL);
      break;
    } catch (e) {
      // the simulator's first page can take minutes to answer
      console.log(`sign-up try ${i}: ${(e as Error).message.slice(0, 200)}`);
      if (i === 3) throw e;
      await wait(10_000);
    }
  }
  await step('Overview, practice test, cheat sheet and Visualize all open', async () => {
    const bad: string[] = [];
    for (const [tab, name] of [['Overview', 'overview'], ['Practice test', 'practice-test'], ['Extra practice', 'extra-practice'], ['Cheat sheet', 'cheat-sheet'], ['Visualize', 'visualize']]) {
      await open(LOCAL);
      await see({ css: '[data-tour="home-continue"]' });
      await wait(1200);
      await tap(B(tab!));
      await wait(1800);
      await shot(name!);
      if ((await wide()) > 0) bad.push(tab!);
    }
    if (bad.length) throw new Error(`wider than the screen: ${bad.join(', ')}`);
  });
  await step('Sideways', async () => {
    await open(LOCAL);
    await see({ css: '[data-tour="home-continue"]' });
    await native(() => d.setOrientation('LANDSCAPE'));
    await wait(2500);
    await shot('landscape');
    const w = await wide();
    await native(() => d.setOrientation('PORTRAIT'));
    await wait(1500);
    if (w > 0) throw new Error(`${w}px wider than the screen`);
  });
  part = 'live';
  await step('LIVE: sign in, get a problem wrong, and Pip helps with your own line', async () => {
    await open(LIVE);
    await see(B(/^(Skip intro|Try a lesson, no account)$/), 90_000);
    const st = await signIn('login');
    if (st !== 200) throw new Error(`sign-in answered ${st}`);
    await open(LIVE);
    await see({ css: '[data-tour="home-continue"]' }, 40_000);
    await wait(2500);
    await closeTips();
    await shot('live-home');
    await tap({ css: '#ask' });
    await type('Why does print("a" + 1) give me an error?');
    await shot('live-ask');
    await tap(B('Ask'));
    const chat = () => d.execute(() => (document.querySelector('[aria-label="Your chat with Pip"]') as HTMLElement | null)?.innerText.split('give me an error?').pop() ?? '') as Promise<string>;
    let t = '';
    for (let i = 0; i < 45 && !/str|text|number/i.test(t); i++) {
      await wait(1000);
      t = await chat();
    }
    await wait(5000);
    await shot('live-answer');
    t = await chat();
    if (!/str|text|number/i.test(t)) throw new Error('Pip didn’t answer');
    return t.slice(0, 400).replace(/\s+/g, ' ');
  });
  await step('Add to Home Screen, and it opens from its icon', async () => {
    await open(LIVE);
    await wait(3000);
    const some = one;
    const press = async (names: string[], ms = 8000) => {
      for (const end = Date.now() + ms; Date.now() < end; await wait(400))
        for (const q of names) {
          const e = await some(`(label == "${q}" OR name == "${q}") AND visible == 1 AND enabled == 1`);
          if (e) {
            await e.click();
            await wait(1200);
            return;
          }
        }
      throw new Error(`no ${names[0]} button`);
    };
    const keep = web;
    web = '';
    try {
      await d.switchContext('NATIVE_APP');
      if (!(await some('(label == "Share" OR name == "ShareButton") AND visible == 1'))) await press(['More', 'MoreMenuButton', 'Page Menu', 'PageFormatMenuButton']);
      await press(['Share', 'ShareButton']);
      await shot('share-sheet');
      for (let i = 0; i < 4 && !(await some('label == "Add to Home Screen" AND visible == 1')); i++) {
        const more = await some('label == "View More" AND visible == 1');
        if (more) await more.click();
        else await d.execute('mobile: swipe', { direction: 'up' });
        await wait(1200);
      }
      await press(['Add to Home Screen']);
      await shot('add-to-home');
      await press(['Add'], 60_000);
      await wait(2000);
      await d.execute('mobile: pressButton', { name: 'home' });
      await wait(1500);
      await d.updateSettings({ defaultActiveApplication: 'com.apple.springboard' });
      let icon = await some('type == "XCUIElementTypeIcon" AND label CONTAINS "py-tutor"');
      for (let i = 0; i < 3 && !(await icon?.isDisplayed().catch(() => false)); i++) {
        await d.execute('mobile: swipe', { direction: 'left' });
        await wait(1000);
        icon = await some('type == "XCUIElementTypeIcon" AND label CONTAINS "py-tutor"');
      }
      await shot('icon');
      if (!icon) throw new Error('no icon on the Home Screen');
      await icon.click();
      await wait(9000);
      await shot('opened-from-icon');
    } finally {
      web = keep;
    }
  });
} finally {
  writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
  await d.deleteSession().catch(() => {});
}
const bad = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
