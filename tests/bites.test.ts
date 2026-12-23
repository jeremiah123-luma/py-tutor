// Short lessons: every lesson in the course splits into three parts with nothing lost, the tiles can always spell the
// answer, and the lines-in-order screen has a real program behind it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { concepts, conceptOrder } from '../src/curriculum';
import { quizFor } from '../src/curriculum/quiz';
import { guessFor } from '../src/curriculum/guesses';
import { checkShort, nextPart, orderCode, orderFor, PARTS, partsDone, planPart, tilesFor, tilesText, withPart, WRITE_PART } from '../src/loop/bites';
import { runFilesFor } from '../src/loop/engine';
import { cleanProgress, mergeProgress } from '../src/loop/mergeProgress';
import { emptyProgress } from '../src/loop/progress';
import type { PyRunner } from '../src/runtime/runner';
import { toSlides } from '../src/ui/slides';
import { nodeRunner } from './helpers';

const lessons = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((lesson) => ({ id, lesson, questions: quizFor(id, lesson.subskill) })));

describe('a lesson in parts', () => {
  it('keeps every idea and every question, each exactly once', () => {
    for (const { id, lesson, questions } of lessons) {
      const parts = [1, 3].map((n) => planPart(lesson, questions, n));
      const ideas = parts.flat().flatMap((i) => (i.kind === 'learn' ? i.texts : []));
      expect(ideas, `${id}/${lesson.subskill}`).toEqual(toSlides(lesson.define));
      const asked = parts.flat().flatMap((i) => (i.kind === 'question' ? [i.q.id] : []));
      expect(asked, `${id}/${lesson.subskill}`).toEqual(questions.map((q) => q.id));
    }
  });

  it('opens every lesson on a guess, before any teaching', () => {
    for (const { id, lesson, questions } of lessons) expect(planPart(lesson, questions, 1, undefined, null, guessFor(id, lesson.subskill))[0], lesson.subskill).toMatchObject({ kind: 'guess' });
  });

  it('part 1 teaches the idea and the syntax, reads the example, and asks something back', () => {
    for (const { id, lesson, questions } of lessons) {
      const one = planPart(lesson, questions, 1);
      const where = `${id}/${lesson.subskill}`;
      expect(one.flatMap((i) => (i.kind === 'learn' ? [i.about] : [])).join(), where).toMatch(/^idea(,syntax){1,3}$/);
      expect(one.filter((i) => i.kind === 'read').length, where).toBeGreaterThanOrEqual(1);
      expect(one.filter((i) => i.kind === 'read').length, where).toBeLessThanOrEqual(2);
      expect(one.filter((i) => i.kind === 'question').length, where).toBe(2);
      // full enough to be worth opening, short enough to finish in one go
      expect(one.length, where).toBeGreaterThanOrEqual(5);
      expect(one.length, where).toBeLessThanOrEqual(11);
      for (const i of one) if (i.kind === 'learn') expect(i.texts.length, where).toBeLessThanOrEqual(3);
    }
  });

  it('teaches everything before it asks for code: only catches and official terms wait for part 3', () => {
    for (const { id, lesson, questions } of lessons)
      for (const i of planPart(lesson, questions, 3)) if (i.kind === 'learn') for (const t of i.texts) expect(t, `${id}/${lesson.subskill}`).toMatch(/^(The catch|A second catch|One more catch|One surprise|Official terms)/);
    const text = (s: string) => { const l = lessons.find((x) => x.lesson.subskill === s)!; return planPart(l.lesson, l.questions, 1).flatMap((i) => (i.kind === 'learn' ? i.texts : [])).join(' '); };
    expect(text('input-output')).toContain('city = input()');
    expect(text('float-numbers')).toContain(':.2f');
  });

  it('opens part 3 with a question from before, unless it is one of this lesson’s own', () => {
    const { lesson, questions } = lessons[0];
    const other = lessons[5].questions[0];
    expect(planPart(lesson, questions, 3, other)[0]).toMatchObject({ kind: 'question', warmup: true });
    expect(planPart(lesson, questions, 3, questions[4]).some((i) => i.kind === 'question' && i.warmup)).toBe(false);
  });
});

describe('tiles', () => {
  it('can always spell the right answer, and always offer a wrong word too', () => {
    let n = 0;
    for (const { questions } of lessons) {
      for (const q of questions) {
        const t = tilesFor(q);
        if (!t) continue;
        n++;
        const lines = String(q.answer).split('\n');
        expect(t.rows, q.id).toBe(lines.length);
        const left = [...t.bank];
        const rows = lines.map((line) =>
          line.split(' ').map((w) => {
            const i = left.indexOf(w);
            expect(i, `${q.id}: no tile for ${w}`).toBeGreaterThanOrEqual(0);
            left.splice(i, 1);
            return w;
          }),
        );
        expect(checkShort(q, tilesText(rows)), q.id).toBe(true);
        expect(left.length, `${q.id}: no decoys`).toBeGreaterThan(0);
      }
    }
    // most "what does this print" questions should be tappable
    expect(n).toBeGreaterThan(100);
  });
});

describe('lines in order', () => {
  let runner: PyRunner;
  beforeAll(() => {
    runner = nodeRunner();
  });
  afterAll(() => runner.dispose?.());

  it('starts shuffled and goes back to the lesson’s own example', () => {
    for (const { id, lesson } of lessons) {
      const o = orderFor(lesson);
      if (!o) continue;
      const where = `${id}/${lesson.subskill}`;
      expect(o.pieces, where).not.toEqual(o.answer);
      expect([...o.pieces].sort(), where).toEqual([...o.answer].sort());
      expect(orderCode(o, o.answer).replace(/\n+/g, '\n'), where).toBe(lesson.example.trimEnd().replace(/\n+/g, '\n'));
    }
  });

  it('has a program that really runs behind it, in every lesson', async () => {
    const broken: string[] = [];
    let n = 0;
    for (const { id, lesson } of lessons) {
      const o = orderFor(lesson);
      if (!o) continue;
      n++;
      const r = await runner.run(orderCode(o, o.answer), [], runFilesFor(lesson), false);
      if (r.error || r.timedOut) broken.push(`${id}/${lesson.subskill}: ${r.error?.message ?? 'timed out'}`);
    }
    expect(broken).toEqual([]);
    expect(n).toBeGreaterThan(60);
  }, 240_000);
});

describe('where someone is', () => {
  const c = conceptOrder[0];
  const s = concepts[c]!.lessons[0].subskill;
  it('goes part by part, and never backwards', () => {
    let p = emptyProgress();
    expect(nextPart(p, c, s)).toBe(1);
    p = withPart(p, c, s, 1);
    expect(nextPart(p, c, s)).toBe(WRITE_PART);
    p = withPart(withPart(p, c, s, 3), c, s, 2);
    expect(partsDone(p, c, s)).toBe(3);
    p = withPart(p, c, s, PARTS);
    expect(partsDone(p, c, s)).toBe(PARTS);
    expect(nextPart(p, c, s)).toBe(PARTS);
  });
  it('counts a lesson mastered before there were parts as finished, and mastering as having written it', () => {
    const mastered = { streak: 2, typedPass: true, attempts: 2, mastered: true };
    const old = { ...emptyProgress(), concepts: { ...emptyProgress().concepts, [c]: { [s]: mastered } } };
    expect(partsDone(old, c, s)).toBe(PARTS);
    expect(partsDone(withPart(emptyProgress(), c, s, 1), c, s)).toBe(1);
    expect(partsDone({ ...old, parts: { [`${c}/${s}`]: 1 } }, c, s)).toBe(WRITE_PART);
  });
  it('is saved with the account: the furthest part from either device wins', () => {
    const a = withPart(emptyProgress(), c, s, 3);
    const b = withPart(emptyProgress(), c, s, 1);
    expect(mergeProgress(a, b).parts).toEqual({ [`${c}/${s}`]: 3 });
    expect(mergeProgress(b, a).parts).toEqual({ [`${c}/${s}`]: 3 });
    expect(cleanProgress({ ...a, parts: { [`${c}/${s}`]: 9, 'bad key': 2, [`${c}/x`]: 4 } }).parts).toEqual({ [`${c}/x`]: 4 });
  });
});
