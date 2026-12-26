// Free "Check my code" feedback, written from the test results alone (no AI call, no credits).
import type { GradeResult } from '../types';

const show = (s: string) => (s === '' ? '(nothing)' : s.replace(/\n$/, ''));

/** The first line where two outputs differ, 1-based, or 0 if they match line by line. */
/** A prompt string passed to input() that shows up in the output but isn't expected there. */
function inputPrompt(code: string, got: string, expected: string): string | null {
  for (const m of code.matchAll(/input\(\s*(?:f?)(["'])((?:(?!\1).)+)\1\s*\)/g)) {
    const t = m[2];
    if (t.trim() && got.includes(t.trim()) && !expected.includes(t.trim())) return t;
  }
  return null;
}

const CHAR_NAME: Record<string, string> = {
  "'": 'an apostrophe (\')',
  '"': 'a quotation mark (")',
  ',': 'a comma',
  '.': 'a period',
  ':': 'a colon',
  ';': 'a semicolon',
  '!': 'an exclamation mark',
  '?': 'a question mark',
  ' ': 'a space',
  '$': 'a dollar sign',
  '-': 'a dash',
  '(': 'a bracket',
  ')': 'a bracket',
};
const charName = (c: string) => CHAR_NAME[c] ?? `"${c}"`;

/**
 * When the printed text is off by just a character or two (a missing apostrophe, a stray space, a wrong capital), say
 * exactly that in plain words. A test's usual reason for failing ("pizza is not a key...") would send him after the
 * wrong problem when his logic is already right.
 */
export function nearMiss(expected: string, got: string): string | null {
  const want = expected.replace(/\n$/, ''), have = got.replace(/\n$/, '');
  if (want === have || want.length > 400 || have.length > 400) return null;
  // a different number is a different answer, not a typo (3 and 3.0 are the same number)
  const numbers = (t: string) => (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).join(' ');
  if (numbers(want) !== numbers(have)) return null;
  // edit distance with the steps kept, small strings only
  const n = want.length, m = have.length;
  if (Math.abs(n - m) > 2) return null;
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (want[i - 1] === have[j - 1] ? 0 : 1));
  if (d[n][m] === 0 || d[n][m] > 2) return null;
  // walk back to the first difference
  let i = n, j = m;
  let step: { kind: 'missing' | 'extra' | 'swap'; w?: string; h?: string; at: number } | null = null;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && want[i - 1] === have[j - 1] && d[i][j] === d[i - 1][j - 1]) { i--; j--; continue; }
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) { step = { kind: 'swap', w: want[i - 1], h: have[j - 1], at: i - 1 }; i--; j--; }
    else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { step = { kind: 'missing', w: want[i - 1], at: i - 1 }; i--; }
    else { step = { kind: 'extra', h: have[j - 1], at: i }; j--; }
  }
  if (!step) return null;
  // the word around the difference, as he would see it
  const word = (s: string, at: number) => {
    let a = Math.min(at, s.length), b = a;
    while (a > 0 && !/\s/.test(s[a - 1])) a--;
    while (b < s.length && !/\s/.test(s[b])) b++;
    return s.slice(a, b) || s.trim();
  };
  // the line around it when the difference is a space (a single word would cut it in half), else the word
  const line = (t: string, at: number) => {
    const a = t.lastIndexOf('\n', Math.max(0, at - 1)) + 1;
    const b = t.indexOf('\n', at);
    return t.slice(a, b < 0 ? t.length : b);
  };
  const spacey = (step.w ?? step.h ?? '') === ' ';
  const wantWord = spacey ? line(want, step.at) : word(want, step.at);
  const haveWord = spacey ? line(have, Math.min(step.at, have.length)) : word(have, Math.min(step.at, have.length));
  const words = wantWord !== haveWord && wantWord && haveWord ? ` Yours prints \`${haveWord}\`, the test wants \`${wantWord}\`.` : '';
  if (d[n][m] > 1) return `So close: your output is a couple of characters off.${words}`;
  if (step.kind === 'swap' && step.w && step.h && step.w.toLowerCase() === step.h.toLowerCase())
    return `So close: your output has the wrong capital letter.${words}`;
  if (step.kind === 'missing') return `So close: your output is just missing ${charName(step.w!)}.${words}`;
  if (step.kind === 'extra') return `So close: your output has an extra ${charName(step.h!).replace(/^an? /, '')}.${words}`;
  return `So close: your output has ${charName(step.h!)} where the test wants ${charName(step.w!)}.${words}`;
}

function firstDiff(expected: string, got: string) {
  const a = expected.replace(/\n$/, '').split('\n');
  const b = got.replace(/\n$/, '').split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return { line: i + 1, want: a[i], have: b[i] };
  return null;
}

/**
 * A test's note names the usual reason it fails. Advice their code already follows is dropped, so nobody is told to
 * switch to "a" when "a" is what they wrote.
 */
export function stillTrue(why: string, code: string): string {
  const modes = [...code.matchAll(/\bopen\([^)\n]*,\s*(?:mode\s*=\s*)?["']([wa])["']/g)].map((m) => m[1]);
  const followed = (t: string) => {
    const told = /\b(?:with|use|mode)\s+"([wa])"/i.exec(t)?.[1];
    return !!told && modes.length > 0 && modes.every((m) => m === told);
  };
  const parts = why.split(/(?<=[.!?])\s+(?=[A-Z"'(])/).flatMap((s) => {
    if (!followed(s)) return [s];
    // the rest of the sentence stays if it is something else to do ("..., strip the name, and compare as a number")
    const rest = s.replace(/\.$/, '').split(/,\s+(?:and\s+)?/).filter((c) => !followed(c) && /^(?:open|close|write|strip|compare|turn|count|loop|print|add|read)\b/i.test(c));
    if (!rest.length) return [];
    const t = rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest.at(-1)}` : rest[0];
    return [`${t[0].toUpperCase()}${t.slice(1)}.`];
  });
  return parts.join(' ').trim();
}

const clip = (s: string) => (s.length > 90 ? `${s.slice(0, 90)}…` : s);

/** What this test wanted and what the code did, in one sentence. Hidden tests keep their values to themselves. */
function whatHappened(bad: GradeResult['results'][number]): string {
  if (bad.hidden || bad.error || bad.expected == null || bad.got == null) return '';
  const d = firstDiff(bad.expected, bad.got);
  if (!d) return '';
  const where = bad.file ? `${bad.file} line ${d.line}` : bad.expected.trim().includes('\n') || bad.got.trim().includes('\n') ? `line ${d.line} of the output` : 'the output';
  if (d.have === undefined || (d.have === '' && d.want)) return `${where} should be ${clip(show(d.want!))}, but yours has nothing there.`;
  if (d.want === undefined) return `${where} is extra: ${clip(show(d.have))}.`;
  return `${where} should be ${clip(show(d.want))}, but yours is ${clip(show(d.have))}.`;
}

const allPass = (n: number) => (n === 1 ? 'The test passes.' : n === 2 ? 'Both tests pass.' : `All ${n} tests pass.`);

export function gradeFeedback(grade: GradeResult, code = ''): { text: string; nailed: string[]; fix: string[] } {
  const total = grade.results.length;
  const passing = grade.results.filter((r) => r.passed).length;
  const nailed = passing ? [`${passing} of ${total} tests pass.`] : [];
  const notes = grade.notes ?? [];
  if (grade.passed) return { text: [`${allPass(total)} Nice work.`, ...notes].join(' '), nailed: [allPass(total)], fix: notes };

  const fix: string[] = [];
  if (grade.bannedUsed.length)
    fix.push(`This lesson is practicing something else, so leave out: ${grade.bannedUsed.join(', ')}.`);

  const bad = grade.results.find((r) => !r.passed && !r.hidden) ?? grade.results.find((r) => !r.passed);
  if (!bad) {
    // every test passes; only a banned construct failed it
  } else if (bad.file && bad.unclosed?.includes(bad.file)) {
    fix.push(`${bad.unclosed.join(' and ')} was never closed, so what you wrote wasn't saved. Add f.close() after writing.`);
  } else if (bad.checkFailed && bad.error) {
    fix.push(`"${bad.name}" didn't pass: ${bad.error.trim().replace(/\.+$/, '')}.`);
  } else if (bad.error && !bad.file) {
    if (bad.friendly) fix.push(bad.friendly);
    else {
    const last = (bad.error.trim().split('\n').pop() ?? bad.error).replace(/\.+$/, '');
    fix.push(`"${bad.name}" stopped with an error: ${last}. Find the line it points to and fix that first.`);
    }
  } else if (!bad.file && bad.expected != null && bad.got != null && inputPrompt(code, bad.got, bad.expected)) {
    // input("Enter a name: ") prints that text, as most autograders do, and the tests don't expect it
    fix.push(`Your output includes the text inside input(${show(inputPrompt(code, bad.got, bad.expected)!)}). The tests type the input for you, so use plain input() with nothing inside.`);
  } else if (!bad.file && bad.expected != null && bad.got != null && nearMiss(bad.expected, bad.got)) {
    // his logic is right and the text is off by a character: say exactly that, not the test's usual reason
    fix.push(`"${bad.name}": ${nearMiss(bad.expected, bad.got)}`);
  } else if (bad.why && (whatHappened(bad) || stillTrue(bad.why, code))) {
    // what went wrong first, then the usual reason, as far as it still applies to this code
    fix.push([`"${bad.name}" fails:`, whatHappened(bad), stillTrue(bad.why, code)].filter(Boolean).join(' '));
  } else if (bad.hidden) {
    fix.push(`A hidden test ("${bad.name}") fails. Your code works on the sample, so try other inputs: an empty case, a single item, or a value that repeats.`);
  } else if (bad.file && bad.expected != null && bad.got != null) {
    if (bad.error) fix.push(`"${bad.name}": ${bad.error}. Check the file name and the mode ("w" or "a").`);
    else {
      const d = firstDiff(bad.expected, bad.got);
      if (!d) fix.push(`"${bad.name}": ${bad.file} is off only by spacing or a blank line at the end. Each write needs its own "\\n".`);
      else {
        // the two classic mode mix-ups: "a" kept old lines that "w" would have cleared, or "w" erased lines "a" keeps
        const want = bad.expected.replace(/\n$/, '');
        const have = bad.got.replace(/\n$/, '');
        const modeHint =
          have.endsWith(want) && have.length > want.length
            ? ' The old contents are still there: open it with "w" to replace them.'
            : want.endsWith(have) && want.length > have.length
              ? ' The lines that were already in the file are gone: open it with "a" to add to the end instead.'
              : '';
        if (d.have === undefined) fix.push(`"${bad.name}": ${bad.file} stops early. Line ${d.line} should be ${show(d.want)}.${modeHint}`);
        else if (d.want === undefined) fix.push(`"${bad.name}": ${bad.file} has an extra line ${d.line}: ${show(d.have)}.${modeHint}`);
        else fix.push(`"${bad.name}": ${bad.file} line ${d.line} should be ${show(d.want)} but it is ${show(d.have)}.${modeHint}`);
      }
    }
  } else if (bad.expected != null && bad.got != null) {
    const d = firstDiff(bad.expected, bad.got);
    if (!d) fix.push(`"${bad.name}" is off only by spacing or a blank line at the end. Compare your output with the expected output character by character.`);
    else if (d.have === undefined) fix.push(`"${bad.name}": your output stops early. Line ${d.line} should be ${show(d.want)}.`);
    else if (d.want === undefined) fix.push(`"${bad.name}": your output has an extra line ${d.line}: ${show(d.have)}.`);
    else if (d.want.replace(/\s+/g, ' ').trim() === d.have.replace(/\s+/g, ' ').trim()) fix.push(`"${bad.name}", line ${d.line}: the words are right but the spaces are different.`);
    else fix.push(`"${bad.name}", line ${d.line}: expected ${show(d.want)} but your code printed ${show(d.have)}.`);
  } else fix.push(`"${bad.name}" fails. Look at it in the results below.`);

  fix.push(...notes);
  const text = [...nailed, ...fix].join(' ');
  return { text, nailed, fix };
}
