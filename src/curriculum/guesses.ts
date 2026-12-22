// "Take a guess": every lesson opens on one small program and one question, before a word of teaching. Guessing first,
// even wrongly, makes the idea stick better, and nobody has to read four screens before they get to do something.
// Nothing is scored. tests/guesses.test.ts runs every program in real Python and checks the answer.
export interface Guess {
  code: string;
  /** what it prints ("stops": it stops with an error) */
  right: string;
  others: string[];
  /** one line, shown whichever way they guessed */
  why: string;
  files?: Record<string, string>;
}
export const STOPS = 'It stops with an error';

const g = (code: string, right: string, wrong: string[], why: string, files?: Record<string, string>): Guess => ({ code, right, others: wrong, why, files });

const ALL: Record<string, Guess> = {
  // basics
  'basics/variables-assign': g('coins = 5\nprint(coins)', '5', ['coins', 'coins = 5'], 'coins is a name, and Python swaps in the value it holds.'),
  'basics/input-output': g('print("Good", "morning")', 'Good morning', ['Goodmorning', '"Good", "morning"'], 'print puts a space between the things you hand it, and leaves the quotes off.'),
  'basics/type-conversion': g('print("2" + "2")', '22', ['4', STOPS], 'The quotes make them text, and adding text sticks it together.'),
  'basics/float-numbers': g('print(6 / 2)', '3.0', ['3', '6 / 2'], 'Dividing with / always gives a number with a decimal point.'),
  'basics/arithmetic': g('print(1 + 2 * 5)', '11', ['15', '10'], 'Multiplying goes before adding, the same as in math class.'),
  'basics/division-modulo': g('print(9 % 4)', '1', ['2.25', '2'], '% gives what is left over: two 4s fit into 9, and 1 is left.'),
  // strings and lists
  'strings-lists/string-basics': g('pet = "cat"\nprint(pet[0])', 'c', ['a', 'cat'], 'Python starts counting at 0, so position 0 is the first letter.'),
  'strings-lists/slicing': g('day = "Monday"\nprint(day[0:3])', 'Mon', ['Mond', 'day'], 'A slice stops just before the second number.'),
  'strings-lists/formatting': g('age = 9\nprint(f"I am {age}")', 'I am 9', ['I am {age}', 'I am age'], 'In an f-string, the braces are swapped for the value.'),
  'strings-lists/list-basics': g('snacks = ["chips", "nuts", "gum"]\nprint(snacks[1])', 'nuts', ['chips', 'gum'], 'Counting starts at 0, so position 1 is the second item.'),
  'strings-lists/list-methods': g('line = ["Mia", "Leo"]\nline.append("Zoe")\nprint(line[-1])', 'Zoe', ['Leo', 'Mia'], 'append adds to the end, and -1 is always the last item.'),
  'strings-lists/tuples': g('size = (4, 6)\nsize[0] = 9\nprint(size)', STOPS, ['(9, 6)', '(4, 6)'], 'Round brackets make a tuple, and a tuple can’t be changed.'),
  'strings-lists/membership': g('colors = ["red", "blue"]\nprint("green" in colors)', 'False', ['True', 'green'], 'in asks a yes or no question, and Python answers True or False.'),
  // branching
  'branching/if-else': g('temp = 40\nif temp > 60:\n    print("shorts")\nelse:\n    print("jacket")', 'jacket', ['shorts', 'shorts, then jacket'], '40 is not more than 60, so Python skips to else.'),
  'branching/elif-ranges': g('n = 7\nif n > 5:\n    print("big")\nelif n > 1:\n    print("small")', 'big', ['small', 'big, then small'], 'Python takes the first one that is true and skips the rest.'),
  'branching/logical-ops': g('print(True and False)', 'False', ['True', 'True and False'], 'and needs both sides to be true.'),
  'branching/multiple-features': g('n = 12\nif n > 5:\n    print("A")\nif n > 10:\n    print("B")', 'A, then B', ['A', 'B'], 'These are two separate ifs, so both get checked.'),
  'branching/equality': g('print("Dog" == "dog")', 'False', ['True', 'dog'], 'A capital D and a small d are different letters to Python.'),
  'branching/order-of-evaluation': g('print(2 + 2 > 3)', 'True', ['False', '4'], 'The adding happens first, then Python compares 4 with 3.'),
  // for loops and modules
  'for-loops/for-basics': g('for name in ["Mia", "Leo"]:\n    print("Hi", name)', 'Hi Mia, then Hi Leo', ['Hi Mia', 'Hi name, twice'], 'The indented line runs once for every item in the list.'),
  'for-loops/range': g('for i in range(3):\n    print(i)', '0, 1, 2', ['1, 2, 3', '0, 1, 2, 3'], 'range starts at 0 and stops before the number you give it.'),
  'for-loops/list-loops': g('count = 0\nfor n in [4, 11, 20]:\n    if n > 10:\n        count += 1\nprint(count)', '2', ['3', '31'], 'It adds 1 only for the items bigger than 10.'),
  'for-loops/nested-lists': g('rows = [["a", "b"], ["c", "d"]]\nprint(rows[1][0])', 'c', ['a', 'b'], 'The first number picks the row, the second picks the spot in it.'),
  'for-loops/modify-lists': g('nums = [1, 2]\nfor n in nums:\n    n = n * 10\nprint(nums)', '[1, 2]', ['[10, 20]', '[10, 2]'], 'n is only a copy of each value, so the list never changes.'),
  'for-loops/modules': g('import math\nprint(math.sqrt(25))', '5.0', ['25', '625'], 'sqrt is the square root, ready to use once you import math.'),
  // functions
  'functions/def-call': g('def hello():\n    print("hi")\n\nhello()\nhello()', 'hi, twice', ['hi, once', 'nothing'], 'It runs each time you call it by name.'),
  'functions/return-values': g('def double(n):\n    return n * 2\n\nprint(double(4) + 1)', '9', ['8', STOPS], 'return hands back 8, and then your line adds 1 to it.'),
  'functions/math-functions': g('def half(n):\n    return n / 2\n\nprint(half(half(20)))', '5.0', ['10.0', '20'], 'The inside one runs first, and its answer goes into the outside one.'),
  'functions/branches-loops': g('def size(n):\n    if n > 10:\n        return "big"\n    return "small"\n\nprint(size(3))', 'small', ['big', 'big, then small'], '3 is not more than 10, so it moves on to the last line.'),
  'functions/scope': g('def f():\n    secret = 7\n\nf()\nprint(secret)', STOPS, ['7', 'secret'], 'A name made inside a function disappears when the function ends.'),
  'functions/arguments': g('def grow(x):\n    x = x + 1\n\nage = 5\ngrow(age)\nprint(age)', '5', ['6', STOPS], 'The function changed its own x. Your age was left alone.'),
  'functions/multiple-outputs': g('def pair():\n    return 3, 8\n\na, b = pair()\nprint(b)', '8', ['3', '(3, 8)'], 'Two values come back, and each name takes one.'),
  // string methods
  'str-methods/case-methods': g('name = "mia"\nname.upper()\nprint(name)', 'mia', ['MIA', 'Mia'], 'upper() makes a new string. Nobody saved it, so name stays the same.'),
  'str-methods/search-methods': g('print("banana".count("a"))', '3', ['1', '6'], 'count tells you how many times something shows up.'),
  'str-methods/replace-strip': g('print("  hi  ".strip() + "!")', 'hi!', ['  hi  !', '  hi!'], 'strip takes the spaces off both ends.'),
  'str-methods/check-methods': g('print("12a".isdigit())', 'False', ['True', '12'], 'One letter is enough: isdigit wants every character to be a digit.'),
  'str-methods/split-join': g('print("a-b-c".split("-"))', "['a', 'b', 'c']", ['a b c', 'abc'], 'split cuts the text at every dash and gives you a list.'),
  'str-methods/clean-words': g('print("wow!!".strip("!"))', 'wow', ['wow!', 'wow!!'], 'strip keeps taking them off the end until something else is there.'),
  'str-methods/format-escapes': g('print("one\\ntwo")', 'one, then two on a new line', ['one\\ntwo', 'one two'], '\\n is how you write “start a new line” inside a string.'),
  // while loops
  'while-loops/while-basics': g('n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1', '3, 2, 1', ['3', '3, 2, 1, 0'], 'It repeats until n > 0 is no longer true, so 0 never prints.'),
  'while-loops/sentinel-input': g('words = ["hi", "ok", "stop", "bye"]\ni = 0\nwhile words[i] != "stop":\n    print(words[i])\n    i += 1', 'hi, ok', ['hi, ok, stop', 'hi, ok, stop, bye'], 'The loop checks first, so it quits before printing stop.'),
  'while-loops/counting': g('total = 0\nfor n in [2, 3, 5]:\n    total = total + n\nprint(total)', '10', ['5', '3'], 'total keeps growing as each number is added on.'),
  'while-loops/while-vs-for': g('i = 0\nwhile i < 3:\n    i = i + 1\nprint(i)', '3', ['2', '0, 1, 2'], 'It stops once i reaches 3, and then the last line prints it.'),
  'while-loops/nested-loops': g('for a in [1, 2]:\n    for b in [1, 2, 3]:\n        print("*")', '6 stars', ['5 stars', '3 stars'], 'The inside loop runs all the way through for each turn of the outside one.'),
  'while-loops/break-continue': g('for n in [1, 2, 3, 4]:\n    if n == 3:\n        break\n    print(n)', '1, 2', ['1, 2, 4', '1, 2, 3'], 'break leaves the loop on the spot.'),
  'while-loops/loop-traps': g('nums = [7, 8]\nprint(nums[2])', STOPS, ['8', '7'], 'The positions are 0 and 1. There is nothing at 2.'),
  // files
  'files/open-read': g('f = open("hi.txt")\nprint(f.read())\nf.close()', 'Hello from a file', ['hi.txt', 'f'], 'read() hands you the text that is saved in the file.', { 'hi.txt': 'Hello from a file' }),
  'files/lines': g('f = open("pets.txt")\nfor line in f:\n    print(line.strip())\nf.close()', 'cat, then dog', ['cat', 'pets.txt'], 'A loop over a file gives you one line at a time.', { 'pets.txt': 'cat\ndog\n' }),
  'files/parse': g('f = open("n.txt")\na = f.readline()\nb = f.readline()\nf.close()\nprint(a.strip() + b.strip())', '34', ['7', STOPS], 'A file always gives you text, so + sticks it together.', { 'n.txt': '3\n4\n' }),
  'files/write': g('f = open("log.txt", "w")\nf.write("new")\nf.close()\nprint(open("log.txt").read())', 'new', ['old', 'oldnew'], 'Opening with "w" wipes whatever was there before.', { 'log.txt': 'old' }),
  'files/append': g('f = open("log.txt", "a")\nf.write("B")\nf.close()\nprint(open("log.txt").read())', 'AB', ['B', 'A'], '"a" adds to the end and keeps what was there.', { 'log.txt': 'A' }),
  'files/file-to-dict': g('line = "Mia,9"\nname, score = line.split(",")\nprint(score)', '9', ['Mia', 'Mia,9'], 'split cuts the line at the comma, and each name takes a piece.'),
  'files/cursor-count': g('f = open("w.txt")\nprint(f.read(2))\nf.close()', 'he', ['hello', 'll'], 'read(2) takes just the first two characters.', { 'w.txt': 'hello' }),
  'files/file-functions': g('def first(name):\n    f = open(name)\n    line = f.readline()\n    f.close()\n    return line.strip()\n\nprint(first("a.txt"))', 'red', ['a.txt', 'red, then blue'], 'You hand it a file’s name, and it hands back the first line.', { 'a.txt': 'red\nblue\n' }),
  // dictionaries
  'dictionaries/create-read': g('ages = {"Mia": 9, "Leo": 12}\nprint(ages["Leo"])', '12', ['Leo', '9'], 'You look things up by their name instead of their position.'),
  'dictionaries/add-update-delete': g('stock = {"tea": 3}\nstock["tea"] = 8\nprint(stock)', "{'tea': 8}", ["{'tea': 3}", "{'tea': 3, 'tea': 8}"], 'Each name can be in there only once, so the new value replaces the old.'),
  'dictionaries/in-get': g('ages = {"Mia": 9}\nprint(ages["Zoe"])', STOPS, ['0', 'nothing'], 'Zoe isn’t in there, and asking for a missing name stops the program.'),
  'dictionaries/methods': g('d = {"a": 1, "b": 2}\nd.pop("a")\nprint(d)', "{'b': 2}", ["{'a': 1}", "{'a': 1, 'b': 2}"], 'pop takes that entry out of the dictionary.'),
  'dictionaries/loop-items': g('price = {"tea": 3, "pie": 5}\nfor x in price:\n    print(x)', 'tea, then pie', ['3, then 5', 'price'], 'A plain loop over a dictionary gives you the names.'),
  'dictionaries/counting': g('tally = {}\nfor pet in ["cat", "dog", "cat"]:\n    if pet in tally:\n        tally[pet] += 1\n    else:\n        tally[pet] = 1\nprint(tally["cat"])', '2', ['1', '3'], 'The first cat starts at 1, and the second adds 1 more.'),
  'dictionaries/nested': g('scores = {"Mia": [8, 10]}\nprint(scores["Mia"][1])', '10', ['8', '[8, 10]'], 'The name gets you Mia’s list, then 1 picks from that list.'),
  // classes
  'classes/class-init': g('class Cat:\n    def __init__(self):\n        self.lives = 9\n\ntom = Cat()\nprint(tom.lives)', '9', ['tom', 'lives'], 'Making a Cat fills in its lives right away.'),
  'classes/methods': g('class Cat:\n    def speak(self):\n        print("meow")\n\ntom = Cat()\ntom.speak()', 'meow', ['tom', 'nothing'], 'tom is a Cat, so tom can do what Cats know how to do.'),
  'classes/class-attrs': g('class Cat:\n    legs = 4\n\na = Cat()\nb = Cat()\nprint(a.legs + b.legs)', '8', ['4', STOPS], 'legs is written once, and every Cat shares it.'),
  'classes/constructor-params': g('class Cat:\n    def __init__(self, name="Kit"):\n        self.name = name\n\nprint(Cat().name)', 'Kit', ['name', STOPS], 'No name was given, so it uses the one already filled in.'),
  'classes/many-objects': g('class Cat:\n    def __init__(self, name):\n        self.name = name\n\na = Cat("Tom")\nb = Cat("Kit")\nb.name = "Max"\nprint(a.name)', 'Tom', ['Max', 'Kit'], 'a and b are separate cats, so renaming one leaves the other alone.'),
  'classes/objects-in-lists': g('class Cat:\n    def __init__(self, name):\n        self.name = name\n\ncats = [Cat("Tom"), Cat("Kit")]\nprint(cats[0].name)', 'Tom', ['Kit', 'cats'], 'cats[0] is the first cat, and .name asks for its name.'),
  'classes/class-with-file': g('class Pet:\n    def __init__(self, name, age):\n        self.name = name\n        self.age = age\n\nparts = "Tom,4".split(",")\np = Pet(parts[0], parts[1])\nprint(p.name)', 'Tom', ['4', 'Tom,4'], 'The line is cut in two, and the first piece becomes the name.'),
  'classes/objects-together': g('class Cat:\n    def __init__(self, name):\n        self.name = name\n\nclass House:\n    def __init__(self, cat):\n        self.cat = cat\n\nh = House(Cat("Tom"))\nprint(h.cat.name)', 'Tom', ['Cat', 'h'], 'The house holds a cat, and the cat holds a name.'),
  // exceptions
  'exceptions/try-except': g('try:\n    n = int("ten")\nexcept ValueError:\n    n = 0\nprint(n)', '0', ['ten', STOPS], 'int can’t read “ten”, so Python jumps to except instead of stopping.'),
  'exceptions/many-excepts': g('try:\n    print(5 / 0)\nexcept ValueError:\n    print("A")\nexcept ZeroDivisionError:\n    print("B")', 'B', ['A', '0'], 'Python picks the except that matches what went wrong.'),
  'exceptions/file-not-found': g('try:\n    f = open("nope.txt")\n    print("found")\nexcept FileNotFoundError:\n    print("missing")', 'missing', ['found', 'found, then missing'], 'There is no such file, so the rest of try is skipped.'),
  'exceptions/raise': g('age = -5\nif age < 0:\n    raise ValueError("no way")\nprint(age)', STOPS, ['-5', '0'], 'raise stops things on purpose, so print never runs.'),
  'exceptions/propagate-finally': g('try:\n    print("A")\nfinally:\n    print("B")', 'A, then B', ['A', 'B'], 'finally runs every time, whether or not something went wrong.'),
};

export const guessFor = (concept: string, subskill: string): Guess | null => ALL[`${concept}/${subskill}`] ?? null;
export const guessKeys = Object.keys(ALL);
