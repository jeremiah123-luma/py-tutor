# Practice exam levels, new exam content, cheat sheets (Dec 3 2026)

## Who this is for
A CS 100 student, a beginner, 16 days from a cumulative final (Dec 19, 9:00 AM, typed in Canvas LockDown:
"what does this print", "pick one", "find the bug", plus coding). They study in short sessions on a laptop or a phone,
often tired, often anxious. Everything below is judged by one question: **does it raise their score on Dec 19
without adding something new they have to figure out?** Anything that fails that test is cut (see the end).

## What changes, in one paragraph
The practice exam gets a start screen (no more clock starting the moment you tap the card), questions that ramp from
warm-up to exam-hard with a visible level, questions from every topic (not only the big three), new coding problems
you haven't already solved in a lesson, and a results page that sends you straight to the topic to practice. A new
Cheat sheet page holds every rule and trap per topic for the night before. Small fixes: one name ("Practice exam")
everywhere, the right question count on Quick check, the empty slot on Home filled.

---

## 1. Practice exam

### 1a. Name
"Exam drill" (Home tab, exam top bar) and "Practice exam" (Home card, tour) are the same thing with two names.
Use **Practice exam** everywhere: Home nav tab, top-bar crumb, the Leave button's label ("Leave the practice exam").

### 1b. Start screen (new) — `DrillScreen`, state `intro`
Tapping the card or tab opens this screen; the clock does not run yet.
- Top bar: crumbs `Practice exam`, right side: `Home` (ghost, arrow-left) and the avatar, same as every screen.
- Centre column (max-w-2xl, same as the questions), top to bottom:
  1. `HaloCard` with the stairs object (`uiArt('stairs')`): heading **"18 questions. 90 minutes."**, line under it:
     "Like the final: 16 short questions, then 2 coding problems."
  2. The levels, as three rows (icon-less, a small level chip + one line each), rising in one after another:
     - `Level 1 · Warm-up` — "One step: read it, say what it prints." (about 5 questions)
     - `Level 2 · Core` — "A loop or a method call to trace." (about 7)
     - `Level 3 · Exam-hard` — "Nested data, files, several steps." (about 4)
     Under them: "Then 2 coding problems that mix topics, like the final's."
  3. The rules, a short list, plain text: "No tutor and no hints." / "You see each answer after you lock it in." /
     "Close the page and it picks up where you stopped. The clock keeps running."
  4. Primary button **Start the clock** (play icon). It's the only primary button on the screen.
- If an exam is already in progress, the start screen is skipped (resume goes straight back to the question), as now.
- Motion: the card and rows use the Home `rise` (opacity + 16 px, 0.6 s, exponential out, 70 ms stagger). Reduced
  motion: no movement.

### 1c. Levels on questions
- Every practice-exam short question has `level: 1 | 2 | 3` (new optional field on `DrillQuestion`; a test requires it
  for every question in `src/curriculum/drill.ts`).
  - 1 = one step, recall or a single line to read.
  - 2 = trace a few steps: a loop, a method call, a file read line by line.
  - 3 = final-hard: nested structures, several objects, file + dict together, a subtle bug.
- The exam orders short questions by level (1s, then 2s, then 3s), shuffled inside each level, then the 2 coding
  problems. Mix: 5 level 1, 7 level 2, 4 level 3 (falls back to whatever exists if a level runs short).
- `QuestionCard` shows the level chip to the left of the kind chip ("Level 2 · Core" then "What does this print?"),
  same chip shape, ink-3 text on surface-2 (the kind chip keeps its violet). Quick check / Practice questions show no
  level (their questions have none), so nothing changes there.
- Top-bar label stays "4 of 18".

### 1d. What the 16 short questions are
- 12 from the big three (dictionaries, files, classes), round-robin as now.
- 4 from the rest of the course, from **new practice-exam questions written for those topics** (each earlier topic
  gets about 4, levelled), one per topic where possible. Falls back to the Quick check pool if a topic has none.
  Was 13 + 3; the final is cumulative, so 4 of 16 is a better match.
- Module 1 (computer basics: binary, pseudocode, parts of a computer) is in the syllabus and has no topic. It gets
  about 6 short questions tagged `basics`, ids `m1-…`. No new topic or lesson (see cuts).

### 1e. Coding problems (new pool) — `src/curriculum/exam-problems.ts`
- About 8 original problems that mix topics the way a final's coding question does (file → dictionary, dictionary →
  report, a class with a method that calls another method, a class built from file lines, input() loop into a dict).
  Each: prompt, starter, tests (2+ visible-style + hidden edge cases: empty file, one line, ties), reference,
  `wrong` (plausible mistakes that must fail), concept tag (the main topic).
- None may resemble HW10 (dictionaries homework), HW11 (the Dog class) or a zyBook lab.
- `buildDrill` picks 2 from different concepts in this pool. Lesson Try its are no longer reused in the exam.
- A test runs every reference (must pass) and every wrong (must fail), like the lesson tests.

### 1f. Results
- Score card as now (HaloCard, CountUp), line under it unchanged in tone.
- New: a **level row** under the card: three small bars `Level 1 4/5`, `Level 2 5/7`, `Level 3 1/4` (bars grow with
  scaleX like the Home mastery chart; reduced motion: no growth).
- Buttons under the card (were: one "Back to topics" at the very bottom, under 18 answers):
  - Primary: **Practice <weakest topic>** → opens that topic's Practice questions. If there's no weak topic (clean
    sweep), primary is **Take another one** (back to the start screen with a fresh exam).
  - Ghost: **Home**.
  The same pair repeats at the bottom of the answer list, so no one has to scroll back up.
- Each answer row shows its level chip (small) so they can see which level they lose points on.

---

## 2. New questions and slides (content)

All original, inside each topic's `allowed` scope, checked by the existing tests (predict answers are run in real
Python). Ids are new; no existing id changes.

### 2a. Practice exam short questions — `src/curriculum/drill.ts`
- Level every existing question.
- Earlier topics, about 4 each (basics, strings-lists, branching, for-loops, functions, str-methods, while-loops,
  exceptions), mostly "what does this print" and "find the bug", covering:
  slicing and negative indexes, f-string rounding, `//` and `%`, `and`/`or` short-circuit, loop variable after the
  loop, `range` ends, return vs print (`x = print(...)` is None), `x = nums.sort()` is None, `split()` vs
  `split(" ")`, while-loop off-by-one, try/except flow.
- Module 1, about 6 (`basics`, ids `m1-…`): binary ↔ decimal (small numbers), what a bit/byte is, tracing pseudocode,
  input → processing → output, which part of a computer stores/runs.
- Dictionaries: `max(d)` gives the biggest key, `print(d.keys())` shows `dict_keys([...])`, `sorted(d, reverse=True)`,
  nested dict read/update/loop, a tuple as a key works and a list as a key raises TypeError.
- Classes: a method that calls another with `self.other()` (and the bug of calling `other()` without `self.`), two
  objects with the same values are not `==`, a mutable default `items=[]` in `__init__` shared between objects
  (level 3).
- Files: `"x,5\n".split(",")[1]` is `'5\n'` (int() still works, `== "5"` is False).

### 2b. Lesson slides (small, no new lessons)
- Classes › methods: one Learn slide on calling another method from a method with `self.` (only if the lesson is under
  the 10-slide limit; else replace the weakest slide).
- Dictionaries › dicts that hold lists: one slide on a dictionary inside a dictionary (`grades["ana"]["cs"]`).

---

## 3. Cheat sheet (new screen) — `src/screens/CheatSheetScreen.tsx`, data `src/curriculum/cheatsheet.ts`

Why: the night before, they need everything in one place, short, and true. Every row is checked by a test that runs
the code and compares the output, so the sheet can never be wrong.

- Data: per topic, 8–14 rows `{ code, out, note }`. `code` is 1–3 lines, `out` is the exact output, `note` is ≤ 80
  characters in plain words ("biggest key, not biggest value"). Includes a short "Traps" group per topic.
  Module 1 rows (binary place values) live under Variables and expressions as a plain note row (no code).
- Screen layout:
  - Top bar: crumbs `Cheat sheet`, right: `Home` + avatar.
  - Title "Cheat sheet", line: "Every rule and trap from the course, checked by running it. Read it the night before."
  - A sticky row of topic chips (horizontal scroll on phone), the big three first then the rest in course order.
    The chip for the section on screen is highlighted (white pill that slides between chips, `layoutId`, 240 ms);
    tapping a chip scrolls to its section (smooth; instant with reduced motion).
  - Sections: topic art + topic name as the heading, then rows. Laptop: code (mono, code-bg) left, output right
    (mono, ink-2, arrow `→` between), note under in ink-3. Phone: code, then output, then note, stacked.
  - Each section ends with "Practice this topic →" (ghost link) opening that topic's Practice questions.
- Entry points (two, no more):
  1. Home nav tab **Cheat sheet** (between Practice exam and Visualize, icon `ScrollText`).
  2. Home card in the empty grid slot next to Visualize code: page object, "Cheat sheet", "Every rule and trap on one
     page, checked by running it.", "Open it →".
- Back: browser back / the `Home` button return to Home. Tracked as `cheat:open`.

---

## 4. Fixes found while planning (confusing today)
1. Quick check header says "Five questions" but every lesson has 6 → use the real count.
2. Two names for the exam (1a).
3. Clock starts the instant you tap the card (1b).
4. Exam results: the only way out is a button under 18 answers that says "Back to topics" (there is no topics page)
   (1f).
5. "Spend your next session on dictionaries." is advice without a way to act on it (1f).
6. Home grid has an empty cell next to Visualize on laptop (3).

## 5. Tour and What's new
- Tour: the Home "Practice exam" step text mentions levels; one new Home step for the Cheat sheet card.
- What's new: new round (id `2026-12-03`, `released` = the real deploy moment, never a future time) with 2 fresh
  items: "Practice exam: levels, every topic, new coding problems" and "Cheat sheet". Screenshots made by the
  existing whats-new-shots spec.

## 6. Personality and motion rules (unchanged, applied to the new parts)
- Voice: a classmate who already gets it; short, concrete, every control names its action.
- Colour/type/motion from BRAND.md: Geist, dark studio, violet accent, chrome objects, exponential-out ease, 160 /
  240 / 450 ms, press scale 0.97, `prefers-reduced-motion` removes movement.
- New screens reuse existing parts (TopBar, HaloCard, Button, chips, `rise`), so nothing looks new-but-different.

## 7. Cut (logic check: doesn't help enough, or adds something to figure out)
- A whole Module 1 topic with lessons and a Python Try it: the exam asks about binary in words, not code. → questions only.
- New lessons for nested dicts or method calls: would change "All N done" for students who finished. → slides + questions.
- A difficulty picker on the exam: one more decision before starting. → the exam ramps by itself.
- A cheat-sheet link inside every lesson: a third way in. → two entry points.
- Sets, `.format()`, `%` formatting, `with open`: not in the syllabus.
- Copy buttons on the cheat sheet: they should type code, not paste it.

## 8. Order of work and checks
1. Types (`level`), `buildDrill` (levels, 12 + 4, new pool), its tests.
2. In parallel: exam questions + levels (drill.ts), coding pool (exam-problems.ts + test), cheat sheet data (+ test),
   two slides.
3. Screens: exam start / question chips / results; cheat sheet; Home tab + card; renames; Quick check count.
4. Tour + What's new.
5. `npm run check` (tsc + every test), local browser tests on laptop and phone, the UX screenshot pass by a fresh
   reviewer against the Vercel interface guidelines, Laws of UX and Nielsen's heuristics; fix what it finds.
6. Deploy, live checks, then one more walk through every screen on the live site.
