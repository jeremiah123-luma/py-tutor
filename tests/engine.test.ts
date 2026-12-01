import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { concepts } from '../src/curriculum';
import { Session, codeOnScreen, isBlankLine, sampleInputFor, type EngineDeps } from '../src/loop/engine';
import { emptyProgress, sub } from '../src/loop/progress';
import type { TutorAsk } from '../src/loop/api';
import type { Progress } from '../src/types';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => { py = nodeRunner(); await py.whenReady(); }, 60_000);
afterAll(() => py.dispose());

/** Recorded-style mock: passes spoken answers containing "GOOD", explains grades from the real test results. */
/** Line by line stops on every line that has code (blank lines are skipped). */
const lastStop = (lesson: { example: string; walkthrough: { line: number }[] }) => lesson.walkthrough.map((n) => n.line).filter((l) => !isBlankLine(lesson, l)).at(-1)!;
function toLastLine(s: Session, lesson: { example: string; walkthrough: { line: number }[] }) {
  const stops: number[] = [s.state.walkLine];
  while (s.state.step === 'walkthrough' && s.state.walkLine < lastStop(lesson)) {
    s.next();
    stops.push(s.state.walkLine);
  }
  for (const l of stops) expect(isBlankLine(lesson, l), `stopped on blank line ${l}`).toBe(false);
}

function deps(progress: { p: Progress }, calls: TutorAsk[]): EngineDeps {
  return {
    tutor: async (req, onText) => {
      calls.push(req);
      let text = 'ok';
      let verdict: 'pass' | 'fail' | 'none' = 'none';
      if (req.kind === 'assess-talk' || req.kind === 'assess-spoken-code') {
        verdict = req.learnerText?.includes('GOOD') ? 'pass' : 'fail';
        text = verdict === 'pass' ? 'You nailed it.' : 'Good start, but one part is off.';
      }
      if (req.kind === 'explain-grade') { verdict = req.grade!.passed ? 'pass' : 'fail'; text = verdict === 'pass' ? 'All tests pass.' : 'Close, look at the first failing test.'; }
      onText(text);
      return { text, meta: { verdict, nailed: ['something right'], fix: verdict === 'fail' ? ['the fix'] : [], highlightLines: [], next: 'stay' } };
    },
    run: (c, s, f, t) => py.run(c, s, f, t),
    grade: (c, t) => py.grade(c, t),
    getProgress: () => progress.p,
    setProgress: (p) => { progress.p = p; },
  };
}

for (const concept of Object.values(concepts)) {
  describe(`loop: ${concept!.title}`, () => {
    concept!.lessons.forEach((lesson, i) => {
      it(`${lesson.subskill}: define -> mastered, with one wrong turn looped back`, async () => {
        const prog = { p: emptyProgress() };
        const calls: TutorAsk[] = [];
        const s = new Session(concept!, i, 'type', deps(prog, calls));
        s.start();
        expect(s.state.step).toBe('define');
        expect(s.state.turns[0].text).toBe(lesson.define);
        s.next(); expect(s.state.step).toBe('example');
        s.next(); expect(s.state.step).toBe('walkthrough');
        toLastLine(s, lesson);
        expect(s.state.walkLine).toBe(lastStop(lesson));
        s.next(); expect(s.state.step).toBe('talkthrough');
        // no AI calls during scripted steps
        expect(calls.length).toBe(0);

        await s.say('I am not sure');
        expect(s.state.step).toBe('talkthrough'); // loops on a miss
        await s.say('GOOD answer');
        expect(s.state.step).toBe('feedback');
        s.next(); expect(s.state.step).toBe('doit');

        s.setCode(lesson.doit.wrong[0]);
        await s.check();
        expect(s.state.step).toBe('doit'); // wrong code loops
        expect(s.state.lastGrade?.passed).toBe(false);

        s.setCode(lesson.doit.reference);
        await s.check();
        expect(s.state.lastGrade?.passed).toBe(true);
        // talk miss + a failed check means this round wasn't clean: practiced, not mastered yet
        expect(s.state.step).toBe('check');
        expect(sub(prog.p, concept!.id, lesson.subskill).mastered).toBe(false);
      }, 30_000);
    });

    it('a clean round masters the subskill', async () => {
      const prog = { p: emptyProgress() };
      const lesson = concept!.lessons[0];
      const s = new Session(concept!, 0, 'type', deps(prog, []));
      s.start(); s.next(); s.next();
      toLastLine(s, lesson);
      s.next();
      await s.say('GOOD');
      s.next();
      s.setCode(lesson.doit.reference);
      await s.check();
      expect(s.state.step).toBe('mastered');
      expect(sub(prog.p, concept!.id, lesson.subskill)).toMatchObject({ streak: 2, typedPass: true, mastered: true });
    }, 30_000);

    it('tab jumps keep his code and hints, and can\'t farm a clean pass', async () => {
      const prog = { p: emptyProgress() };
      const lesson = concept!.lessons[0];
      const s = new Session(concept!, 0, 'type', deps(prog, []));
      s.start(); s.goTo('doit');
      s.setCode('# my work');
      s.goTo('example');
      expect(s.state.lastGrade).toBeUndefined();
      s.goTo('doit');
      expect(s.state.code).toBe('# my work'); // coming back keeps his code
      s.setCode(lesson.doit.reference);
      await s.check(); // passes; talk was skipped, so streak 1
      expect(s.state.step).toBe('check');
      s.goTo('example'); s.goTo('doit');
      expect(s.state.code).toBe(lesson.doit.reference); // finished work stays in the editor
      s.setCode(lesson.doit.wrong[0]);
      await s.check();
      expect(s.state.step).toBe('doit'); // a failing re-check never leaves "All tests pass" up
    }, 30_000);

    it('a clean explanation after a clean typed pass shows mastered; a failed re-check keeps new code', async () => {
      const prog = { p: emptyProgress() };
      const lesson = concept!.lessons[0];
      const s = new Session(concept!, 0, 'type', deps(prog, []));
      s.start(); s.goTo('doit');
      s.setCode(lesson.doit.reference);
      await s.check();
      expect(s.state.step).toBe('check');
      expect(s.state.passReason).toBe('notTalked');
      // a failing re-check: back to Try it, and a tab jump must keep this new work
      s.setCode(lesson.doit.wrong[0]);
      await s.check();
      expect(s.state.step).toBe('doit');
      s.goTo('example'); s.goTo('doit');
      expect(s.state.code).toBe(lesson.doit.wrong[0]);
      // explaining cleanly after a clean typed pass masters it, and the screen says so
      const prog2 = { p: emptyProgress() };
      const s3 = new Session(concept!, 0, 'type', deps(prog2, []));
      s3.start(); s3.goTo('doit'); s3.setCode(lesson.doit.reference); await s3.check();
      s3.goTo('talkthrough');
      await s3.say('GOOD');
      expect(s3.state.step).toBe('mastered');
      expect(sub(prog2.p, concept!.id, lesson.subskill).mastered).toBe(true);
    }, 30_000);

    it('talk mode grades spoken code and never marks typed mastery', async () => {
      const prog = { p: emptyProgress() };
      const lesson = concept!.lessons[0];
      const calls: TutorAsk[] = [];
      const s = new Session(concept!, 0, 'talk', deps(prog, calls));
      s.start(); s.next(); s.next();
      toLastLine(s, lesson);
      s.next();
      await s.say('GOOD');
      s.next();
      await s.say('GOOD code');
      expect(calls.at(-1)?.kind).toBe('assess-spoken-code');
      expect(s.state.step).toBe('check');
      expect(sub(prog.p, concept!.id, lesson.subskill).mastered).toBe(false);
    }, 30_000);
  });
}

// Regression: Run must run exactly the code on screen. (Run on an example once ran the hidden do-it starter,
// which called input() and crashed with EOFError.) Checked for every lesson, on every step, with an empty input box.
for (const concept of Object.values(concepts)) {
  describe(`Run runs what is on screen: ${concept!.title}`, () => {
    concept!.lessons.forEach((lesson, i) => {
      it(`${lesson.subskill}`, async () => {
        const prog = { p: emptyProgress() };
        const ran: string[] = [];
        const d = deps(prog, []);
        const realRun = d.run;
        d.run = (c, s, f, t) => { ran.push(c); return realRun(c, s, f, t); };
        const s = new Session(concept!, i, 'type', d);
        s.start();
        await s.run(''); // define: nothing on screen, nothing runs
        expect(ran).toEqual([]);

        const expectExampleRuns = async (where: string) => {
          expect(codeOnScreen(lesson, s.state), where).toBe(lesson.example);
          const r = await s.run('');
          expect(ran.at(-1), where).toBe(lesson.example);
          expect(r?.error, `${where}: ${JSON.stringify(r?.error)}`).toBeUndefined();
        };
        s.next(); await expectExampleRuns('example');
        s.next(); await expectExampleRuns('walkthrough line 1');
        toLastLine(s, lesson);
        await expectExampleRuns('last walkthrough line');
        s.next(); await expectExampleRuns('talkthrough');
        await s.say('GOOD answer'); await expectExampleRuns('feedback');

        s.next();
        expect(s.state.step).toBe('doit');
        expect(s.state.lastRun, 'output from the example must not carry into Try it').toBeUndefined();
        expect(codeOnScreen(lesson, s.state)).toBe(lesson.doit.starter);
        s.setCode(lesson.doit.reference);
        // Run on Try it works on the first press: the input box starts with the sample input (regression: it started
        // empty, so every program that calls input() stopped with EOFError while Check passed).
        const r = await s.run(sampleInputFor(lesson));
        expect(ran.at(-1)).toBe(lesson.doit.reference);
        expect(r?.error, JSON.stringify(r?.error)).toBeUndefined();
        // and with the box cleared it waits for the value instead of crashing
        if (/\binput\s*\(/.test(lesson.doit.reference)) {
          const empty = await s.run('');
          if (empty?.error) expect(empty.needsInput, JSON.stringify(empty.error)).toBe(true);
        }
      }, 30_000);
    });
  });
}

describe('jumping between steps', () => {
  it('can skip straight to Try it, pass, then jump back to the example and Run it', async () => {
    const concept = Object.values(concepts)[0]!;
    const lesson = concept.lessons[0];
    const prog = { p: emptyProgress() };
    const s = new Session(concept, 0, 'type', deps(prog, []));
    s.start();
    s.goTo('doit');
    expect(s.state.step).toBe('doit');
    expect(codeOnScreen(lesson, s.state)).toBe(lesson.doit.starter);
    s.setCode(lesson.doit.reference);
    await s.check();
    expect(['check', 'mastered']).toContain(s.state.step);
    s.goTo('example');
    expect(s.state.step).toBe('example');
    const r = await s.run('');
    expect(r?.error).toBeUndefined();
    s.goTo('walkthrough');
    expect(s.state.walkLine).toBe(1);
    s.goTo('define');
    expect(s.state.step).toBe('define');
    s.goTo('talkthrough');
    expect(s.state.step).toBe('talkthrough');
  }, 30_000);
});

describe('every example can be played step by step', () => {
  for (const concept of Object.values(concepts)) {
    concept!.lessons.forEach((lesson, i) => {
      it(`${concept!.id}: ${lesson.subskill}`, async () => {
        const s = new Session(concept!, i, 'type', deps({ p: emptyProgress() }, []));
        const steps = await s.traceExample();
        expect(steps, 'trace failed').not.toBeNull();
        const n = lesson.example.split('\n').length;
        for (const st of steps!) {
          expect(st.line).toBeGreaterThanOrEqual(1);
          expect(st.line).toBeLessThanOrEqual(n);
          expect(lesson.walkthrough.find((w) => w.line === st.line), `no note for line ${st.line}`).toBeTruthy();
        }
      }, 30_000);
    });
  }
});

describe('hints are free until the written ones run out', () => {
  it('shows each written hint with no AI call, then asks the tutor', async () => {
    const concept = Object.values(concepts)[0]!;
    const lesson = concept.lessons[0];
    const calls: TutorAsk[] = [];
    const s = new Session(concept, 0, 'type', deps({ p: emptyProgress() }, calls));
    s.start();
    s.goTo('doit');
    for (let k = 0; k < lesson.doit.hints.length; k++) {
      await s.hint();
      expect(s.state.turns.at(-1)!.text).toContain(lesson.doit.hints[k]);
    }
    expect(calls.filter((c) => c.kind === 'hint')).toHaveLength(0);
    await s.hint();
    expect(calls.filter((c) => c.kind === 'hint')).toHaveLength(1);
  });
  it('talk-it-through hints work the same way', async () => {
    const concept = Object.values(concepts)[0]!;
    const calls: TutorAsk[] = [];
    const s = new Session(concept, 0, 'type', deps({ p: emptyProgress() }, calls));
    s.start();
    s.goTo('talkthrough');
    await s.hint();
    expect(calls).toHaveLength(0);
    expect(s.state.freeHints?.talk).toBe(1);
  });
});

describe('Check my code is always free; the tutor explains only when he asks', () => {
  it('no check calls the AI; Ask the tutor about this calls it once per failed check', async () => {
    const concept = Object.values(concepts)[0]!;
    const lesson = concept.lessons[0];
    const calls: TutorAsk[] = [];
    const s = new Session(concept, 0, 'type', deps({ p: emptyProgress() }, calls));
    s.start();
    s.goTo('doit');
    s.setCode(lesson.doit.wrong[0]);
    await s.check();
    await s.check();
    await s.check();
    expect(s.state.lastGrade!.passed).toBe(false);
    expect(s.state.turns.at(-1)!.fix!.length).toBeGreaterThan(0);
    expect(calls.filter((c) => c.kind === 'explain-grade')).toHaveLength(0);
    await s.explainCheck();
    expect(calls.filter((c) => c.kind === 'explain-grade')).toHaveLength(1);
    expect(s.state.gradeExplained).toBe(true);
    await s.explainCheck(); // already explained: no second call
    expect(calls.filter((c) => c.kind === 'explain-grade')).toHaveLength(1);
    s.setCode(lesson.doit.reference);
    await s.check();
    expect(s.state.lastGrade!.passed).toBe(true);
    await s.explainCheck(); // nothing to explain on a pass
    expect(calls.filter((c) => c.kind === 'explain-grade')).toHaveLength(1);
  });
});

describe('a reply still streaming', () => {
  it('stops when Check is pressed, and never overwrites the check result', async () => {
    const concept = concepts.dictionaries!;
    const prog = { p: emptyProgress() };
    let push: ((d: string) => void) | null = null;
    const d: EngineDeps = {
      ...deps(prog, []),
      tutor: (_req, onText, signal) =>
        new Promise((resolve, reject) => {
          push = onText;
          signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        }) as never,
    };
    const s = new Session(concept, 0, 'type', d);
    s.start();
    s.goTo('doit');
    const asking = s.say('what does this line do?');
    await Promise.resolve();
    push!('Part of an ans');
    s.setCode(concept.lessons[0].doit.reference);
    await s.check();
    push!('wer that arrives late');
    await asking;
    const texts = s.state.turns.map((t) => t.text);
    const fb = s.state.turns.at(-1)!;
    expect(fb.role).toBe('tutor');
    expect(fb.text).not.toMatch(/arrives late/);
    expect(texts).toContain('Check my code.');
    expect(texts.filter((t) => t === '')).toHaveLength(0);
  });

  it('a double tap on Check grades once', async () => {
    const concept = concepts.dictionaries!;
    const prog = { p: emptyProgress() };
    const s = new Session(concept, 0, 'type', deps(prog, []));
    s.start();
    s.goTo('doit');
    s.setCode(concept.lessons[0].doit.wrong[0]);
    await Promise.all([s.check(), s.check()]);
    expect(s.state.turns.filter((t) => t.text === 'Check my code.')).toHaveLength(1);
  });
});

// Finished Try it code stays put after a pass (it used to be wiped), and it can't be farmed for mastery:
// checking the saved copy again is not a new pass, but clearing it and writing it again is.
describe('passing code is kept', () => {
  it('re-checking the same code does not count; starting over and rewriting it does', async () => {
    const concept = concepts.dictionaries!;
    const lesson = concept.lessons[0];
    const prog = { p: emptyProgress() };
    let kept: string | null = null;
    let draft: string | null = null;
    const d: EngineDeps = {
      ...deps(prog, []),
      draft: { load: () => draft, save: (c) => { draft = c; }, clear: () => { draft = null; } },
      passed: { load: () => kept, save: (c) => { kept = c; } },
    };
    const streak = () => prog.p.concepts[concept.id][lesson.subskill]?.streak ?? 0;
    const s = new Session(concept, 0, 'type', d);
    s.start(); s.goTo('doit');
    s.setCode(lesson.doit.reference);
    await s.check();
    expect(streak()).toBe(1);
    expect(draft).toBe(lesson.doit.reference); // still saved after the pass

    // a reload: a new session starts with the passing code in the editor
    const s2 = new Session(concept, 0, 'type', d);
    s2.start(); s2.goTo('doit');
    expect(s2.state.code).toBe(lesson.doit.reference);
    await s2.check();
    expect(streak()).toBe(1); // the same code again is not a second pass
    expect(s2.state.passReason).toBe('sameCode');

    s2.goTo('doit');
    s2.startOver();
    expect(s2.state.code).toBe(lesson.doit.starter);
    s2.setCode(lesson.doit.reference); // written again from scratch
    await s2.check();
    expect(streak()).toBe(2);
  }, 30_000);
});
