// The admin's Source panel: every question a student can meet has a source, its file and line really are where the
// question is, and every hand-written tag points at a real question.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script, no types
import { linesJson } from '../scripts/question-lines.mjs';
import { CONCEPT_IDS } from '../src/curriculum/ids';
import { concepts } from '../src/curriculum';
import { quizzes } from '../src/curriculum/quiz';
import { moreProblems } from '../src/curriculum/more';
import { drill } from '../src/curriculum/drill';
import { examProblems } from '../src/curriculum/exam-problems';
import { finalSets } from '../src/curriculum/final-practice';
import { TAGGED_IDS, questionSources, sourceOf } from '../worker/question-sources';

function allQuestionIds(): string[] {
  const ids: string[] = [];
  for (const c of CONCEPT_IDS) {
    for (const l of concepts[c]?.lessons ?? []) {
      ids.push(l.talkthrough.id, l.doit.id, ...(moreProblems[l.doit.id] ?? []).map((p) => p.id), ...(quizzes[c]?.[l.subskill] ?? []).map((q) => q.id));
    }
  }
  ids.push(...drill.map((q) => q.id), ...examProblems.map((p) => p.id));
  for (const s of finalSets) ids.push(...s.short.map((q) => q.id), ...s.coding.map((p) => p.id));
  return ids;
}

describe('question sources', () => {
  it('worker/question-lines.json is up to date (run: node scripts/question-lines.mjs)', () => {
    expect(readFileSync(new URL('../worker/question-lines.json', import.meta.url), 'utf8')).toBe(linesJson());
  });

  it('every question has a source whose file and line hold that question', () => {
    const ids = allQuestionIds();
    expect(ids.length).toBeGreaterThan(900);
    const files = new Map<string, string[]>();
    for (const id of ids) {
      const s = sourceOf(id);
      expect(s, id).toBeDefined();
      expect(s!.place.length, id).toBeGreaterThan(1);
      expect(s!.origins.length, id).toBeGreaterThan(0);
      if (!files.has(s!.file)) files.set(s!.file, readFileSync(new URL(`../${s!.file}`, import.meta.url), 'utf8').split('\n'));
      expect(files.get(s!.file)![s!.line - 1], id).toMatch(new RegExp(`id:\\s*['"]${id.replace(/[-]/g, '\\-')}['"]`));
    }
    // nothing extra: the index is exactly the questions a student can meet
    expect(questionSources().size).toBe(new Set(ids).size);
  });

  it('every hand-written tag points at a real question', () => {
    const ids = new Set(allQuestionIds());
    for (const id of TAGGED_IDS) expect(ids.has(id), id).toBe(true);
  });

  it('only questions in Final practice are called twins of her questions', () => {
    const finalIds = new Set(finalSets.flatMap((s) => [...s.short, ...s.coding].map((q) => q.id)));
    for (const s of questionSources().values()) {
      if (s.origins.some((o) => o.kind === 'twin')) expect(finalIds.has(s.id), s.id).toBe(true);
    }
  });

  it('a question is either written for py-tutor or names what it came from, never both silent', () => {
    for (const s of questionSources().values()) {
      const kinds = new Set(s.origins.map((o) => o.kind));
      expect(kinds.has('written') || kinds.has('exact') || kinds.has('twin') || kinds.has('skill') || kinds.has('idea'), s.id).toBe(true);
    }
  });
});
