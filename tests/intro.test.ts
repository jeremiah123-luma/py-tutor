import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AT } from '../src/intro/film';
import { concepts } from '../src/curriculum';

const lessons = Object.values(concepts).reduce((n, c) => n + c.lessons.length, 0);
const score = readFileSync('scripts/intro/score.py', 'utf8');
describe('the intro', () => {
  it('the picture and the sound are cut to the same times', () => {
    const cues = Object.fromEntries([...score.match(/^A=dict\((.*)\)$/m)![1]!.matchAll(/(\w+)=([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));
    expect(Object.keys(cues).length).toBeGreaterThan(10);
    for (const [k, v] of Object.entries(cues)) expect([k, AT[k as keyof typeof AT]]).toEqual([k, v]);
  });
  it('says how many lessons there really are', () => {
    expect(readFileSync('src/intro/film.ts', 'utf8')).toContain(`${lessons} short lessons, one path.`);
    expect(readFileSync('src/ui/Intro.tsx', 'utf8')).toContain(`${lessons} short lessons on one path.`);
  });
  it('has its sound and both filmed shots', () => {
    for (const f of ['intro.mp3', 'desk-wide.mp4', 'desk-tall.mp4', 'desk-wide.jpg', 'desk-tall.jpg']) expect([f, existsSync(`public/intro/${f}`)]).toEqual([f, true]);
  });
});
