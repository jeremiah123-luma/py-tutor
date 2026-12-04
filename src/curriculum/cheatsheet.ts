// The Cheat sheet: every rule and trap per topic, short, for the night before. Every row with code is run in real
// Python by tests/cheatsheet.test.ts and must print exactly `out`, so the sheet can never be wrong.
import type { ConceptId } from '../types';

export interface CheatRow {
  /** Up to 7 lines of Python, written the way the course writes it. Leave out for a plain note row. */
  code?: string;
  /** Files the code reads, already there when it runs (shown above the code). */
  files?: Record<string, string>;
  /** Exactly what `code` prints (required when there is code). */
  out?: string;
  /** What to remember, in plain words, 80 characters at most. */
  note: string;
  /** A trap students fall into (shown under the topic's "Traps" heading). */
  trap?: boolean;
}

export interface CheatSection {
  concept: ConceptId;
  rows: CheatRow[];
}

// The big three first (dictionaries, files, classes), then the rest in course order.
export const cheatsheet: CheatSection[] = [
  {
    concept: 'dictionaries',
    rows: [
      {
        code: 'prices = {"apples": 1.99, "oranges": 1.49}\nprint(prices["apples"], len(prices))',
        out: '1.99 2',
        note: 'Curly braces make it. Square brackets look up a key. len() counts the entries',
      },
      {
        code: 'prices = {"bananas": 1.49}\nprices["bananas"] = 1.69\nprint(prices)',
        out: '{\'bananas\': 1.69}',
        note: 'd[key] = value adds a new key, or replaces the old value. It never adds to it',
        trap: true,
      },
      {
        code: 'd = {"Ahmad": 1, "Jane": 42}\ndel d["Ahmad"]\nprint(d)',
        out: '{\'Jane\': 42}',
        note: 'del removes the entry, key and value together',
      },
      {
        code: 'd = {"Ahmad": 1, "Jane": 42}\nprint("Jane" in d, 42 in d)',
        out: 'True False',
        note: 'in looks at keys only, never at values',
        trap: true,
      },
      {
        code: 'd = {"Ahmad": 1, "Jane": 42}\nprint(d.get("Jane", "N/A"), d.get("Chad", "N/A"))',
        out: '42 N/A',
        note: 'get() never crashes: a missing key gives the default',
      },
      { note: 'd["Chad"], del d["Chad"] and d.pop("Chad") crash if Chad is not a key (KeyError)', trap: true },
      {
        code: 'd = {"Ahmad": 1, "Jane": 42}\nd.update({"John": 50, "Jane": 7})\nprint(d.pop("Ahmad"), d)',
        out: '1 {\'Jane\': 7, \'John\': 50}',
        note: 'update() copies entries in (same key: replaced). pop() removes and returns',
      },
      {
        code: 'cal = dict(Coke=90, Pepsi=94)\nfor soda, calories in cal.items():\n    print(soda, calories)',
        out: 'Coke 90\nPepsi 94',
        note: 'items() gives the key and the value together, in the order they were added',
      },
      {
        code: 'cal = dict(Pepsi=94, Coke=90)\nprint(list(cal.values()), sorted(cal))',
        out: '[94, 90] [\'Coke\', \'Pepsi\']',
        note: 'values() is a view, not a list: wrap it in list(). sorted(d) sorts the keys',
      },
      {
        code: 'd = {"Ana": 90, "Zed": 5}\nprint(max(d), max(d.values()))',
        out: 'Zed 90',
        note: 'max(d) gives the biggest key, not the biggest value. Use max(d.values())',
        trap: true,
      },
      {
        code: 'tally = {}\nfor v in ["yes", "no", "yes"]:\n    tally[v] = tally.get(v, 0) + 1\nprint(tally)',
        out: '{\'yes\': 2, \'no\': 1}',
        note: 'Counting: get(v, 0) + 1 works for a new key. Plain tally[v] += 1 is a KeyError',
      },
      {
        code: 'scores = {"Ana": [90, 85]}\nscores["Ana"].append(100)\nprint(scores["Ana"][0], len(scores["Ana"]), len(scores))',
        out: '90 3 1',
        note: 'A value can be a list: the key gets the list, then [0] or append() works on it',
      },
      { note: 'Adding or deleting keys inside for k in d: crashes. Loop over list(d) instead', trap: true },
      {
        code: 'seats = {}\nseats[(1, 2)] = "Ana"\nseats[tuple([3, 1])] = "Ben"\nprint(seats[(1, 2)], len(seats))',
        out: 'Ana 2',
        note: 'A tuple can be a key. A list can\'t: d[[1, 2]] is TypeError (unhashable)',
        trap: true,
      },
    ],
  },
  {
    concept: 'files',
    rows: [
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'f = open("pets.txt")\ntext = f.read()\nf.close()\nprint(text)',
        out: 'cat\ndog',
        note: 'open(name) opens a file to read. f.read() gives the whole file as one string',
      },
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'f = open("pets.txt")\nfirst = f.readline()\nf.close()\nprint(len(first), len(first.strip()))',
        out: '4 3',
        note: 'readline() keeps the "\\n": the line "cat\\n" is 4 long. strip() cuts it off',
        trap: true,
      },
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'f = open("pets.txt")\nlines = f.readlines()\nf.close()\nprint(lines)',
        out: '[\'cat\\n\', \'dog\\n\']',
        note: 'readlines() gives a list of strings, one per line, each still ending in "\\n"',
      },
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'f = open("pets.txt")\nfor line in f:\n    print(line.strip())\nf.close()',
        out: 'cat\ndog',
        note: 'for line in f: hands you one line per pass and ends when the file runs out',
      },
      {
        code: 'line = "cat\\n"\nprint(line)\nprint(line.strip())',
        out: 'cat\n\ncat',
        note: 'print(line) leaves a blank line: the line has "\\n" and print() adds one more',
        trap: true,
      },
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'f = open("pets.txt")\nprint(f.read(2))\nrest = f.read()\nprint(len(rest), len(f.read()))\nf.close()',
        out: 'ca\n6 0',
        note: 'read(n) reads n characters from the cursor. The cursor never jumps back up',
        trap: true,
      },
      {
        files: { 'mydata.txt': '105\n65\n' },
        code: 'f = open("mydata.txt")\ntotal = 0\nfor ln in f:\n    total += int(ln)\nf.close()\nprint(total)',
        out: '170',
        note: 'Every line is a string. int() ignores the newline, so int("105\\n") is 105',
      },
      {
        code: 'name, score = "Ana,90\\n".strip().split(",")\nprint(name, int(score) + 5)',
        out: 'Ana 95',
        note: 'strip(), then split(","): two names catch the two pieces. int() makes a number',
      },
      {
        files: { 'list.txt': 'milk\n' },
        code: 'f = open("list.txt", "w")\nf.write("eggs\\n")\nf.close()\nf = open("list.txt")\nprint(f.read())\nf.close()',
        out: 'eggs',
        note: '"w" erases the file the moment you open it: milk is gone',
        trap: true,
      },
      {
        files: { 'list.txt': 'milk\n' },
        code: 'f = open("list.txt", "a")\nf.write("eggs\\n")\nf.close()\nf = open("list.txt")\nprint(f.read())\nf.close()',
        out: 'milk\neggs',
        note: '"a" keeps what is there and adds to the end',
      },
      {
        code: 'f = open("log.txt", "w")\nf.write("first")\nf.write("second")\nf.close()\nf = open("log.txt")\nprint(f.read())\nf.close()',
        out: 'firstsecond',
        note: 'write() never starts a new line for you. Add "\\n" yourself, and close()',
        trap: true,
      },
      {
        code: 'f = open("log.txt", "w")\nn = f.write("hi\\n")\nf.close()\nprint(n)',
        out: '3',
        note: 'write() returns how many characters it wrote. f.write(42) crashes: strings only',
        trap: true,
      },
      { note: 'Modes: "r" read (the default, same as "rt"), "w" write, "a" append, "r+" both' },
      {
        files: { 'pets.txt': 'cat\ndog\n' },
        code: 'def count_lines(name):\n    f = open(name)\n    n = len(f.readlines())\n    f.close()\n    return n\nprint(count_lines("pets.txt"))',
        out: '2',
        note: 'File name as a parameter: open(name), not open("name"). Close before return',
      },
    ],
  },
  {
    concept: 'classes',
    rows: [
      {
        code: 'class Time:\n    def __init__(self):\n        self.hours = 0\nmy_time = Time()\nprint(my_time.hours)',
        out: '0',
        note: 'Time() makes the object, then __init__ fills it in. You never call __init__',
      },
      {
        code: 'class Student:\n    def __init__(self, name="Unknown"):\n        self.name = name\na = Student("Ana")\nb = Student()\nprint(a.name, b.name)',
        out: 'Ana Unknown',
        note: 'Values fill the slots after self, in order. Leave one out: the default is used',
      },
      {
        code: 'class Employee:\n    def __init__(self):\n        self.wage = 10\n    def calculate_pay(self, hours):\n        return self.wage * hours\nalice = Employee()\nprint(alice.calculate_pay(3))',
        out: '30',
        note: 'The call skips self: Python fills it in. A return prints nothing without print()',
      },
      {
        code: 'class Counter:\n    def __init__(self):\n        self.count = 0\n        count = 5\nc = Counter()\nprint(c.count)',
        out: '0',
        note: 'Plain count = 5 is a local variable, gone after the method. self.count stays',
        trap: true,
      },
      { note: '__init__ does not make the object and never returns it. No return in __init__', trap: true },
      {
        code: 'class Time:\n    def __init__(self):\n        self.hours = 0\ntime1 = Time()\ntime2 = Time()\ntime1.hours = 7\nprint(time1.hours, time2.hours)',
        out: '7 0',
        note: 'Each Time() is a separate object. Changing one never touches the other',
      },
      {
        code: 'class Time:\n    def __init__(self):\n        self.hours = 0\ntime1 = Time()\ntime3 = time1\ntime3.hours = 9\nprint(time1.hours)',
        out: '9',
        note: 'time3 = time1 makes no new object: one object, two names. Only Time() makes one',
        trap: true,
      },
      {
        code: 'class Time:\n    """ A time of day """\n    gmt_offset = 0\ntime1 = Time()\ntime2 = Time()\nTime.gmt_offset = -8\nprint(Time.gmt_offset, time1.gmt_offset, time2.gmt_offset)',
        out: '-8 -8 -8',
        note: 'Class data (class attribute): outside every method, shared. Read Time.x or obj.x',
      },
      {
        code: 'class Time:\n    gmt_offset = 0\ntime1 = Time()\ntime1.gmt_offset = -8\nprint(Time.gmt_offset, time1.gmt_offset)',
        out: '0 -8',
        note: 'time1.gmt_offset = -8 does not change the shared value. It gives time1 its own',
        trap: true,
      },
      { note: 'self.grades = [] inside __init__ gives each object its own fresh list' },
      {
        code: 'class Seat:\n    def __init__(self):\n        self.name = ""\nseats = [Seat(), Seat()]\nseats[1].name = "Ana"\nprint(seats[1].name, len(seats))',
        out: 'Ana 2',
        note: 'A list can hold objects: pick one out with [ ] first, then use the dot',
      },
      {
        code: 'class Book:\n    def __init__(self, title, pages):\n        self.title = title\n        self.pages = int(pages)\nparts = "Dune,412\\n".strip().split(",")\nbook = Book(parts[0], parts[1])\nprint(book.title, book.pages + 1)',
        out: 'Dune 413',
        note: 'Each line of a file: strip(), split(","), then hand the pieces to the class',
      },
      { note: 'Make the empty list once, before the loop. Inside, it is emptied on every line', trap: true },
      {
        code: 'class Stop:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n    def gap_to(self, other):\n        return (other.x - self.x, other.y - self.y)\nprint(Stop(1, 2).gap_to(Stop(4, 6)))',
        out: '(3, 4)',
        note: 'A method can take another object (other), read other.x, and return a tuple',
      },
    ],
  },
  {
    concept: 'basics',
    rows: [
      {
        code: 'laps = 4\nlaps += 3\nprint(laps)',
        out: '7',
        note: 'Read = as gets. The right side is worked out first. += 3 means: goes up by 3',
      },
      {
        code: 'print("Score:", 7, end=" ")\nprint("done")',
        out: 'Score: 7 done',
        note: 'Commas put a space between items. end=" " keeps the next print on the same line',
      },
      {
        code: 'print("one\\ttwo\\nthree")',
        out: 'one\ttwo\nthree',
        note: 'Inside quotes, \\n starts a new line and \\t is a tab',
      },
      {
        code: 'city = "Newark"\nprint(city, "city")',
        out: 'Newark city',
        note: 'Quotes change the meaning: print("city") shows the word city, not the value',
        trap: true,
      },
      {
        code: 'print("12" + "30", int("12") + int("30"))',
        out: '1230 42',
        note: 'input() always gives a string, and + glues strings. Convert with int() first',
        trap: true,
      },
      {
        code: 'print(int("7") + 1, float("7"), type(7.0))',
        out: '8 7.0 <class \'float\'>',
        note: 'int() makes a whole number, float() a number with a decimal point',
      },
      { note: 'int("3.5") crashes (ValueError). Use float() for text with a decimal point', trap: true },
      {
        code: 'print(6 / 2, 7 // 2, 7 % 2)',
        out: '3.0 3 1',
        note: '/ always gives a float, even 6 / 2. // rounds down. % gives the remainder',
        trap: true,
      },
      {
        code: 'print(187 // 60, 187 % 60)',
        out: '3 7',
        note: '187 seconds: // 60 is the 3 full minutes, % 60 is the 7 seconds left over',
      },
      {
        code: 'print(2 + 3 * 4, (2 + 3) * 4, 2 ** 3)',
        out: '14 20 8',
        note: 'Order: parentheses, then **, then * and /, then + and -',
      },
      {
        code: 'x = 4\nprint(-x ** 2, (-x) ** 2)',
        out: '-16 16',
        note: '** goes before a minus sign in front: -x ** 2 is -16. Write (-x) ** 2 for 16',
        trap: true,
      },
      {
        code: 'km = 42.1558\nprint(f"{km:.2f} km")',
        out: '42.16 km',
        note: ':.2f shows 2 digits after the decimal point. The last digit is rounded',
      },
      {
        code: 'print(abs(-7), min(4, -2, 9), int(2.9), int(), 2 + 3.0)',
        out: '7 -2 2 0 5.0',
        note: 'abs() drops the sign. min() takes many values. int(2.9) cuts decimals',
      },
      { note: 'A byte is 8 bits. Binary places are 8 4 2 1, so 1011 is 8 + 2 + 1 = 11' },
    ],
  },
  {
    concept: 'strings-lists',
    rows: [
      {
        code: 'city = "Newark"\nprint(city[0], city[-1], len(city))',
        out: 'N k 6',
        note: 'Indexes start at 0. [-1] is the last character. len() counts them',
      },
      {
        code: 'date = "2026-12-19"\nprint(date[5:7], date[:4], date[8:])',
        out: '12 2026 19',
        note: 'The end index is left out: [5:7] is 2 characters. An empty side goes to the edge',
        trap: true,
      },
      { note: '"Age: " + 19 crashes: + only glues text to text. Use "Age: " + str(19)', trap: true },
      {
        code: 'x = 1234.5\nprint(f"{x:.2f} {x:,.2f} {7:03d}")',
        out: '1234.50 1,234.50 007',
        note: 'The format goes inside the braces, after the colon',
      },
      {
        code: 'temps = [70, 75, 80]\ntemps[0] = 68\nprint(temps, temps[-1])',
        out: '[68, 75, 80] 80',
        note: 'A list is mutable: its elements can change. A string is not',
      },
      {
        code: 'nums = [3, 1, 2]\nnums.append(9)\nprint(nums.pop(0), nums)',
        out: '3 [1, 2, 9]',
        note: 'append() adds to the end. pop(i) removes the element at i and hands it back',
      },
      {
        code: 'nums = [3, 1, 2]\nx = nums.sort()\nprint(x, nums)',
        out: 'None [1, 2, 3]',
        note: 'sort() changes the list itself and hands back None. Never write x = nums.sort()',
        trap: true,
      },
      {
        code: 'nums = [5, 7, 5]\nnums.remove(5)\nprint(nums)',
        out: '[7, 5]',
        note: 'remove(x) takes out the first x only. del nums[i] removes by position',
      },
      {
        code: 'nums = [3, 1, 2]\nprint(min(nums), max(nums), sum(nums), len(nums))\nprint(3 * "ab", 2 * [0])',
        out: '1 3 6 3\nababab [0, 0]',
        note: 'min(), max(), sum() and len() work on a whole list. * repeats a string or list',
      },
      {
        code: 'due = 2026, 12, 19\nprint(due[0], len(due), 2 * (1, 2))',
        out: '2026 3 (1, 2, 1, 2)',
        note: 'Commas make a tuple. It can\'t change and has no append() (AttributeError)',
      },
      {
        code: 'pets = ["cat", "dog"]\nsame = pets\nprint(same is pets, pets[:] is pets)',
        out: 'True False',
        note: 'same = pets is one list with two names. pets[:] makes a real copy',
        trap: true,
      },
      {
        code: 'a = [1, 2]\nb = [1, 2]\nprint(a == b, a is b)',
        out: 'True False',
        note: '== asks: same contents? is asks: the very same object?',
      },
      {
        code: 'print("cat" in ["cat", "dog"], "ew" in "Newark", 5 not in (1, 2))',
        out: 'True True True',
        note: 'in and not in check membership in a list, a tuple, or a string',
      },
      {
        code: 'words = "3 4".split()\nprint(words, int(words[0]) + int(words[1]))',
        out: '[\'3\', \'4\'] 7',
        note: 'input().split() gives a list of strings. Convert each one before doing math',
      },
    ],
  },
  {
    concept: 'branching',
    rows: [
      {
        code: 'if 3 > 5:\n    print("inside")\nprint("after")',
        out: 'after',
        note: 'if condition: runs only its indented code block. The next line runs either way',
      },
      {
        code: 'battery = 20\nprint(battery < 20, battery <= 20)',
        out: 'False True',
        note: 'The edge: at exactly 20, battery < 20 is False. Use <= to include 20',
        trap: true,
      },
      { note: 'if answer = "Yes": is a syntax error. = stores a value, == asks: are they equal?', trap: true },
      {
        code: 'speed = 5\nif speed < 10:\n    print("Calm")\nelif speed < 60:\n    print("Windy")\nelse:\n    print("Storm")',
        out: 'Calm',
        note: 'if / elif / else: Python tests top to bottom and runs only the first True branch',
      },
      { note: 'Order matters in elif: put speed < 60 above speed < 10 and 5 never gets past it', trap: true },
      { note: 'Separate ifs are each checked on their own, so more than one can run' },
      {
        code: 'print(True and False, True or False, not True)',
        out: 'False True False',
        note: 'and needs both sides True. or needs at least one. not flips it',
      },
      {
        code: 'x = 12\nprint(x < 1 and x > 10, x < 1 or x > 10, 1 <= x <= 10)',
        out: 'False True False',
        note: 'Out of range needs or. x < 1 and x > 10 is always False: no number is both',
        trap: true,
      },
      {
        code: 'answer = "Venus"\nif answer == "Mercury" or "mercury":\n    print("Correct")',
        out: 'Correct',
        note: 'It reads as (answer == "Mercury") or "mercury", which always passes',
        trap: true,
      },
      {
        code: 'print(True or False and False, 2 + 3 > 4)',
        out: 'True True',
        note: 'Order: arithmetic, comparisons, not, and, or. When unsure, add parentheses',
      },
      {
        code: 'raining = True\nif raining:\n    print("umbrella")',
        out: 'umbrella',
        note: 'A Boolean needs no == True. if raining: is enough',
      },
      {
        code: 'print("Yes" == "yes", "Yes" != "yes", "ana" in ["ana", "ben"])',
        out: 'False True True',
        note: 'Strings must match exactly: capitals count',
      },
      { note: 'An else belongs to the if it lines up with. Check the indentation' },
    ],
  },
  {
    concept: 'for-loops',
    rows: [
      {
        code: 'for ch in "hi":\n    print(ch)',
        out: 'h\ni',
        note: 'The body runs once for each item: each list element or each character',
      },
      {
        code: 'for i in range(3):\n    print(i, end=",")',
        out: '0,1,2,',
        note: 'range(3) is 0, 1, 2. The end number is never made: 1 through 10 is range(1, 11)',
        trap: true,
      },
      {
        code: 'for i in range(10, 0, -5):\n    print(i, end=",")',
        out: '10,5,',
        note: 'range(start, end, step). A negative step counts down',
      },
      {
        code: 'pets = ["cat", "dog"]\nfor i in range(len(pets)):\n    print(i, pets[i])',
        out: '0 cat\n1 dog',
        note: 'range(len(x)) gives the positions, so x[i] can read or change an element',
      },
      { note: 'n = 0 inside for n in nums: does not change the list. Use nums[i] = 0', trap: true },
      {
        code: 'total = 0\nfor n in [4, 5, 6]:\n    total += n\nprint(total)',
        out: '15',
        note: 'Start total = 0 before the loop. Inside the loop it goes back to 0 on every pass',
        trap: true,
      },
      { note: 'Removing while looping skips one. Appending never ends. Loop over nums[:]', trap: true },
      {
        code: 'nums = [-5, -2, -9]\nbig = nums[0]\nfor n in nums:\n    if n > big:\n        big = n\nprint(big, max(nums))',
        out: '-2 -2',
        note: 'Biggest by hand: start at nums[0], not 0 (negatives lose). Exams may ban max()',
      },
      {
        code: 'for p in (2, 4):\n    print(p, end="!!!")',
        out: '2!!!4!!!',
        note: 'A tuple loops like a list. end= can be any string, like "!!!"',
      },
      {
        code: 'grid = [[1, 2], [3, 4]]\nprint(grid[1][0], grid[0], len(grid))',
        out: '3 [1, 2] 2',
        note: 'grid[r][c]: the row first, then the column',
      },
      {
        code: 'for row in [[1, 2], [3, 4]]:\n    for item in row:\n        print(item, end=",")',
        out: '1,2,3,4,',
        note: 'Nested loops: the inner loop runs all the way through for each outer pass',
      },
      {
        code: 'import math\nprint(math.sqrt(64), math.ceil(2.1), math.floor(2.9))',
        out: '8.0 3 2',
        note: 'sqrt gives a float. ceil rounds up, floor rounds down',
      },
      { note: 'After import math, write math.sqrt(64). Plain sqrt(64) is a NameError', trap: true },
      {
        code: 'import random\nrandom.seed(4)\nprint(1 <= random.randint(1, 6) <= 6, 0 <= random.randrange(6) <= 5)',
        out: 'True True',
        note: 'randint(1, 6) can give 6. randrange(6) stops at 5, like range',
        trap: true,
      },
    ],
  },
  {
    concept: 'functions',
    rows: [
      {
        code: 'def area(w, h):\n    return w * h\nprint(area(3, 4))',
        out: '12',
        note: 'Parameters catch the arguments in order. return hands the answer back',
      },
      {
        code: 'def show(x):\n    print(x)\nprint(show(5))',
        out: '5\nNone',
        note: 'Printing is not returning. No return means the function hands back None',
        trap: true,
      },
      { note: 'show(5) * 2 crashes when show() only prints: None times 2 is an error', trap: true },
      { note: 'return ends the function at once. Inside a loop, it answers on the first pass', trap: true },
      {
        code: 'def min_max(nums):\n    return min(nums), max(nums)\nprint(min_max([3, 1, 2]))',
        out: '(1, 3)',
        note: 'return a, b hands back one tuple. lo, hi = min_max(nums) takes it apart',
      },
      { note: 'lo, hi, mid = min_max(nums) crashes: the names must match the number of values', trap: true },
      { code: 'print(abs(min(-3, 2)))', out: '3', note: 'Nested calls run inside out: min() first, then abs()' },
      {
        code: 'def ring_cost(size, stones):\n    pass\nprint(ring_cost(5, 3))',
        out: 'None',
        note: 'pass holds a spot in a function stub. It runs, but hands back None',
      },
      {
        code: 'bonus = 5\ndef try_to_change():\n    bonus = 99\ntry_to_change()\nprint(bonus)',
        out: '5',
        note: 'bonus = 99 inside a function makes a new local. The global bonus does not change',
        trap: true,
      },
      {
        code: 'count = 0\ndef bump():\n    global count\n    count = count + 1\nbump()\nprint(count)',
        out: '1',
        note: 'global count as the first line lets the function change the global count',
      },
      { note: 'Each call has its own local namespace. Lookup: local, then global, then builtins' },
      {
        code: 'def add_zero(nums):\n    nums.append(0)\nscores = [1]\nadd_zero(scores)\nprint(scores)',
        out: '[1, 0]',
        note: 'A list passed in is the same list: append() inside changes it outside too',
      },
      { note: 'To keep the original list safe, work on a copy inside: nums[:]' },
      { note: 'The def must come before the call: Python reads top to bottom' },
    ],
  },
  {
    concept: 'str-methods',
    rows: [
      {
        code: 'team = "nEW yORK"\nprint(team.upper(), team.lower(), team.capitalize(), team.title())',
        out: 'NEW YORK new york New york New York',
        note: 'upper, lower, capitalize (first letter only), title (first letter of each word)',
      },
      {
        code: 's = "hi"\ns.upper()\nprint(s)',
        out: 'hi',
        note: 'Strings are immutable: a method returns a new string. Save or print the result',
        trap: true,
      },
      {
        code: 's = "banana"\nprint(s.find("a"), s.find("a", 2), s.rfind("a"), s.find("z"))',
        out: '1 3 5 -1',
        note: 'find(x, start) looks from start, rfind(x) finds the last. Missing gives -1',
        trap: true,
      },
      {
        code: 'email = "ana@njit.edu"\nprint(email.index("@"), email.count("n"))',
        out: '3 2',
        note: 'index() finds like find(), but a missing value crashes (ValueError)',
        trap: true,
      },
      {
        code: 'name = "Notes.txt"\nprint(name.startswith("no"), name.endswith(".txt"), "te" in name)',
        out: 'False True True',
        note: 'startswith(), endswith(), in and == answer True or False. Capitals count',
      },
      {
        code: 's = "a-b-c"\nprint(s.replace("-", "+"), s.replace("-", "+", 1))',
        out: 'a+b+c a+b-c',
        note: 'replace(old, new) changes every old. A third value limits how many',
      },
      {
        code: 'raw = "  hi there \\n"\nprint(raw.strip() + "!", "(hey!)".strip("()!"))',
        out: 'hi there! hey',
        note: 'strip() trims both ends, never the middle. strip("()!") trims those instead',
      },
      {
        code: 'import string\nfor w in "Hi, you!".split():\n    print(w.strip(string.punctuation))',
        out: 'Hi\nyou',
        note: 'import string: w.strip(string.punctuation) cleans one word at a time',
      },
      {
        code: 'print("42".isdigit(), "-3".isdigit(), "20.5".isdigit())',
        out: 'True False False',
        note: 'isdigit() is True only if every character is 0 to 9: "-3" and "20.5" fail',
        trap: true,
      },
      {
        code: 'print("abc1".isalnum(), "abc1".isalpha(), "ABC".isupper(), " ".isspace())',
        out: 'True False True True',
        note: 'isalnum: letters or digits. isalpha: letters only. isupper/islower. isspace',
      },
      {
        code: 's = "abc"\nif s.isdigit:\n    print("always runs")',
        out: 'always runs',
        note: 'Keep the (). Without them the question is never asked and the if always passes',
        trap: true,
      },
      {
        code: 'print("a b  c".split(), "a b  c".split(" "))',
        out: '[\'a\', \'b\', \'c\'] [\'a\', \'b\', \'\', \'c\']',
        note: 'split() handles extra spaces. split(" ") leaves an empty "" between two spaces',
        trap: true,
      },
      {
        code: 'print("-".join(["a", "b", "c"]), " ".join(["hi", "you"]))',
        out: 'a-b-c hi you',
        note: 'join: separator first, list inside. ", ".join([1, 2]) crashes: strings only',
      },
      {
        code: 'print("{} is {}".format("Ana", 19), "{:.2f}".format(2.5))\nprint("It\\\'s\\tok")',
        out: 'Ana is 19 2.50\nIt\'s\tok',
        note: 'format() fills each {} in order. {:.2f}: 2 decimals. \\\' \\" \\n \\t are escapes',
      },
    ],
  },
  {
    concept: 'while-loops',
    rows: [
      {
        code: 'while 10 < 5:\n    print("never")\nprint("done")',
        out: 'done',
        note: 'The condition is checked before each pass. False at the start: no passes at all',
      },
      {
        code: 'i = 0\nwhile i < 3:\n    print(i, end=",")\n    i += 1',
        out: '0,1,2,',
        note: 'Counting with while: start i before the loop, change it inside the body',
      },
      { note: 'Nothing in the body changes the condition? It never stops: an infinite loop', trap: true },
      { note: 'while i <= 3 makes one more pass than while i < 3. Check the edge', trap: true },
      {
        code: 'left = ["a", "b", "c"]\nwhile len(left) > 0:\n    print(left.pop(), end=",")',
        out: 'c,b,a,',
        note: 'Can\'t tell the number of passes ahead of time? while. Know it? for',
      },
      {
        code: 'a, b = 1, 2\nwhile b < 10:\n    a, b = b, a + b\nprint(a, b)',
        out: '8 13',
        note: 'a, b = b, a + b works out the right side from the old values first',
      },
      {
        code: 'while True:\n    print("one pass")\n    break',
        out: 'one pass',
        note: 'while True: keeps going until a break',
      },
      {
        code: 'for n in [1, 2, 3]:\n    print(n, end=",")\n    break',
        out: '1,',
        note: 'break leaves the whole loop at once',
      },
      { note: 'continue gives up on one pass. break gives up on the whole loop', trap: true },
      { note: 'Sentinel: check for the stop value before you use it, or it gets treated as data', trap: true },
      { note: 'A return inside the loop body ends the function on the first pass', trap: true },
      {
        code: 'for row in range(2):\n    for col in range(3):\n        print(row, col, end="|")',
        out: '0 0|0 1|0 2|1 0|1 1|1 2|',
        note: 'The inner loop starts over on every pass of the outer loop: 2 x 3 = 6 passes',
      },
      {
        code: 'n = 187\nprint(n % 10, n // 10)',
        out: '7 18',
        note: 'n % 10 is the last digit. n // 10 drops the last digit',
      },
      {
        code: 'print(ord("a"), chr(98), chr(ord("a") + 2))',
        out: '97 b c',
        note: 'ord() gives the number for a character. chr() goes back the other way',
      },
    ],
  },
  {
    concept: 'exceptions',
    rows: [
      {
        code: 'try:\n    print(int("ten"))\nexcept ValueError:\n    print("not a number")',
        out: 'not a number',
        note: 'A line in try that fails jumps to except. The program keeps going',
      },
      {
        code: 'try:\n    print("a")\n    n = int("ten")\n    print("b")\nexcept ValueError:\n    print("c")',
        out: 'a\nc',
        note: 'After the failing line, the rest of try is skipped. Lines that ran stay done',
        trap: true,
      },
      {
        code: 'try:\n    print(int("3.5"))\nexcept ValueError:\n    print(float("3.5"))',
        out: '3.5',
        note: 'int("3.5") raises ValueError too. float("3.5") reads it fine',
        trap: true,
      },
      {
        code: 'prices = {"tea": 3}\ntry:\n    print(prices["pie"])\nexcept KeyError as e:\n    print("No price for", e)',
        out: 'No price for \'pie\'',
        note: 'as e gives the error a name. For a KeyError, print(e) shows the missing key',
      },
      {
        code: 'try:\n    print(10 / 0)\nexcept ValueError:\n    print("bad value")\nexcept Exception as ex:\n    print(ex)',
        out: 'division by zero',
        note: 'Only the first matching except runs. except Exception as ex: goes last',
      },
      {
        code: 'nums = [1, 2]\ntry:\n    print(nums[9])\nexcept:\n    print("something went wrong")',
        out: 'something went wrong',
        note: 'Bare except: catches every kind (here IndexError). Naming one is more precise',
      },
      {
        code: 'try:\n    f = open("coffee.txt")\nexcept FileNotFoundError:\n    print("No file named coffee.txt")',
        out: 'No file named coffee.txt',
        note: 'open() on a missing file raises FileNotFoundError, on the open() line itself',
      },
      {
        code: 'try:\n    n = int("12")\nexcept ValueError:\n    print("bad")\nelse:\n    print(n + 1)',
        out: '13',
        note: 'else runs only when nothing in try raised an error',
      },
      {
        code: 'try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print("caught")\nfinally:\n    print("always runs")',
        out: 'caught\nalways runs',
        note: 'finally runs no matter what: error or no error',
      },
      {
        code: 'try:\n    raise ValueError("Score must be 0 to 100")\nexcept ValueError as e:\n    print(e)',
        out: 'Score must be 0 to 100',
        note: 'raise stops right there with your message. The caller prints it with print(e)',
      },
      { note: 'Only lines inside try are protected. int(input()) above the try still crashes', trap: true },
      {
        code: 'try:\n    f = open("ages.txt")\nexcept (ValueError, FileNotFoundError):\n    print("bad value or no file")',
        out: 'bad value or no file',
        note: 'One handler for several kinds: name them in parentheses, as a tuple',
      },
      { note: 'raise is not print: raise stops the function and travels back to the caller', trap: true },
      { note: 'Ask until good: while True:, then try: int(input()) and break. except prints why' },
    ],
  },
];
