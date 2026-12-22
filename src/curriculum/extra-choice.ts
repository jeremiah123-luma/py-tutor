// Mixed multiple-choice review across the whole course, including fill-in-the-blank code. Every "What does this
// print?" answer is checked by running the code (tests/extra-practice.test.ts).
import type { ConceptId, DrillQuestion } from '../types';

const PRINTS = 'What does this print?';
const NONE = 'None of these';

/** The choices rotated by an amount that depends on the id, so the right one isn't always first. A last
 * "None of these" stays last. */
function spread(id: string, choices: string[], answer: number) {
  const last = choices[choices.length - 1] === NONE ? [NONE] : [];
  const rest = choices.slice(0, choices.length - last.length);
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997;
  const by = n % rest.length;
  return { choices: [...rest.slice(by), ...rest.slice(0, by), ...last], answer: (answer - by + rest.length) % rest.length };
}

const q = (id: string, concept: ConceptId, prompt: string, code: string | undefined, choices: string[], answer: number, explain: string, files?: Record<string, string>): DrillQuestion => ({
  id: `xc-${id}`,
  concept,
  kind: 'choice',
  prompt,
  ...(code ? { code } : {}),
  ...(files ? { files } : {}),
  ...spread(id, choices, answer),
  explain,
});

const TALLY = 'def tally(words):\n    counts = ___1___\n    for word in words:\n        if word not in ___2___:\n            counts[___3___] = 1\n        else:\n            counts[word] ___4___ 1\n    return counts\n\nprint(tally(["hi", "yo", "hi"]))';
const RECT = 'class Box:\n    """A box with a width and a height."""\n\n    def ___1___(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return ___2___ * self.height\n\n    def stretch(self, ___3___):\n        self.width = self.width * factor';
const SAFE = 'def read_count(filename):\n    ___1___:\n        source = open(filename)\n        count = ___2___(source.readline())\n        source.close()\n        return count\n    except ___3___:\n        return 0\n    except ValueError:\n        return -1';
const SMALL = 'temps = [61, 48, 75, 52]\nlowest = ___1___\nfor t in ___2___:\n    if ___3___:\n        lowest = t\nprint(lowest)';
const ROWS = 'def show(grid):\n    for row in grid:\n        for n in ___1___:\n            if ___2___:\n                ___3___\n            print(n, end=" ")\n        print()\n\nshow([[5, 8, -1, 2], [7, -1], [3, 4]])';

export const extraChoice: DrillQuestion[] = [
  q('slice-join', 'strings-lists', PRINTS, 'a = ["red", "green"]\nb = ["blue", "gold"]\nprint(a[0] + b[0] + b[1:][0])', ['redbluegold', "redblue['gold']", 'red blue gold', 'TypeError'], 0, 'b[1:] is the list ["gold"], and [0] takes the string out of it, so three strings are joined.'),
  q('call-chain', 'functions', PRINTS, 'def double(n):\n    print(n, end=" ")\n    return n * 2\n\ndef step(n):\n    n = double(n + 1)\n    print(n, end=" ")\n    return n - 3\n\nprint(step(4))', ['5 10 7', '4 8 5', '5 10 10', NONE], 0, 'step passes 5 to double, which prints 5 and returns 10. step prints 10 and returns 7.'),
  q('method-word', 'classes', 'A function that is defined inside a class is called a:', undefined, ['method', 'module', 'instance', 'argument'], 0, 'A function that belongs to a class is a method.'),
  q('class-object', 'classes', 'After pet = Dog(), which statement is true?', undefined, ['pet is an instance of the class Dog.', 'Dog is an instance of pet.', 'pet is a new class.', 'Dog and pet are two names for one object.'], 0, 'The class is the template, and pet is one object made from it.'),
  q('repeat-slice', 'strings-lists', PRINTS, 'word = "banana"\nkept = []\nfor ch in word:\n    if ch != "a":\n        kept.append(ch)\nprint(kept[1:2] * 3)', ["['n', 'n', 'n']", 'nnn', "['n', 'n']", NONE], 0, 'kept is ["b", "n", "n"]. kept[1:2] is the list ["n"], and a list times 3 repeats it.'),
  q('local-name', 'functions', PRINTS, 'def bump(x):\n    total = 100\n    return total + x\n\ntotal = 5\nprint(bump(1), total)', ['101 5', '101 100', '6 5', NONE], 0, 'The total inside bump is local. The total outside is still 5.'),
  q('err-name', 'exceptions', 'Which error does Python raise when you use a variable name that was never assigned?', undefined, ['NameError', 'ValueError', 'IndexError', 'KeyError'], 0, 'An unknown name raises NameError.'),
  q('err-lines', 'exceptions', 'Which two lines can raise an exception because of the file’s name or contents?', '1: def total(filename):\n2:     source = open(filename)\n3:     first = source.readline()\n4:     count = int(first)\n5:     return "count: {}".format(count)', ['Lines 2 and 4', 'Lines 1 and 3', 'Lines 3 and 5', 'Lines 1 and 5'], 0, 'open() fails if the file is missing, and int() fails if the line is not a whole number.'),
  q('key-check', 'dictionaries', PRINTS, 'def look(stock):\n    if "kiwi" in stock:\n        return stock["kiwi"]\n    return "kiwi" in stock\n\nprint(look({"apple": 3, "pear": 0}))', ['False', 'True', '0', 'KeyError'], 0, '"kiwi" is not a key, so the function returns the result of the in test: False.'),
  q('keys-by-value', 'dictionaries', PRINTS, 'sizes = {"ant": "tiny", "cow": "big", "owl": "small", "elk": "big"}\nfound = []\nfor name in sizes:\n    if sizes[name] == "big":\n        found.append(name)\nprint(found)', ["['cow', 'elk']", "['big', 'big']", "['ant', 'owl']", NONE], 0, 'The loop goes over the keys. It tests each value but appends the key.'),
  q('err-type', 'exceptions', 'What kind of error does this raise?', 'print("age: " + 7)', ['TypeError', 'ValueError', 'NameError', 'SyntaxError'], 0, 'A string and an int cannot be added.'),
  q('tally-1', 'dictionaries', 'tally counts how often each word appears. What goes in blank 1?', TALLY, ['{}', '[]', '0', '""'], 0, 'counts is used as a dictionary, so it starts as {}.'),
  q('tally-2', 'dictionaries', 'tally counts how often each word appears. What goes in blank 2?', TALLY, ['counts', 'words', 'word', 'dict'], 0, 'Check whether the word is already a key in counts.'),
  q('tally-3', 'dictionaries', 'tally counts how often each word appears. What goes in blank 3?', TALLY, ['word', 'words', '"word"', 'counts'], 0, 'The new key is the current word. "word" in quotes would be the same key every time.'),
  q('tally-4', 'dictionaries', 'tally counts how often each word appears. What goes in blank 4?', TALLY, ['+=', '=', '==', '=+'], 0, '+= 1 adds one to the count that is already there.'),
  q('stop-word', 'while-loops', PRINTS, 'def until_stop(items):\n    got = []\n    i = 0\n    while True:\n        item = items[i]\n        i += 1\n        if item == "stop":\n            break\n        got.append(item)\n    return got\n\nprint(until_stop(["a", "b", "stop", "c"]))', ["['a', 'b']", "['a', 'b', 'stop']", "['a', 'b', 'c']", 'IndexError'], 0, 'break leaves the loop before "stop" is appended.'),
  q('err-value', 'exceptions', 'What kind of error does this raise?', 'print(int("ten"))', ['ValueError', 'TypeError', 'NameError', 'IndexError'], 0, 'int() accepts a string, but not one with no number in it: ValueError.'),
  q('to-binary', 'basics', 'What is 45 written in binary?', undefined, ['101101', '110101', '101011', '100111'], 0, '45 = 32 + 8 + 4 + 1.'),
  q('box-1', 'classes', 'Fill in this class. What goes in blank 1?', RECT, ['__init__', 'Box', 'init', 'self'], 0, 'The method that sets up a new object is named __init__.'),
  q('box-2', 'classes', 'Fill in this class. What goes in blank 2?', RECT, ['self.width', 'width', 'Box.width', 'self'], 0, 'Inside a method, the object’s width is self.width.'),
  q('box-3', 'classes', 'Fill in this class. What goes in blank 3?', RECT, ['factor', 'self.factor', 'width', 'height'], 0, 'The body uses factor, so the parameter has that name.'),
  q('safe-1', 'exceptions', 'read_count returns 0 for a missing file and -1 for a bad number. What goes in blank 1?', SAFE, ['try', 'if', 'while', 'catch'], 0, 'The code that might fail goes under try.'),
  q('safe-2', 'exceptions', 'read_count returns 0 for a missing file and -1 for a bad number. What goes in blank 2?', SAFE, ['int', 'str', 'len', 'open'], 0, 'int() turns the line into a number and raises ValueError if it cannot.'),
  q('safe-3', 'exceptions', 'read_count returns 0 for a missing file and -1 for a bad number. What goes in blank 3?', SAFE, ['FileNotFoundError', 'FileError', 'KeyError', 'IOException'], 0, 'open() raises FileNotFoundError when the file is missing.'),
  q('split-comma', 'str-methods', PRINTS, 'line = "one two,three"\nprint(line.split(","))', ["['one two', 'three']", "['one', 'two', 'three']", "['one', 'two,three']", NONE], 0, 'split(",") cuts only at commas, so the space stays.'),
  q('stuck-loop', 'while-loops', 'What happens when this runs?', 'names = ["Ada", "Bo", "Cyrus"]\ni = 0\nwhile len(names[i]) < 6:\n    i = len(names[i]) % 3\nprint(i)', ['It never stops.', 'It prints 0.', 'It prints 2.', 'IndexError'], 0, 'len("Ada") is 3, and 3 % 3 is 0, so i stays 0 forever.'),
  q('relative-path', 'files', 'A program runs open("notes.txt"). Where does Python look for the file?', undefined, ['In the current working directory', 'In the root of the drive', 'In the Python install folder', 'In every folder until it finds one'], 0, 'A bare name is relative to the folder the program is run from.'),
  q('default-mode', 'files', 'Which statement about files is true?', undefined, ['open(name) with no mode opens the file for reading.', 'open(name) with no mode erases the file.', 'A file opened with "a" is emptied first.', 'A closed file can still be read.'], 0, 'The default mode is "r".'),
  q('key-rule', 'dictionaries', 'Which of these cannot be a dictionary key?', undefined, ['A list', 'A string', 'An int', 'A tuple of strings'], 0, 'Keys must be immutable, and a list can change.'),
  q('odd-lengths', 'dictionaries', PRINTS, 'text = "we all scream for ice cream"\nseen = {}\nfor word in text.split():\n    n = len(word)\n    if n % 2 == 0:\n        continue\n    seen[n] = seen.get(n, 0) + 1\nprint(len(seen), seen)', ['2 {3: 3, 5: 1}', '3 {3: 3, 5: 1, 6: 1}', '2 {3: 1, 5: 1}', NONE], 0, 'The lengths are 2, 3, 6, 3, 3, 5. Even ones are skipped.'),
  q('nested-break', 'for-loops', PRINTS, 'total = 0\nfor i in range(3):\n    for j in range(3):\n        if j == i:\n            break\n        total += 10 * i + j\nprint(total)', ['51', '21', '63', NONE], 0, 'i = 1 adds 10. i = 2 adds 20 and 21. The total is 51.'),
  q('pairs-index', 'dictionaries', PRINTS, 'seats = [("A", 4), ("B", 1), ("A", 9)]\nrows = {}\nfor pair in seats:\n    if pair[0] not in rows:\n        rows[pair[0]] = [pair[1]]\n    else:\n        rows[pair[0]].append(pair[1])\nprint(rows)', ["{'A': [4, 9], 'B': [1]}", "{'A': [9], 'B': [1]}", "{'A': 13, 'B': 1}", NONE], 0, 'Each row letter maps to a list of its seat numbers.'),
  q('from-binary', 'basics', 'What is the binary number 101110 in decimal?', undefined, ['46', '42', '54', '47'], 0, '32 + 8 + 4 + 2 = 46.'),
  q('small-1', 'for-loops', 'This should print the lowest temperature, 48. What goes in blank 1?', SMALL, ['temps[0]', '0', '[]', 'None'], 0, 'Start with the first item. Starting at 0 would stay 0.'),
  q('small-2', 'for-loops', 'This should print the lowest temperature, 48. What goes in blank 2?', SMALL, ['temps', 'range(temps)', 'lowest', 'len(temps)'], 0, 'Loop over the values themselves.'),
  q('small-3', 'for-loops', 'This should print the lowest temperature, 48. What goes in blank 3?', SMALL, ['t < lowest', 't > lowest', 'lowest < t', 't == lowest'], 0, 'Replace the lowest only when this value is smaller.'),
  q('rows-1', 'for-loops', 'Each row should print up to, not including, its first -1. What goes in blank 1?', ROWS, ['row', 'grid', 'range(row)', 'grid[row]'], 0, 'The inner loop goes over the numbers in one row.'),
  q('rows-2', 'for-loops', 'Each row should print up to, not including, its first -1. What goes in blank 2?', ROWS, ['n == -1', 'row == -1', 'n != -1', 'n > -1'], 0, 'Act when this number is the marker.'),
  q('rows-3', 'for-loops', 'Each row should print up to, not including, its first -1. What goes in blank 3?', ROWS, ['break', 'continue', 'return', 'pass'], 0, 'break ends this row only.'),
  q('drop-letters', 'strings-lists', PRINTS, 'def squeeze(words):\n    for word in words:\n        out = ""\n        for ch in word:\n            if ch not in "st":\n                out += ch\n        print(out, end=" ")\n\nsqueeze(["test", "stars", "cat"])', ['e ar ca', 'tt str t', 'e tar cat', NONE], 0, 'Every s and t is left out of each word.'),
  q('read-n', 'files', PRINTS, 'source = open("poem.txt")\npart = source.read(8)\nsource.close()\nprint(len(part))', ['8', '2', '30', NONE], 0, 'read(8) reads at most 8 characters.', { 'poem.txt': 'soft rain\non the old tin roof\n' }),
  q('count-case', 'files', PRINTS, 'source = open("log.txt")\nresult = ""\nfor line in source:\n    result = result + str(line.count("ok"))\nsource.close()\nprint(result)', ['201', '3', '211', NONE], 0, 'count is case sensitive, so "OK" does not count. The lines give 2, 0 and 1, joined as text.', { 'log.txt': 'ok and ok\nOK then\nlooks fine\n' }),
  q('negative-key', 'dictionaries', 'What happens here?', 'medals = {1: "gold", 2: "silver"}\nprint(medals[-1])', ['KeyError', 'It prints silver.', 'It prints gold.', 'IndexError'], 0, 'A dictionary is looked up by key, not position. -1 is not a key.'),
  q('punct', 'str-methods', PRINTS, 'import string\n\ncount = 0\nfor ch in "Wait, what?! OK.":\n    if ch in string.punctuation:\n        count += 1\nprint(count)', ['4', '3', '6', NONE], 0, 'The comma, question mark, exclamation point and period.'),
  q('early-return', 'while-loops', 'The user types 3, then 8, then 10. What does this print?', 'def first_even():\n    n = 1\n    while n % 2 == 1:\n        n = int(input())\n        return n\n\nprint(first_even())', ['3', '8', '10', NONE], 0, 'return is inside the loop, so the function returns after the first number.'),
  q('dict-access', 'dictionaries', 'How do you get a value out of a dictionary?', undefined, ['By its key', 'By its position number', 'With .find()', 'With .index()'], 0, 'd[key] looks a value up by key.'),
  q('dict-braces', 'dictionaries', 'Which creates an empty dictionary?', undefined, ['{}', '[]', '()', '""'], 0, '{} is a dictionary, [] a list, () a tuple and "" a string.'),
  q('max-keys', 'dictionaries', PRINTS, 'ages = {"zed": 4, "amy": 30}\nprint(max(ages))', ['zed', 'amy', '30', 'zed 4'], 0, 'max() of a dictionary compares the keys, not the values. "zed" is the later word.'),
  q('keys-print', 'dictionaries', PRINTS, 'stock = {"tea": 2, "jam": 5}\nprint(stock.keys())', ["dict_keys(['tea', 'jam'])", "['tea', 'jam']", "('tea', 'jam')", "{'tea', 'jam'}"], 0, '.keys() is its own kind of object, and printing it says so. list(stock) gives a plain list.'),
  q('sorted-back', 'dictionaries', PRINTS, 'scores = {"bo": 7, "al": 9, "cy": 8}\nprint(sorted(scores, reverse=True))', ["['cy', 'bo', 'al']", "['al', 'bo', 'cy']", '[9, 8, 7]', "['al', 'cy', 'bo']"], 0, 'sorted() of a dictionary sorts its keys, and reverse=True goes from last to first.'),
  q('nested-read', 'dictionaries', PRINTS, 'marks = {"ana": {"art": 88, "gym": 91}, "raj": {"art": 75}}\nmarks["raj"]["gym"] = 80\nprint(marks["ana"]["art"] + marks["raj"]["gym"])', ['168', '163', 'KeyError', '8880'], 0, 'The first key picks the inner dictionary, the second picks a value inside it. The new "gym" key is added before it is read.'),
  q('method-call', 'classes', PRINTS, 'class Cart:\n    def __init__(self):\n        self.items = [3, 4]\n    def total(self):\n        return sum(self.items)\n    def report(self):\n        return "total " + str(self.total())\n\nprint(Cart().report())', ['total 7', 'total 34', 'NameError', 'total [3, 4]'], 0, 'A method calls another on the same object with self.total().'),
  q('same-values', 'classes', PRINTS, 'class Coin:\n    def __init__(self):\n        self.value = 5\n\na = Coin()\nb = Coin()\nprint(a == b, a.value == b.value)', ['False True', 'True True', 'False False', 'True False'], 0, 'Two objects are two different things even with the same values. Their attributes can still be equal.'),
];
