# py-tutor

Live at **https://pytutor.jeremiahsleman.com**

A Python tutor that makes you write the code. It starts at your first variable and goes through classes and exceptions, with extra depth on dictionaries, files, and classes.

| | Topics |
|---|---|
| The big three | Dictionaries, Files, Classes |
| The rest | Basics, Strings and lists, Branching, For loops, Functions, String methods, While loops, Exceptions |

Home is one path of 74 lessons and nothing on it is locked. Each lesson comes in three parts: **The idea** (guess what a tiny program prints, read how it works, run it, answer a couple of questions), **Write it** (your own code, graded by real tests), and **Make it stick** (the common mistakes and more questions). The whole lesson is also there on one screen, with a line-by-line walkthrough and a **Quick check** whose best score sticks.

There are points, a daily quest, a streak goal you pick, streaks with a friend, and one optional reminder a day. Rewards are set off by Python: `chest.open()` opens a finished unit's chest. Your own version number runs from 0.0 to 5.0, and each new version is a better guessing game built only from what you've been taught. A missed day a week is forgiven, and a wrong answer never locks anyone out.

The lesson screen has an editor, a console that takes program input up front, and tests that show expected vs. actual output with whitespace visible. There is also a timed **practice test**, open-ended **extra practice** sets, a cheat sheet, and a visualizer that steps through any program.

The tutor never hands over a full solution. It gives hints and points at the line to fix. Reference answers are stripped out of the shipped site at build time, so they can't be dug out of the browser either.

Accounts are a username and password or Sign in with Google, and progress syncs across devices. The colours, type, voice, and motion are written down in [BRAND.md](BRAND.md).

Built with Claude Code as a pair programmer.

## How it works
| Part | What |
|---|---|
| Python | Pyodide in a Web Worker, entirely in the browser. Runaway loops are stopped after 3 s by swapping in a pre-warmed spare worker. |
| Grader | Each test gets fresh globals and a fresh file system. Checks stdout, files written, and asserts on objects. An AST check flags constructs the lessons have not taught yet. |
| Tutor | Claude (Sonnet 5.5) streamed through a Cloudflare Worker. The reply streams first, then a small JSON block for the on-screen "what you nailed / what to fix" cards. |
| Look and feel | React, Tailwind, Motion. The intro is kinetic type and motion in Geist; the success wave is a fragment shader on a canvas over the panel, with a CSS fallback and nothing at all under reduced motion. |
| Progress | IndexedDB, synced to Workers KV (merged across devices). A skill counts as mastered after two clean passes in a row, at least one of them typed. |
| Accounts | Username and password (salted hashes, rate-limited sign-in) or Google sign-in (ID tokens verified against Google's keys). A monthly AI budget is tracked in a Durable Object. |

## Run locally
```
npm install
cp .dev.vars.example .dev.vars   # add keys
npm run build && npm run worker:dev    # app + API on :8787
```
Tests: `npm test` (runtime, grader, every lesson's reference and wrong solutions, Quick checks, loop engine, drill, accounts), `npx playwright test` (browser), `E2E_SWEEP=1 npx playwright test tests/e2e/sweep.spec.ts` (every lesson, start to finish), `ANTHROPIC_API_KEY=... npx vitest run tests/live` (live tutor evals, costs a few cents).

## Deploy
```
npx wrangler kv namespace create KV        # put the id in wrangler.jsonc
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put ADMIN_CODE
node scripts/vapid.mjs                     # once: the two keys daily reminders are signed with
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npm run deploy
```
