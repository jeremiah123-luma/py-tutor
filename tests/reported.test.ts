// Problems reported from inside the app, kept as tests.
import { describe, expect, it } from 'vitest';
import { concepts } from '../src/curriculum';
import { parseMeta } from '../src/loop/api';
import { gradeFeedback, stillTrue } from '../src/loop/feedback';

const why = concepts.files!.lessons.find((l) => l.subskill === 'append')!.doit.tests[0].why!;

describe('a failed test says what happened, and never advises what the code already does', () => {
  const code = 'f = open("shopping.txt","a")\nf.write("x\\n")\nf.close()\nend = open("shopping.txt")\nlst = end.readlines()\nprint(lst)';
  it('does not say switch to "a" when it is "a"', () => {
    const { text } = gradeFeedback({ passed: false, bannedUsed: [], results: [{ name: 'adds to the list', passed: false, hidden: false, expected: '3', got: "['milk\\n', 'eggs\\n', 'bread\\n']\n", why }] }, code);
    expect(text).not.toContain('open with "a"');
    expect(text).toContain('should be 3, but yours is [');
    expect(text).toContain('count every line');
  });
  it('still says it when the mode is wrong', () => expect(stillTrue(why, code.replace('"a"', '"w"'))).toContain('open with "a", not "w"'));
  it('drops only the part that is already done', () => {
    const w = 'One output line per input line. Open the output with "w" so the old bills are replaced, strip the name, and turn the tickets into an int before multiplying by 5.';
    expect(stillTrue(w, 'o = open("bills.txt", "w")')).toBe('One output line per input line. Strip the name and turn the tickets into an int before multiplying by 5.');
    expect(stillTrue(w, 'o = open("bills.txt", "a")')).toBe(w);
  });
  it('keeps a hidden test’s values hidden', () => {
    const { text } = gradeFeedback({ passed: false, bannedUsed: [], results: [{ name: 'nothing to add', passed: false, hidden: true, expected: '2', got: '0', why: 'Count the lines in the file.' }] }, code);
    expect(text).toBe('"nothing to add" fails: Count the lines in the file.');
  });
});

it('the card starts with what the tutor wrote for it', () => {
  expect(parseMeta('{"feedback":true,"report":" The shopping question is confusing. "}').report).toBe('The shopping question is confusing.');
  expect(parseMeta('{"feedback":true,"report":null}').report).toBeUndefined();
});
