// What a tester trying to break the app found, kept from coming back.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { PyRunner, PythonNotLoaded, notLoaded, type WorkerLike } from '../src/runtime/runner';

/** A worker whose download fails the first `bad` times. */
function flaky(bad: number) {
  let made = 0;
  const r = new PyRunner(
    () => {
      const fails = made++ < bad;
      const w: WorkerLike = {
        onmessage: null,
        terminate: () => undefined,
        postMessage: (m) => {
          const { id } = m as { id: number };
          setTimeout(() => w.onmessage?.({ data: { type: 'result', id, result: { stdout: 'hi\n', stderr: '', files: {}, ms: 1, timedOut: false } } }));
        },
      };
      setTimeout(() => w.onmessage?.({ data: fails ? { type: 'fatal', message: 'offline' } : { type: 'ready' } }));
      return w;
    },
    1000,
    [5, 5],
  );
  return r;
}

describe('Python that does not download', () => {
  it('is tried again by itself', async () => {
    const r = await flaky(2).run('print("hi")');
    expect(r.stdout).toBe('hi\n');
  });
  it('says so instead of waiting forever, and works on a later run', async () => {
    const py = flaky(6); // two at the start, then two on each of two more tries
    const r = await py.run('print("hi")');
    expect(notLoaded(r)).toBe(true);
    expect(r.error?.friendly).toMatch(/connection/);
    expect((await py.run('print("hi")')).stdout).toBe('hi\n');
  });
  it('never marks code wrong for it', async () => {
    await expect(flaky(99).grade('print(1)', [{ name: 'a', expectStdout: '1' }])).rejects.toBeInstanceOf(PythonNotLoaded);
  });
});

describe('programs that go wrong', () => {
  let py: PyRunner;
  beforeAll(async () => {
    py = nodeRunner(1500);
    await py.whenReady();
  }, 60_000);
  afterAll(() => py.dispose());

  it('a program that changes print does not break the next one', async () => {
    await py.run('import builtins\nbuiltins.print = lambda *a: None\nbuiltins.extra = 1');
    expect((await py.run('print("ok")')).stdout).toBe('ok\n');
    expect((await py.run('print(extra)')).error?.type).toBe('NameError');
    expect((await py.run('print(input())', ['typed'])).stdout).toBe('typed\n');
  });
  it('endless recursion and mixed tabs get plain words', async () => {
    expect((await py.run('def f():\n    return f()\nf()')).error?.friendly).toMatch(/calling itself/);
    expect((await py.run('if True:\n        x = 1\n\tprint(x)')).error?.friendly).toMatch(/tabs/);
  });
  it('a loop that never ends still shows what it printed first', async () => {
    const r = await py.run('n = 0\nwhile True:\n    print("line", n)\n    n += 1');
    expect(r.timedOut).toBe(true);
    expect(r.stdout.startsWith('line 0\nline 1\n')).toBe(true);
    expect(r.stdout.length).toBeLessThanOrEqual(3000);
    expect((await py.run('print("next")')).stdout).toBe('next\n');
  }, 20_000);
});
