import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

describe('runtime', () => {
  it('runs dictionary code', async () => {
    const r = await py.run('d={"a":1}; d["b"]=2; print(d)');
    expect(r.stdout).toBe("{'a': 1, 'b': 2}\n");
    expect(r.error).toBeUndefined();
  });

  it('feeds input() from the given lines (prompt printed, input not echoed)', async () => {
    const r = await py.run('name = input("Name: ")\nprint("Hi", name)', ['Jeremy']);
    expect(r.stdout).toBe('Name: Hi Jeremy\n');
  });

  it('reports running out of input kindly', async () => {
    const r = await py.run('a = input()\nb = input()', ['1']);
    expect(r.error?.type).toBe('EOFError');
    expect(r.error?.line).toBe(2);
  });

  it('says it is waiting for input (not just crashed) when input() has nothing to read', async () => {
    const r = await py.run('name = input("Name: ")\nprint("Hi", name)', []);
    expect(r.needsInput).toBe(true);
    expect(r.stdout).toBe('Name: ');
    // an EOFError the program raises on its own is a plain error
    expect((await py.run('raise EOFError("x")', [])).needsInput).toBeUndefined();
    // typing the value and running again finishes it
    const again = await py.run('name = input("Name: ")\nprint("Hi", name)', ['Jeremy']);
    expect(again.needsInput).toBeUndefined();
    expect(again.stdout).toBe('Name: Hi Jeremy\n');
  });

  it('reads seeded files and writes new ones', async () => {
    const code = 'with open("grades.txt") as f:\n    total = sum(int(x) for x in f.read().split())\nwith open("out.txt","w") as f:\n    f.write(str(total))';
    const r = await py.run(code, [], { 'grades.txt': '90 80\n70' });
    expect(r.error).toBeUndefined();
    expect(r.files['out.txt']).toBe('240');
  });

  it('does not leak files between runs', async () => {
    await py.run('open("leak.txt","w").write("x")');
    const r = await py.run('import os\nprint(os.path.exists("leak.txt"))');
    expect(r.stdout).toBe('False\n');
  });

  it('says in plain words what a beginner got wrong', async () => {
    const cases: [string, RegExp][] = [
      ['pet = "Milo', /Line 1 opens a quote and never closes it/],
      ['Print("hi")', /write print, not Print/],
      ['pet = Milo', /put quotes around it/],
      ['print("hi"', /Line 1 opens a \( and never closes it. Add the matching \)/],
      ['a = 1\n  b = 2', /Line 2 starts with extra spaces/],
      ['pet = \u201cMilo\u201d', /curly quotes/],
      ['# make pet here pet = "Milo"\nprint(pet)', /Line 1 starts its code after a #/],
      ['total = 3\nprint(Total)', /You made total, but this line says Total/],
      ['total = 3\nprint(totl)', /Did you mean total\?/],
      ['x = 1\nif x == 1\n    print(x)', /Line 2 needs a colon/],
      ['x = 1\nif x == 1:\nprint(x)', /Line 3 belongs inside/],
      ['x = 1\nif x = 1:\n    print(x)', /use ==/],
      ['3 = x', /name goes on the left/],
      ['print("a" "b" 3)', /side by side|bracket|quote/],
    ];
    for (const [code, says] of cases) expect((await py.run(code)).error?.friendly, code).toMatch(says);
    // Check says the same thing as Run
    const g = await py.grade('pet = "Milo', [{ name: 't', expectStdout: 'x' }]);
    expect(g.results[0].friendly).toMatch(/never closes it/);
  });

  it('counts any working code in a test, and still keeps a lesson to what it teaches', async () => {
    const code = 'print(sum([x * 2 for x in (1, 2)]))', tests = [{ name: 't', expectStdout: '6' }];
    expect((await py.grade(code, tests, ['*'])).passed).toBe(true);
    expect((await py.grade(code, tests, [])).passed).toBe(false);
  });

  it('a test that runs out of input never points at an input box', async () => {
    const r = await py.grade('a = input()\nb = input()\nprint(a)', [{ name: 't', stdin: ['1'], expectStdout: '1' }], []);
    expect(r.results[0]!.friendly).toMatch(/^Line 2 asked for input\(\), but/);
    expect(r.results[0]!.friendly).not.toContain('box');
  });

  it('shows a function’s own variables while it runs', async () => {
    const r = await py.run('def tip(bill):\n    t = bill * 2\n    return t\nx = tip(5)\nprint(x)', [], {}, true);
    const at = r.steps!.find((s) => s.line === 3)!;
    expect(Object.fromEntries(at.vars)).toMatchObject({ bill: '5', t: '10' });
    expect(Object.fromEntries(r.steps!.at(-1)!.vars)).toEqual({ x: '10' });
  });

  it('explains a KeyError on the right line', async () => {
    const r = await py.run('d = {}\nprint(d["missing"])');
    expect(r.error).toMatchObject({ type: 'KeyError', line: 2 });
    expect(r.error?.friendly).toMatch(/get\(\)/);
  });

  it('stops an infinite loop and keeps working after', async () => {
    const t0 = Date.now();
    const r = await py.run('while True:\n    pass');
    expect(r.timedOut).toBe(true);
    expect(Date.now() - t0).toBeLessThan(3500);
    const r2 = await py.run('print(2 + 2)');
    expect(r2.stdout).toBe('4\n');
  }, 20_000);
});

describe('grader', () => {
  const tests = [
    { name: 'counts words', stdin: ['a b a'], expectStdout: "{'a': 2, 'b': 1}" },
    { name: 'empty line', stdin: [''], expectStdout: '{}', hidden: true },
  ];
  const good = 'words = input().split()\ncounts = {}\nfor w in words:\n    if w in counts:\n        counts[w] += 1\n    else:\n        counts[w] = 1\nprint(counts)';

  it('passes a correct solution', async () => {
    const g = await py.grade(good, tests);
    expect(g.passed).toBe(true);
  });

  it('fails a wrong one with expected vs got', async () => {
    const g = await py.grade('print({})', tests);
    expect(g.passed).toBe(false);
    expect(g.results[0]).toMatchObject({ passed: false, got: '{}\n' });
  });

  it('flags constructs the lessons have not taught', async () => {
    const g = await py.grade('words = input().split()\nprint({w: words.count(w) for w in words})', tests);
    expect(g.bannedUsed).toContain('dict comprehension');
    expect(g.passed).toBe(false);
  });

  it('supports call checks for classes', async () => {
    const code = 'class Dog:\n    def __init__(self, name):\n        self.name = name\n    def speak(self):\n        return self.name + " says woof"';
    const g = await py.grade(code, [{ name: 'speak', check: 'assert Dog("Rex").speak() == "Rex says woof", "speak() should return the name + says woof"' }]);
    expect(g.passed).toBe(true);
    const bad = await py.grade(code.replace('" says woof"', '" woof"'), [{ name: 'speak', check: 'assert Dog("Rex").speak() == "Rex says woof", "speak() should return the name + says woof"' }]);
    expect(bad.results[0].error).toMatch(/says woof/);
  });

  it('fails only the runaway test', async () => {
    const code = 'n = int(input())\nwhile n != 0:\n    n -= 2\nprint("done")';
    const g = await py.grade(code, [
      { name: 'even', stdin: ['4'], expectStdout: 'done' },
      { name: 'odd', stdin: ['3'], expectStdout: 'done' },
    ]);
    expect(g.results.map((r) => r.passed)).toEqual([true, false]);
  }, 20_000);

  it('checks files the program writes', async () => {
    const g = await py.grade('with open("o.txt","w") as f:\n    f.write("hi\\n")', [{ name: 'writes', expectFiles: { 'o.txt': 'hi' } }]);
    expect(g.passed).toBe(true);
  });
});

describe('step-through trace', () => {
  it('records each executed line with the variables and output after it', async () => {
    const r = await py.run('x = 1\ny = x + 1\nprint(y)\n', [], undefined, true);
    expect(r.steps?.map((s) => s.line)).toEqual([1, 2, 3]);
    expect(r.steps?.[1].vars).toEqual([['x', '1'], ['y', '2']]);
    expect(r.steps?.[2].out).toBe('2\n');
  });
  it('follows into methods and shows objects by their attributes', async () => {
    const code = 'class Time:\n    def __init__(self):\n        self.hours = 0\n\nt = Time()\nt.hours = 7\n';
    const r = await py.run(code, [], undefined, true);
    const lines = r.steps!.map((s) => s.line);
    expect(lines).toContain(3); // inside __init__
    expect(r.steps!.at(-1)!.vars).toContainEqual(['t', 'Time object: hours=7']);
  });
  it('is off unless asked for', async () => {
    const r = await py.run('x = 1\n');
    expect(r.steps).toBeUndefined();
  });
});
