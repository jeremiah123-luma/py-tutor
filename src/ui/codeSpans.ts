// Finds the code inside a sentence of lesson text, so code always looks like code.
//
// The old way matched code-looking pieces one pattern at a time (a call, a quoted string, a literal), which showed
// `num_calories = dict(Coke=90)` or `laps += 1` half as words and half as code. This reads the sentence the way
// Python would: operands (names, numbers, strings, calls, literals) joined by operators make one statement, and a
// whole statement is one chip, with its `if`/`for`/`return` in front and its colon behind.
//
// codeSpans(text) gives back the same shape as text.split(CODE): words at even places, code at odd places.

/** Pieces that are code wherever they stand: f-strings, {..} and [..] literals, `backticks`, short quoted strings,
 *  calls, indexing, dotted names, dunder names, self, del. */
export const CODE = /(<class '\w+'>|\\[nt]\b|\b\w+=(?:"[^"\n]{0,6}"|'[^'\n]{0,6}')|(?<![\w'])''(?![\w'])|\bf"[^"\n]{0,40}"|\bf'[^'\n]{0,40}'|(?:\b\w+ = )?\{(?:[^{}\n]|\{[^{}\n]*\}){0,60}\}|(?:\b\w+ = )?(?<![\w\]])\[(?:[^[\]\n]|\[[^[\]\n]*\]){0,60}\]|`[^`]+`|"[^"\s]{1,12}"|'[^'\s]{1,12}'|\b[\w.]*\w\((?:[^()]|\([^()]*\)){0,40}\)|\b\w+(?:\[[^\]]{1,20}\])+(?:\s*=\s*(?:\d+(?:\.\d+)?|"[^"]{0,20}"|'[^']{0,20}'|\w+(?![\w.(\[])))?|\b\w+\.\w+\b|\b__\w+__\b|\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b|\bself\b(?!-)|\bdel\b|\belif\b|\bdef\b|\bin\b(?= operator)|\bdict\b)/g;

const OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '//=', '**=', '==', '!=', '<=', '>=', '<', '>', '+', '-', '*', '/', '//', '%', '**']);
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '//=', '**=']);
/** "puts 4 in laps" is a sentence, not a membership check. */
const PUTTING = /^(puts?|stores?|saves?|keeps?|holds?|is|are|gives?)$/;
// Python's own words can't be a name, and neither can the small words of a sentence ("Read = as gets" is not code).
const NOT_A_NAME = new Set(
  'and or not in is if elif else for while def class return import from as with try except finally raise pass break continue lambda global del a an the it its to of on at by we you your so then than that this these those there here be am are was were do does did has have had will would can could should may might must no yes each every one two both all any some few many much more most less least other another such only also just very too even still yet but because since when where while which who what how why with without into onto over under after before between through during about against like means gives shows makes puts says asks checks works goes comes gets adds add hands ends exits statement statements line value goes listed inside quotes place works read write use uses call calls'.split(
    ' ',
  ),
);

type Kind = 'chip' | 'weak' | 'op' | 'word';
interface Tok {
  kind: Kind;
  /** Where it sits in the text. */
  from: number;
  to: number;
  text: string;
  /** Punctuation right after it (".", ",", ":"), which ends a statement. Not part of from..to. */
  trail: string;
  /** Touches the token before it with exactly one space. */
  tight: boolean;
}

// Things that hold spaces but are one operand: a string with spaces, (a + b), (2026, 12, 19).
const GROUP = /"[^"\n]{0,40}"|'[^'\n]{0,40}'|\((?:[^()\n]|\([^()\n]*\)){1,48}\)/g;
const isTupleOrMath = (s: string) => /\s(?:==|!=|<=|>=|<|>|\+|-|\*|\/|\/\/|%|\*\*)\s/.test(s) || /^\(\s*[-\w."']+(?:,\s*[-\w."']+)+,?\s*\)$/.test(s);
const NAME = /^[A-Za-z_]\w*(?:\.\w+)*$/;
const NUMBER = /^-?\d+(?:\.\d+)?$/;

function tokens(text: string): Tok[] {
  // 1. the pieces that are always code, and the groups that count as one operand
  const marks: { from: number; to: number; kind: Kind }[] = [];
  for (const m of text.matchAll(CODE)) marks.push({ from: m.index, to: m.index + m[0].length, kind: 'chip' });
  for (const m of text.matchAll(GROUP)) {
    const from = m.index, to = from + m[0].length;
    if (marks.some((k) => from < k.to && to > k.from)) continue; // already inside a chip
    if (m[0][0] === '(' && !isTupleOrMath(m[0])) continue; // (an aside in the sentence)
    marks.push({ from, to, kind: m[0][0] === '(' ? 'chip' : 'weak' });
  }
  marks.sort((a, b) => a.from - b.from);

  // 2. everything between them, word by word
  const out: Tok[] = [];
  const push = (kind: Kind, from: number, to: number) => {
    const prev = out[out.length - 1];
    const tight = !!prev && !prev.trail && text.slice(prev.to, from) === ' ';
    out.push({ kind, from, to, text: text.slice(from, to), trail: '', tight });
  };
  const words = (from: number, to: number) => {
    const re = /\S+/g;
    re.lastIndex = from;
    for (let m = re.exec(text); m && m.index < to; m = re.exec(text)) {
      let a = m.index, b = Math.min(m.index + m[0].length, to);
      // punctuation glued to the front of a mark belongs to the token before it
      const prev = out[out.length - 1];
      if (prev && a === prev.to && !prev.trail) {
        const glued = /^[.,;:!?)]+/.exec(text.slice(a, b));
        if (glued) {
          prev.trail = glued[0];
          a += glued[0].length;
          if (a >= b) continue;
        }
      }
      const raw = text.slice(a, b);
      if (OPS.has(raw)) { push('op', a, b); continue; }
      const cut = /[.,;:!?)]+$/.exec(raw);
      const core = cut ? raw.slice(0, cut.index) : raw;
      if (cut && OPS.has(core)) {
        push('op', a, a + core.length);
        out[out.length - 1].trail = cut[0];
        continue;
      }
      if (core && (NUMBER.test(core) || NAME.test(core))) {
        push('word', a, a + core.length);
        out[out.length - 1].trail = cut ? cut[0] : '';
      } else {
        push('word', a, b); // not something Python would read: it breaks any statement
        out[out.length - 1].trail = ' ';
      }
    }
  };
  let at = 0;
  for (const k of marks) {
    if (k.from < at) continue;
    words(at, k.from);
    push(k.kind, k.from, k.to);
    at = k.to;
  }
  words(at, text.length);
  return out;
}

const HEAD = new Set(['if', 'elif', 'while', 'return', 'raise', 'print', 'not']);

/** The ranges of text that are code, in order, never overlapping. */
function ranges(text: string): [number, number][] {
  const t = tokens(text);
  const isOperand = (k: Tok | undefined) =>
    !!k && (k.kind === 'chip' || k.kind === 'weak' || (k.kind === 'word' && k.trail !== ' ' && (NUMBER.test(k.text) || (NAME.test(k.text) && k.text !== 'I' && !NOT_A_NAME.has(k.text.toLowerCase())))));
  const out: [number, number][] = [];
  let i = 0;
  while (i < t.length) {
    // `except ValueError:` / `except (A, B):` / `except Exception as ex:`
    if (t[i].kind === 'word' && t[i].text === 'except' && !t[i].trail && t[i + 1]?.tight && (t[i + 1].kind === 'chip' || /^[A-Z]\w*$/.test(t[i + 1].text))) {
      let j = i + 1;
      if (!t[j].trail && t[j + 1]?.tight && t[j + 1].text === 'as' && !t[j + 1].trail && t[j + 2]?.tight && NAME.test(t[j + 2].text)) j += 2;
      if (t[j].trail.startsWith(':')) {
        out.push([t[i].from, t[j].to + 1]);
        i = j + 1;
        continue;
      }
    }
    // `else:` `try:` `finally:` `except:` on their own
    if (t[i].kind === 'word' && /^(else|try|finally|except)$/.test(t[i].text) && t[i].trail.startsWith(':')) {
      out.push([t[i].from, t[i].to + 1]);
      i++;
      continue;
    }
    // `for name in things:` / `for key, value in d.items():` (the colon makes it code, not a sentence)
    if (t[i].kind === 'word' && t[i].text === 'for' && !t[i].trail) {
      let j = i + 1;
      while (t[j]?.tight && t[j].kind === 'word' && NAME.test(t[j].text) && (t[j].trail === '' || t[j].trail === ',') && t[j].text !== 'in') j++;
      if (j > i + 1 && t[j]?.tight && t[j].text === 'in' && !t[j].trail && t[j + 1]?.tight && isOperand(t[j + 1]) && t[j + 1].trail.startsWith(':')) {
        out.push([t[i].from, t[j + 1].to + 1]);
        i = j + 2;
        continue;
      }
    }
    // `def name(...):` / `class Name:`
    if (t[i].kind === 'word' && (t[i].text === 'def' || t[i].text === 'class') && !t[i].trail && t[i + 1]?.tight && (t[i + 1].kind === 'chip' || (NAME.test(t[i + 1].text) && (t[i].text === 'def' || /^[A-Z]/.test(t[i + 1].text)))) && t[i + 1].trail.startsWith(':')) {
      out.push([t[i].from, t[i + 1].to + 1]);
      i += 2;
      continue;
    }
    if (t[i].kind === 'op') {
      // an operator being talked about ("+ adds", "read == as") is code too. A lone - is only a minus at the start of
      // a clause, so a dash between words stays a dash.
      if (t[i].text !== '-' || i === 0 || !!t[i - 1].trail) out.push([t[i].from, t[i].to]);
      i++;
      continue;
    }
    if (!isOperand(t[i])) { i++; continue; }

    // operand (operator operand)*, where `in` / `not in` after a value counts as an operator: "Chad" in my_dict
    const value = (k: Tok) => k.kind === 'chip' || k.kind === 'weak' || NUMBER.test(k.text);
    // ("25" in quotes is text: there `in` is only a word, so a plain name after it has to end the clause or be
    // followed by what the check does)
    const afterIn = (k: number) => t[k].kind !== 'word' || !!t[k].trail || !t[k + 1] || /^(is|asks|gives|checks|means|returns|and|or)$/.test(t[k + 1].text);
    let j = i, ops = 0, firstOp = '';
    for (;;) {
      if (t[j].trail || !t[j + 1]?.tight || t[j + 1].trail) break;
      if (t[j + 1].kind === 'op' && t[j + 2]?.tight && isOperand(t[j + 2])) {
        if (!firstOp) firstOp = t[j + 1].text;
        ops++;
        j += 2;
      } else if (t[j + 1].text === 'in' && !PUTTING.test(t[i - 1]?.text ?? '') && value(t[j]) && t[j + 2]?.tight && isOperand(t[j + 2]) && afterIn(j + 2)) {
        ops++;
        j += 2;
      } else if (t[j + 1].text === 'not' && t[j + 2]?.tight && t[j + 2].text === 'in' && !t[j + 2].trail && value(t[j]) && t[j + 3]?.tight && isOperand(t[j + 3]) && afterIn(j + 3)) {
        ops++;
        j += 3;
      } else break;
    }
    // a comparison joined to another by and/or: x < 1 and x > 10 (never across an assignment)
    const joinable = (a: number, b: number) => {
      let cmp = false;
      for (let k = a; k <= b; k++) if (t[k].kind === 'op') { if (ASSIGN.has(t[k].text)) return false; cmp = true; }
      for (let k = a; k <= b; k++) if (t[k].kind === 'chip' && t[k].text[0] === '(' && /[<>]|==|!=/.test(t[k].text)) cmp = true;
      return cmp;
    };
    while ((ops || (t[i].kind === 'chip' && t[i].text[0] === '(')) && !t[j].trail && t[j + 1]?.tight && (t[j + 1].text === 'and' || t[j + 1].text === 'or') && !t[j + 1].trail && t[j + 2]?.tight && isOperand(t[j + 2]) && joinable(i, j)) {
      let k = j + 2, more = 0;
      while (!t[k].trail && t[k + 1]?.tight && t[k + 1].kind === 'op' && !t[k + 1].trail && t[k + 2]?.tight && isOperand(t[k + 2])) { more++; k += 2; }
      if (!joinable(j + 2, k)) break;
      j = k;
      ops++;
    }
    const strong = t[i].kind === 'chip' && j === i;
    // `return tip` / `return smallest, largest` / `return False`: a bare value after return
    if (!ops && !strong && t[i].tight && t[i - 1]?.text === 'return' && !t[i - 1].trail) {
      let to = t[i].to, k = i;
      while (t[k].trail === ',' && t[k + 1] && text.slice(t[k].to, t[k + 1].from) === ', ' && t[k + 1].kind === 'word' && isOperand(t[k + 1])) { k++; to = t[k].to; }
      out.push([t[i - 1].from, to]);
      i = k + 1;
      continue;
    }
    if (!ops && !strong) {
      // `if raining:` / `while running:` have no operator, but the keyword and the colon say it is code
      const head = t[i - 1];
      if (head && t[i].tight && !head.trail && (head.text === 'if' || head.text === 'elif' || head.text === 'while') && t[i].trail.startsWith(':')) out.push([head.from, t[i].to + 1]);
      i++;
      continue;
    }
    let from = t[i].from, to = t[j].to, a = i;
    // `spot = 4, 7`: the rest of a tuple on the right of an assignment
    if (ASSIGN.has(firstOp)) while (t[j].trail === ',' && t[j + 1]?.tight === false && text.slice(t[j].to, t[j + 1].from) === ', ' && t[j + 1].kind === 'word' && NUMBER.test(t[j + 1].text)) { j++; to = t[j].to; }
    // `low, high = ...`: the other names on the left of an assignment
    if (firstOp === '=') while (a > 0 && t[a - 1].kind === 'word' && t[a - 1].trail === ',' && /^[a-z_]\w*$/.test(t[a - 1].text) && (a === 1 || /[:.]/.test(t[a - 2].trail)) && !NOT_A_NAME.has(t[a - 1].text.toLowerCase()) && text.slice(t[a - 1].to, t[a].from) === ', ') { a--; from = t[a].from; }
    // the keyword in front, and the colon behind it
    const head = t[a - 1];
    if (head && t[a].tight && !head.trail && head.kind === 'word' && HEAD.has(head.text) && (ops > 0 || head.text === 'return' || head.text === 'raise' || ((head.text === 'if' || head.text === 'elif' || head.text === 'while') && t[j].trail.startsWith(':')))) {
      if (head.text !== 'print' && head.text !== 'not') {
        from = head.from;
        if (head.text !== 'return' && head.text !== 'raise' && t[j].trail.startsWith(':')) to += 1;
      }
    }
    const last = out[out.length - 1];
    if (last && from < last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
    i = j + 1;
  }
  return out;
}

/** Words at even places, code at odd places (the same shape as text.split(CODE)). */
export function codeSpans(text: string): string[] {
  const parts: string[] = [];
  let at = 0;
  for (const [from, to] of ranges(text)) {
    parts.push(text.slice(at, from), text.slice(from, to));
    at = to;
  }
  parts.push(text.slice(at));
  return parts;
}
