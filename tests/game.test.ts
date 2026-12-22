import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { conceptOrder } from '../src/curriculum';
import { seeded, VERSIONS } from '../src/moments/game';

function play(n: number, answers: string[], dir = mkdtempSync(join(tmpdir(), 'game-'))) {
  const v = VERSIONS[n - 1]!;
  for (const [f, s] of Object.entries(v.files ?? {})) writeFileSync(join(dir, f), s, { flag: 'a+' });
  const r = spawnSync('python3', ['-I', '-c', seeded(v.code, 5)], { cwd: dir, input: answers.join('\n') + '\n', encoding: 'utf8' });
  return { out: r.stdout, err: r.stderr, dir };
}
const all = (top: number) => Array.from({ length: top }, (_, i) => String(i + 1));

describe('the game that grows', () => {
  it('covers every unit once, in teaching order', () => expect(VERSIONS.flatMap((v) => v.units)).toEqual(conceptOrder));
  it('1.0 takes one guess', () => {
    expect(play(1, ['Jojo', '7']).out).toContain('Right? True');
    expect(play(1, ['Jojo', '3']).out).toContain('Right? False');
  });
  it.each([2, 3])('%s.0 can be won and lost', (n) => {
    const lost = play(n, ['jojo', '1', '1', '1', '1', '1', '1']);
    const secret = lost.out.match(/It was (\d+)/)?.[1];
    expect(lost.err).toBe('');
    expect(secret).toBeTruthy();
    expect(play(n, ['jojo', secret!]).out).toMatch(/Got it in 1, jojo!/i);
  });
  it('3.0 survives a word', () => expect(play(3, ['jojo', 'seven', '1', '1', '1', '1', '1']).out).toContain('not a number'));
  it('4.0 keeps the best score in its file', () => {
    const a = play(4, ['jojo', 'x', ...all(100)]);
    expect(a.err).toBe('');
    expect(a.out).toContain('new best');
    expect(Number(readFileSync(join(a.dir, 'best.txt'), 'utf8'))).toBeLessThan(99);
  });
  it('5.0 never crashes and keeps a scoreboard for everyone', () => {
    const a = play(5, ['jojo', 'x', '', ...all(100)]);
    const b = play(5, ['maya', ...all(100)], a.dir);
    expect(a.err + b.err).toBe('');
    expect(a.out).toContain('First game ever!');
    expect(b.out).toMatch(/Jojo \d+\nMaya \d+/);
  });
});
