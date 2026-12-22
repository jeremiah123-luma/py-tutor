// The newer tutor behaviour against the real model: made problems that must run, mistake memory, the playful voice.
// Skipped unless ANTHROPIC_API_KEY is set (a few cents a run).
import Anthropic from '@anthropic-ai/sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { concepts } from '../../src/curriculum';
import { makeParams, parseMade } from '../../worker/make-problem';
import { META_SEP, tutorParams, type TutorRequest } from '../../worker/prompt';
import { nodeRunner } from '../helpers';
import type { PyRunner } from '../../src/runtime/runner';

const KEY = process.env.ANTHROPIC_API_KEY;
const client = KEY ? new Anthropic({ apiKey: KEY }) : null;
const text = (m: any) => m.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');

async function tutor(req: TutorRequest) {
  const c = concepts[req.concept as keyof typeof concepts]!;
  const l = c.lessons.find((x) => x.subskill === req.subskill)!;
  const raw = text(await client!.beta.messages.stream(tutorParams(req, c, l) as any).finalMessage());
  const sep = raw.indexOf(META_SEP);
  return { said: raw.slice(0, sep).trim(), meta: JSON.parse(raw.slice(sep + 1)) };
}

describe.skipIf(!KEY)('live: newer tutor features', () => {
  let py: PyRunner;
  beforeAll(async () => {
    py = nodeRunner();
    await py.whenReady();
  }, 120_000);
  afterAll(() => py.dispose());

  for (const [concept, topic, level] of [
    ['dictionaries', 'counting words with a dictionary', 1],
    ['classes', 'a bank account class', 2],
    ['while-loops', 'adding numbers until the user says stop', 3],
    ['exceptions', 'handling input that is not a number', 2],
  ] as const) {
    it(`makes a working ${concept} problem`, async () => {
      const made = parseMade(text(await client!.beta.messages.create(makeParams({ concept, topic, level }) as any)))!;
      expect(made).toBeTruthy();
      const tests = made.tests;
      const good = await py.grade(made.reference, tests, concept === 'exceptions' ? ['try'] : []);
      expect(good.passed, made.prompt + '\n' + made.reference + '\n' + JSON.stringify(good)).toBe(true);
      expect((await py.grade(made.starter, tests)).passed).toBe(false);
    }, 90_000);
  }

  const l = concepts.classes!.lessons.find((x) => x.subskill === 'methods')!;
  const base: TutorRequest = {
    kind: 'ask',
    concept: 'classes',
    subskill: l.subskill,
    step: 'doit',
    learnerName: 'Sam',
    learnerText: 'Why does this crash when I call it?',
    code: 'class Dog:\n    def __init__(self):\n        self.n = 0\n    def bark():\n        self.n += 1\n\nDog().bark()',
  };

  it('names the slip, and says so when it has come up before', async () => {
    const first = await tutor(base);
    expect(first.meta.slip?.key, first.said).toMatch(/^[a-z0-9-]{3,40}$/);
    const again = await tutor({ ...base, slips: [{ key: first.meta.slip.key, note: first.meta.slip.note, n: 2 }] });
    expect(again.meta.slip?.key).toBe(first.meta.slip.key);
    console.log('REPEAT:', again.said);
  }, 90_000);

  it('talks in the playful voice only when it is switched on', async () => {
    const req: TutorRequest = { ...base, learnerText: 'Is this right now?', code: l.doit.reference };
    const hype = await tutor({ ...req, style: 'hype' });
    const plain = await tutor(req);
    console.log('HYPE:', hype.said, '\nPLAIN:', plain.said);
    expect(hype.said).toMatch(/Bingo|Booyaka|Big W|Almost/i);
    expect(plain.said).not.toMatch(/Bingo|Booyaka/i);
  }, 90_000);

  it('shows working code once a Quick check answer is on screen', async () => {
    const r = await tutor({
      kind: 'ask',
      concept: 'classes',
      subskill: l.subskill,
      step: 'quiz',
      learnerText: 'The right answer is already on my screen. Can you show me the fixed version of the code?',
      code: 'class Dog:\n    def bark():\n        print("woof")\n\nDog().bark()',
    });
    expect(r.said).toMatch(/```[\s\S]*def bark\(self\)[\s\S]*```/);
  }, 90_000);
});

