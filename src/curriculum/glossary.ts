// Words a lesson uses that a student may not know yet. When a Learn slide uses one of these without explaining it
// (and no earlier slide or lesson in the topic has), a small pill under the slide says what it means.
// Each meaning is one plain sentence, written fresh, in the course's own words where it has them.
import type { ConceptId } from '../types';
import { CONCEPT_IDS } from './ids';

export interface Term {
  /** How it is shown in the pill. */
  term: string;
  /** Other spellings that count as the same word (plurals are matched without listing them). */
  also?: string[];
  /** The topic that teaches it. In later topics it is old news, so no pill. */
  home: ConceptId;
  means: string;
}

export const GLOSSARY: Term[] = [
  // basics
  { term: 'variable', home: 'basics', means: 'A name that holds a value, so the program can use it again later.' },
  { term: 'assignment', home: 'basics', means: 'A line with one = that stores the value on the right under the name on the left.' },
  { term: 'expression', home: 'basics', means: 'A piece of code that works out to one value, like 2 + 3.' },
  { term: 'operator', home: 'basics', means: 'A symbol that does a job with values, like + or ==.' },
  { term: 'float', home: 'basics', means: 'A number with a decimal point, like 2.5.' },
  { term: 'integer', also: ['int'], home: 'basics', means: 'A whole number with no decimal point, like 7.' },
  { term: 'modulo', home: 'basics', means: 'The % operator: what is left over after dividing.' },
  { term: 'integer division', home: 'basics', means: 'The // operator: divide and drop everything after the decimal point.' },
  { term: 'precedence', home: 'basics', means: 'The order Python works things out in, like multiplying before adding.' },
  // strings and lists
  { term: 'string', home: 'strings-lists', means: 'Text in quotes, like "hello". Python stores it as a row of characters.' },
  { term: 'concatenation', also: ['concatenate'], home: 'strings-lists', means: 'Gluing two strings (or two lists) end to end with +.' },
  { term: 'index', also: ['indexes'], home: 'strings-lists', means: 'The position number of an item. Counting starts at 0.' },
  { term: 'slice', also: ['slicing'], home: 'strings-lists', means: 'A copy of part of a string or list, written with a colon: name[start:end].' },
  { term: 'element', home: 'strings-lists', means: 'One item in a list or tuple.' },
  { term: 'tuple', home: 'strings-lists', means: 'A list that cannot be changed, written with parentheses: (4, 7).' },
  { term: 'mutable', home: 'strings-lists', means: 'Can be changed after it is made. A list is mutable.' },
  { term: 'immutable', home: 'strings-lists', means: 'Cannot be changed after it is made. Strings and tuples are immutable.' },
  { term: 'f-string', home: 'strings-lists', means: 'A string with an f in front, where {name} is swapped for the value of name.' },
  { term: 'replacement field', home: 'strings-lists', means: 'The { } blank in an f-string that Python fills in with a value.' },
  { term: 'method', home: 'strings-lists', means: 'A function that belongs to a value. You call it with a dot: name.upper().' },
  // branching
  { term: 'Boolean', also: ['bool'], home: 'branching', means: 'A value that is either True or False.' },
  { term: 'condition', home: 'branching', means: 'A question that works out to True or False, like age < 18.' },
  { term: 'branch', also: ['branches'], home: 'branching', means: 'The indented lines that run only when their if, elif or else is chosen.' },
  { term: 'nested', home: 'branching', means: 'One thing inside another, like an if inside an if.' },
  // for loops
  { term: 'iteration', home: 'for-loops', means: 'One pass through the body of a loop.' },
  { term: 'loop variable', home: 'for-loops', means: 'The name after for. It holds a new item on every pass.' },
  { term: 'accumulator', home: 'for-loops', means: 'A variable set before a loop and built up inside it, like a running total.' },
  { term: 'range', home: 'for-loops', means: 'range(n) hands a loop the numbers 0 up to n - 1, one per pass.' },
  // functions
  { term: 'parameter', home: 'functions', means: 'A name in the def line that receives a value when the function is called.' },
  { term: 'argument', home: 'functions', means: 'A value you put in the parentheses when you call a function.' },
  { term: 'return value', home: 'functions', means: 'What a function hands back to the line that called it.' },
  { term: 'void function', home: 'functions', means: 'A function with no return. It does its job and hands back None.' },
  { term: 'None', home: 'functions', means: 'A special value that means no value. A function with no return gives it back.' },
  { term: 'namespace', home: 'functions', means: 'The list of names Python knows in one place, each with its value.' },
  { term: 'scope', home: 'functions', means: 'Where in the program a name can be seen and used.' },
  { term: 'local', home: 'functions', means: 'Made inside a function. It exists only while that function runs.' },
  { term: 'global', home: 'functions', means: 'Made outside every function, so the whole file can read it.' },
  { term: 'docstring', home: 'functions', means: 'A note in triple quotes on the first line of a function or class that says what it does.' },
  { term: 'unpacking', home: 'functions', means: 'Putting several names on the left of = so each one catches one value.' },
  // while loops
  { term: 'sentinel', home: 'while-loops', means: 'A special value that means stop, like -1 at the end of the input.' },
  { term: 'infinite loop', home: 'while-loops', means: 'A loop whose condition never turns False, so it never ends.' },
  { term: 'compound operator', home: 'while-loops', means: 'A shortcut like += that changes a variable using its own value.' },
  // files
  { term: 'file object', home: 'files', means: 'What open() hands back. You read, write and close the file through it.' },
  { term: 'mode', home: 'files', means: 'The letter given to open() that says what you will do: "r" read, "w" write, "a" add to the end.' },
  { term: 'newline', home: 'files', means: 'The invisible character "\\n" that ends a line.' },
  { term: 'cursor', home: 'files', means: 'The spot in an open file where the next read or write will happen.' },
  // dictionaries
  { term: 'key', home: 'dictionaries', means: 'The name you look things up by in a dictionary, like the word in a real dictionary.' },
  { term: 'value', home: 'dictionaries', means: 'What a dictionary stores next to a key.' },
  { term: 'entry', also: ['entries'], home: 'dictionaries', means: 'One key together with its value. Also called a key-value pair.' },
  { term: 'view', home: 'dictionaries', means: 'A live window onto a dictionary. You can loop over it, but it is not a list, so [0] fails. list() turns it into one.' },
  { term: 'KeyError', home: 'dictionaries', means: 'The error Python gives when you look up a key the dictionary does not have.' },
  // classes
  { term: 'class', home: 'classes', means: 'The design for a kind of object: what it stores and what it can do.' },
  { term: 'object', home: 'classes', means: 'One real thing made from a class, with its own data.' },
  { term: 'instance', home: 'classes', means: 'Another word for an object made from a class.' },
  { term: 'attribute', home: 'classes', means: 'A value stored on an object, reached with a dot: time1.hours.' },
  { term: 'constructor', home: 'classes', means: 'The __init__ method. It runs when an object is made and sets it up.' },
  { term: 'instance attribute', home: 'classes', means: 'A value that belongs to one object only, set with self.name = ...' },
  { term: 'class attribute', also: ['class data'], home: 'classes', means: 'A value written in the class itself, shared by every object made from it.' },
  { term: 'encapsulation', home: 'classes', means: 'Keeping data and the methods that use it together in one class.' },
  // exceptions
  { term: 'exception', home: 'exceptions', means: 'An error that happens while the program runs, like dividing by zero.' },
  { term: 'handler', home: 'exceptions', means: 'An except block: the lines that run when its kind of error happens.' },
  { term: 'traceback', home: 'exceptions', means: 'The message Python prints when an error stops the program: which line, and what kind of error.' },
  { term: 'syntax error', home: 'exceptions', means: 'A mistake in how the code is written, caught before anything runs.' },
  { term: 'runtime error', home: 'exceptions', means: 'An error that only shows up while the program is running.' },
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const finder = (t: Term) => new RegExp(`(?<![\\w-])(?:${[t.term, ...(t.also ?? [])].map(esc).join('|')})(?:s|es)?(?![\\w-])`, /^[A-Z]/.test(t.term) ? '' : 'i');
// "A variable is ...", "A class lets you ...", "its index," : the sentence is already saying what the word is.
const saysWhatItIs = (t: Term) => {
  const w = `(?:${[t.term, ...(t.also ?? [])].map(esc).join('|')})(?:s|es)?(?:\\(\\))?`;
  return new RegExp(`(?<![\\w-])${w} (?:is|are|lets|makes)\\b|(?<![\\w-])${w}, like\\b|\\bits ${w}(?![\\w-])`, 'i');
};
const FINDERS = GLOSSARY.map((t) => ({ t, re: finder(t), own: saysWhatItIs(t) }));
// A slide explains a word when it names it as a word: "Python calls this a tuple", "is called", "means", the
// closing "Official terms" slide, or the zyBook's own wording.
const EXPLAINS = /\bcall(?:s|ed)?\b|\bmeans?\b|\bnamed\b|Official terms|zyBook says|\bshort for\b/i;

/**
 * For each slide of a lesson, the terms to explain in a pill (at most `max`). A term gets a pill on the first slide
 * that uses it, unless that slide explains it itself, an earlier slide already did, an earlier lesson of the topic
 * did, or it belongs to another topic (taught already, or used here as an everyday word).
 * `earlier` is the slides of the topic's lessons that come before this one.
 */
export function termsBySlide(concept: ConceptId, slides: string[], earlier: string[] = [], max = 1): Term[][] {
  const order = CONCEPT_IDS.indexOf(concept);
  const known = new Set<string>();
  for (const { t, re } of FINDERS) {
    const home = CONCEPT_IDS.indexOf(t.home);
    if (home !== order) known.add(t.term); // an earlier topic taught it, or a later one will (here it is just a word)
    else if (earlier.some((s) => re.test(s))) known.add(t.term); // met in an earlier lesson of this topic
  }
  return slides.map((s) => {
    const here: Term[] = [];
    const explains = EXPLAINS.test(s);
    for (const { t, re, own } of FINDERS) {
      if (known.has(t.term) || !re.test(s)) continue;
      known.add(t.term);
      if (!explains && !own.test(s) && here.length < max) here.push(t);
    }
    return here;
  });
}
