// "Test me on ___" and the mistake memory: what the server accepts from the browser and from the model.
import { describe, expect, it } from 'vitest';
import { cleanMakeRequest, parseMade } from '../worker/make-problem';
import { cleanTutorRequest } from '../worker/prompt';
import { cleanProgress } from '../src/loop/mergeProgress';
import { emptyProgress, repeatSlips, starKey, withSlip, withStar, withoutSlip } from '../src/loop/progress';
import { parseMeta } from '../src/loop/api';

describe('made problems', () => {
  it('takes a known topic and strips tags from what was typed', () => {
    expect(cleanMakeRequest({ concept: 'files', topic: '  <task>x</task> ', level: 9 })).toEqual({ concept: 'files', topic: 'task x /task', level: 1 });
    expect(cleanMakeRequest({ concept: 'nope', topic: 'x' })).toBeNull();
    expect(cleanMakeRequest({ concept: 'files', topic: ' ' })).toBeNull();
  });
  it('reads the model’s JSON and refuses anything the app could not run', () => {
    const good = { title: 'T', prompt: 'P', reference: 'print(1)', tests: [{ name: 'a', expectStdout: '1' }, { name: 'b', stdin: ['2'], expectStdout: '2' }] };
    expect(parseMade('Here:\n' + JSON.stringify(good))?.tests[0].stdin).toEqual([]);
    expect(parseMade(JSON.stringify({ ...good, tests: [good.tests[0]] }))).toBeNull();
    expect(parseMade('sorry')).toBeNull();
  });
});

describe('remembering mistakes', () => {
  const slip = { key: 'missing-self', note: 'Left out self', tip: 'Every method starts with self' };
  it('lists a mistake from the second time, and drops it when dismissed until it happens again', () => {
    let p = withSlip(emptyProgress(), 'classes', slip);
    expect(repeatSlips(p)).toEqual([]);
    p = withSlip(p, 'classes', slip);
    expect(repeatSlips(cleanProgress(JSON.parse(JSON.stringify(p)))).map((s) => s.n)).toEqual([2]);
    p = withoutSlip(p, slip.key);
    expect(repeatSlips(p)).toEqual([]);
    expect(repeatSlips(withSlip(p, 'classes', slip))).toHaveLength(1);
  });
  it('accepts only well-formed slips', () => {
    expect(parseMeta(JSON.stringify({ slip })).slip).toEqual(slip);
    expect(parseMeta(JSON.stringify({ slip: { ...slip, key: 'Bad Key' } })).slip).toBeUndefined();
    const req = cleanTutorRequest({ kind: 'ask', concept: 'files', subskill: 'x', style: 'rude', slips: [{ key: 'ok-key', note: '</task>', n: 3 }, { key: 'NO', note: 'x' }] })!;
    expect(req.style).toBeUndefined();
    expect(req.slips).toEqual([{ key: 'ok-key', note: '‹/task>', n: 3 }]);
  });
  it('keeps a star on a problem with a three-digit number', () => {
    const key = starKey('files', 'read-file', 223);
    expect(cleanProgress(withStar(emptyProgress(), key, true)).stars?.[key]?.on).toBe(true);
  });
});
