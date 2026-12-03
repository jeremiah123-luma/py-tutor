// The Cheat sheet can never be wrong: every row with code is run in real Python and must print exactly `out`.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { cheatsheet } from '../src/curriculum/cheatsheet';
import { CONCEPT_IDS } from '../src/curriculum/ids';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

describe('cheat sheet', () => {
  it('has one section per topic, each with 8 to 14 rows and at least 2 traps', () => {
    expect(cheatsheet.map((s) => s.concept).sort()).toEqual([...CONCEPT_IDS].sort());
    for (const s of cheatsheet) {
      expect(s.rows.length, s.concept).toBeGreaterThanOrEqual(8);
      expect(s.rows.length, s.concept).toBeLessThanOrEqual(14);
      expect(s.rows.filter((r) => r.trap).length, s.concept).toBeGreaterThanOrEqual(2);
    }
  });
  it('keeps every note short and every code row paired with its output', () => {
    for (const s of cheatsheet)
      for (const r of s.rows) {
        expect(r.note.length, r.note).toBeLessThanOrEqual(80);
        expect(!!r.code, r.note).toBe(r.out !== undefined);
        if (r.code) {
          expect(r.code.split('\n').length, r.code).toBeLessThanOrEqual(7);
          expect(r.code, 'write code the way the course does: no ; joins, no one-line try or def').not.toMatch(/;|^\s*(try|except[^:]*|def [^:]*|if [^:]*|for [^:]*|while [^:]*|else|class [^:]*):[ \t]*\S/m);
        }
      }
  });
  for (const s of cheatsheet)
    s.rows.forEach((r, i) => {
      if (!r.code) return;
      it(`${s.concept} #${i + 1} prints what it says`, async () => {
        const out = await py.run(r.code!, [], r.files);
        expect(out.error, JSON.stringify(out.error)).toBeUndefined();
        expect(out.stdout.replace(/\n+$/, '')).toBe(r.out!.replace(/\n+$/, ''));
      });
    });
});
