"""One small animated picture per lesson. A step is: the code shown, what Pip says, what to draw after it.
`run` is what really runs when the shown line is one lap of a loop or a header on its own."""
SCENES = {}


def scene(key, *steps, files=None):
    SCENES[key] = {'steps': steps, 'files': files or {}}


def step(code, say, *show, run=None, err=False):
    return {'code': code, 'say': say, 'show': show, 'run': code if run is None else run, 'err': err}


def _spec(k):
    return lambda a, **o: (k, a, o)


box, row, pairs, ask, fn, file, obj = map(_spec, ['box', 'row', 'dict', 'ask', 'fn', 'file', 'obj'])
idle = _spec('idle')    # a function that has been written but not called
broke = _spec('broke')  # a call that ends in an error
form = _spec('form')    # a class before any object is made: its attribute names, nothing filled in
tools = _spec('tools')  # names inside a module

# ---------- variables and expressions ----------
scene('basics/variables-assign',
      step('laps = 4', 'Make a box called laps. Put 4 inside.', box('laps')),
      step('bonus = laps', 'bonus gets the same value: 4.', box('laps'), box('bonus')),
      step('laps = laps + 3', 'Work out the right side first: 4 + 3. Then 7 goes in, and the 4 is gone.', box('laps'), box('bonus')),
      step('print(laps, bonus)', 'bonus never moved. Only laps changed.', box('laps'), box('bonus')))
scene('basics/input-output',
      step('name = input()', 'The program stops and waits. Someone types Ana.', box('name'), run='name = "Ana"'),
      step('print("Hi", name)', 'print puts it on the screen, with a space between.', box('name')),
      step('age = input()', 'They type 19. input always hands you text, so look at the quotes.', box('name'), box('age'), run='age = "19"'))
scene('basics/type-conversion',
      step('age = "19"', 'Quotes mean text. It only looks like a number.', box('age')),
      step('age + 1', 'Text plus a number? Python stops.', box('age'), err=True),
      step('age = int(age)', 'int() turns the text into a real number. No more quotes.', box('age')),
      step('age = age + 1', 'Now the math works.', box('age')))
scene('basics/float-numbers',
      step('price = 7.5', 'A number with a decimal point is a float.', box('price')),
      step('total = price * 3', 'Float times int gives a float.', box('price'), box('total')),
      step('print(f"{total:.2f}")', '.2f shows exactly two decimals. The number in the box stays the same.', box('total')))
scene('basics/arithmetic',
      step('a = 2 + 3 * 4', 'Times goes before plus: 3 * 4 is 12, then add 2.', box('3 * 4'), box('a')),
      step('b = (2 + 3) * 4', 'Parentheses jump the line: 5 first, then times 4.', box('2 + 3'), box('b')),
      step('c = 2 ** 3', 'Two stars mean "to the power of": 2 * 2 * 2.', box('2 * 2 * 2'), box('c')))
scene('basics/division-modulo',
      step('cookies = 7\nfriends = 3', '7 cookies, and 3 friends to share them.', row('cookies'), run='cookies = "🍪" * 7'),
      step('7 // 3', 'How many does each friend get? Two whole cookies.', row('cookies', lit=[0, 1, 2, 3, 4, 5]), box('7 // 3')),
      step('7 % 3', 'How many are left over? One.', row('cookies', lit=[6]), box('7 // 3'), box('7 % 3')),
      step('7 / 3', 'One slash cuts the cookies up, so you always get a float.', box('round(7 / 3, 2)', name='7 / 3, about')))

# ---------- strings, lists, tuples ----------
scene('strings-lists/string-basics',
      step('word = "python"', 'A string is letters in a row. Each one has a position, starting at 0.', row('word', idx=True)),
      step('word[0]', 'Position 0 is the first letter.', row('word', idx=True, lit=[0]), box('word[0]')),
      step('word[-1]', '-1 counts from the end.', row('word', idx=True, lit=[-1]), box('word[-1]')),
      step('len(word)', '6 letters, but the last position is 5.', row('word', idx=True), box('len(word)')))
scene('strings-lists/slicing',
      step('word = "python"', 'Say you want just a piece of this.', row('word', idx=True)),
      step('word[1:4]', 'Start at 1. Stop before 4.', row('word', idx=True, lit=[1, 2, 3]), row('word[1:4]')),
      step('word[:2]', 'No start? It begins at the front.', row('word', idx=True, lit=[0, 1]), row('word[:2]')),
      step('word[::-1]', 'A step of -1 walks backwards.', row('word', idx=True), row('word[::-1]')))
scene('strings-lists/formatting',
      step('name = "Ana"\nprice = 4.5', 'Two values you want inside a sentence.', box('name'), box('price')),
      step('f"{name} owes"', 'The f lets { } drop a value right into the text.', box('name'), box('f"{name} owes"', name='the string')),
      step('f"{name} owes ${price:.2f}"', ':.2f after the name says how to show it.', box('price'), box('f"{name} owes ${price:.2f}"', name='the string')))
scene('strings-lists/list-basics',
      step('bag = ["pen", "book", "keys"]', 'A list keeps many things in one place, in order.', row('bag', idx=True)),
      step('bag[1]', 'Ask for a position, get that item.', row('bag', idx=True, lit=[1]), box('bag[1]')),
      step('bag[1] = "phone"', 'You can swap an item. Lists can change.', row('bag', idx=True, lit=[1])))
scene('strings-lists/list-methods',
      step('nums = [5, 2, 9]', 'Three numbers in a list.', row('nums')),
      step('nums.append(1)', 'append adds to the end.', row('nums', lit=[-1])),
      step('nums.sort()', 'sort moves them into order, in the same list.', row('nums')),
      step('last = nums.pop()', 'pop takes the last one out and hands it to you.', row('nums'), box('last')))
scene('strings-lists/tuples',
      step('spot = (3, 7)', 'Round brackets make a tuple. Think of it as a sealed list.', row('spot', idx=True)),
      step('x, y = spot', 'You can unpack it into names, one each.', row('spot'), box('x'), box('y')),
      step('spot[0] = 5', 'But you can’t change it. It’s sealed.', row('spot', idx=True, lit=[0]), err=True))
scene('strings-lists/membership',
      step('team = ["Ana", "Ben"]', 'Who is on the team?', row('team')),
      step('"Ben" in team', 'in looks through the list for you.', row('team', lit=[1]), ask('"Ben" in team')),
      step('copy = ["Ana", "Ben"]', 'A second list that looks the same.', row('team'), row('copy')),
      step('team is copy', '== asks if they look alike. is asks if they’re the very same list.', ask('team == copy'), ask('team is copy')))

# ---------- branching ----------
scene('branching/if-else',
      step('age = 15', 'One value to check.', box('age')),
      step('if age >= 18:', 'if asks a yes or no question.', box('age'), ask('age >= 18'), run=''),
      step('else:\n    print("Not yet")', 'The answer is no, so only the else part runs.', box('age'), run='print("Not yet")'))
scene('branching/elif-ranges',
      step('score = 85', 'Which grade is this?', box('score')),
      step('if score >= 90:', 'First door: no.', box('score'), ask('score >= 90'), run=''),
      step('elif score >= 80:\n    print("B")', 'Second door: yes! Go in.', box('score'), ask('score >= 80'), run='print("B")'),
      step('else:', 'Once a door opens, the rest are skipped.', box('score'), run=''))
scene('branching/logical-ops',
      step('age = 20\nticket = False', 'Old enough, but no ticket.', box('age'), box('ticket')),
      step('age >= 18 and ticket', 'and needs both to be true.', ask('age >= 18'), ask('ticket'), ask('age >= 18 and ticket')),
      step('age >= 18 or ticket', 'or needs just one.', ask('age >= 18'), ask('ticket'), ask('age >= 18 or ticket')),
      step('not ticket', 'not flips the answer.', ask('ticket'), ask('not ticket')))
scene('branching/multiple-features',
      step('rain = True\ncold = True', 'Two things can be true at once.', box('rain'), box('cold')),
      step('if rain:\n    print("umbrella")', 'The first if checks the rain.', ask('rain')),
      step('if cold:\n    print("coat")', 'A separate if always gets its own turn. With elif, this one would be skipped.', ask('rain'), ask('cold')))
scene('branching/equality',
      step('answer = "Yes"', 'One equals sign puts a value in a box.', box('answer')),
      step('answer == "Yes"', 'Two equals signs ask a question.', box('answer'), ask('answer == "Yes"')),
      step('answer == "yes"', 'Capital letters count, so this is a no.', box('answer'), ask('answer == "yes"')),
      step('answer.lower() == "yes"', 'Make it lowercase first and it matches.', box('answer.lower()'), ask('answer.lower() == "yes"')))
scene('branching/order-of-evaluation',
      step('x = 4', 'What does x > 1 + 2 mean?', box('x')),
      step('1 + 2', 'Math goes first.', box('x'), box('1 + 2')),
      step('x > 1 + 2', 'Then the comparison: is 4 more than 3?', box('x'), ask('x > 1 + 2')),
      step('not x > 1 + 2', 'not comes after that. (and is later, or is last.)', ask('x > 1 + 2'), ask('not x > 1 + 2')))

# ---------- for loops ----------
scene('for-loops/for-basics',
      step('prices = [4, 10, 6]\ntotal = 0', 'Three prices to add up.', row('prices'), box('total')),
      step('for price in prices:\n    total += price', 'Lap 1: price is 4.', row('prices', lit=[0]), box('price'), box('total'), run='price = 4\ntotal += price'),
      step('for price in prices:\n    total += price', 'Lap 2: price is 10.', row('prices', lit=[1]), box('price'), box('total'), run='price = 10\ntotal += price'),
      step('for price in prices:\n    total += price', 'Lap 3: price is 6. No more items, so the loop ends.', row('prices', lit=[2]), box('price'), box('total'), run='price = 6\ntotal += price'))
scene('for-loops/range',
      step('range(4)', 'range makes numbers. It starts at 0 and stops before 4.', row('list(range(4))', name='range(4)')),
      step('range(2, 6)', 'Two numbers: where to start, where to stop before.', row('list(range(2, 6))', name='range(2, 6)')),
      step('range(10, 0, -3)', 'A third number is the step. Minus counts down.', row('list(range(10, 0, -3))', name='range(10, 0, -3)')))
scene('for-loops/list-loops',
      step('temps = [61, 75, 80]\nhighest = temps[0]', 'Start by calling the first one the highest.', row('temps', lit=[0]), box('highest')),
      step('if t > highest:\n    highest = t', '75 is bigger, so it takes over.', row('temps', lit=[1]), ask('75 > 61'), box('highest'), run='highest = 75'),
      step('if t > highest:\n    highest = t', '80 is bigger still. It wins.', row('temps', lit=[2]), ask('80 > 75'), box('highest'), run='highest = 80'))
scene('for-loops/nested-lists',
      step('grid = [[3, 8, 1], [4, 0, 6]]', 'A list whose items are lists. Picture rows.', row('grid[0]', wide=True), row('grid[1]', wide=True)),
      step('grid[1]', 'One number picks a row.', row('grid[0]', wide=True), row('grid[1]', wide=True, lit=[0, 1, 2])),
      step('grid[1][2]', 'A second number picks the spot in that row.', row('grid[0]', idx=True), row('grid[1]', idx=True, lit=[2]), box('grid[1][2]')))
scene('for-loops/modify-lists',
      step('prices = [20, 45, 60]', 'Take 10 off everything over 30.', row('prices', idx=True)),
      step('for i in range(len(prices)):', 'i is the position, so you can reach into the list. Position 0: 20 stays.', box('i'), row('prices', idx=True, lit=[0]), run='i = 0'),
      step('prices[i] = prices[i] - 10', 'Position 1: 45 becomes 35, in the list itself.', box('i'), row('prices', idx=True, lit=[1]), run='i = 1\nprices[i] = prices[i] - 10'),
      step('prices[i] = prices[i] - 10', 'Position 2: 60 becomes 50.', box('i'), row('prices', idx=True, lit=[2]), run='i = 2\nprices[i] = prices[i] - 10'))
scene('for-loops/modules',
      step('import math', 'A module is a toolbox. import brings it over.', tools('math', v=['sqrt', 'pi', 'ceil', 'floor'])),
      step('math.sqrt(64)', 'Toolbox, dot, tool.', fn('math.sqrt(64)')),
      step('math.ceil(2.3)', 'ceil goes up to the next whole number.', fn('math.ceil(2.3)')),
      step('math.floor(2.7)', 'floor goes down.', fn('math.floor(2.7)')))

# ---------- functions ----------
scene('functions/def-call',
      step('def tip(bill):\n    return bill * 0.2', 'def builds a machine. Nothing runs yet.', idle('tip')),
      step('tip(40)', 'Call it: 40 goes in, the answer comes out.', fn('tip(40)')),
      step('dinner = tip(60)', 'Same machine, new number. Keep what comes out.', fn('tip(60)'), box('dinner')))
scene('functions/return-values',
      step('def show(n):\n    print(n * 2)', 'This one only prints.', idle('show')),
      step('a = show(5)', 'It showed 10, but handed back nothing. That nothing is None.', box('a')),
      step('def get(n):\n    return n * 2', 'This one returns.', idle('get')),
      step('b = get(5)', 'Now you have the 10 and can keep using it.', fn('get(5)'), box('b')))
scene('functions/math-functions',
      step('def area(side):\n    return side ** 2', 'A small machine for the area of a square.', fn('area(5)')),
      step('def frame(outer, inner):\n    return area(outer) - area(inner)', 'A bigger machine that uses the small one twice.', fn('area(5)'), fn('area(3)')),
      step('frame(5, 3)', '25 take away 9.', fn('frame(5, 3)')))
scene('functions/branches-loops',
      step('def price(age):\n    if age < 12:\n        return 8\n    return 15', 'The machine has a question inside.', idle('price')),
      step('price(7)', 'Under 12, so it returns 8 and stops right there.', ask('7 < 12'), fn('price(7)')),
      step('price(30)', 'Not under 12, so it carries on to the last line.', ask('30 < 12'), fn('price(30)')))
scene('functions/scope',
      step('bonus = 50', 'This box is out in the open. Everyone can see it.', box('bonus')),
      step('def change():\n    bonus = 99', 'Inside, bonus = 99 makes a new box that lives only in there.', box('bonus', name='bonus outside'), box('99', name='bonus inside')),
      step('change()\nprint(bonus)', 'The function ends, its box disappears, and the outside one never changed.', box('bonus', name='bonus outside')))
scene('functions/arguments',
      step('def add(cart):\n    cart.append("tea")', 'A function that adds to whatever list you hand it.', idle('add')),
      step('mine = ["milk"]', 'Your list.', row('mine')),
      step('add(mine)', 'It got your real list, not a copy, so yours changed.', row('mine', lit=[1])),
      step('add(mine[:])', '[:] hands over a copy. Yours stays the same.', row('mine')))
scene('functions/multiple-outputs',
      step('def ends(nums):\n    return nums[0], nums[-1]', 'A comma after return sends back two things.', idle('ends')),
      step('ends([7, 2, 9])', 'They come out together, as a tuple.', fn('ends([7, 2, 9])')),
      step('first, last = ends([7, 2, 9])', 'Two names on the left catch one each.', box('first'), box('last')))

# ---------- string methods ----------
scene('str-methods/case-methods',
      step('team = "jets"', 'Four small letters.', row('team')),
      step('team.upper()', 'upper gives you a new string in capitals.', row('team'), row('team.upper()')),
      step('print(team)', 'The old one didn’t change. Strings never do.', row('team')),
      step('team = team.upper()', 'Put it back in the box to keep it.', row('team')))
scene('str-methods/search-methods',
      step('mail = "ana@x.edu"', 'Where is the @?', row('mail', idx=True)),
      step('mail.find("@")', 'find tells you the position.', row('mail', idx=True, lit=[3]), box('mail.find("@")')),
      step('mail.find("#")', 'Not there? You get -1, not an error.', row('mail', idx=True), box('mail.find("#")')),
      step('mail.endswith(".edu")', 'This one answers yes or no.', row('mail', lit=[5, 6, 7, 8]), ask('mail.endswith(".edu")')))
scene('str-methods/replace-strip',
      step('raw = "  hi cat "', 'Extra spaces at both ends. (␣ is a space.)', row('raw')),
      step('clean = raw.strip()', 'strip trims the ends and leaves the middle.', row('raw', lit=[0, 1, -1]), row('clean')),
      step('clean.replace("cat", "dog")', 'replace swaps one piece for another.', row('clean', lit=[3, 4, 5]), row('clean.replace("cat", "dog")', lit=[3, 4, 5])))
scene('str-methods/check-methods',
      step('code = "A7"', 'A letter and a digit.', row('code')),
      step('code.isalnum()', 'Letters or digits only?', row('code', lit=[0, 1]), ask('code.isalnum()')),
      step('code.isdigit()', 'All digits? The A says no.', row('code', lit=[0]), ask('code.isdigit()')),
      step('"19".isdigit()', 'All digits, so int() is safe to use on it.', row('"19"', lit=[0, 1]), ask('"19".isdigit()')))
scene('str-methods/split-join',
      step('date = "11/22/26"', 'One string with slashes in it.', row('date', lit=[2, 5])),
      step('parts = date.split("/")', 'split cuts at every slash and hands you a list.', row('parts')),
      step('"-".join(parts)', 'join glues the list back together with whatever you like.', row('parts'), row('"-".join(parts)', lit=[2, 5])))
scene('str-methods/clean-words',
      step('word = "Wait,"', 'A comma is stuck to this word.', row('word', lit=[4])),
      step('word.strip(",.!")', 'Give strip a set of characters to trim from the ends.', row('word', lit=[4]), row('word.strip(",.!")')),
      step('word.strip(",.!").lower()', 'Then make it lowercase, so Wait and wait count as the same word.', row('word.strip(",.!").lower()')))
scene('str-methods/format-escapes',
      step('"{} costs {}".format("pizza", 8)', 'Each { } is a slot. format fills them in order.', box('"{} costs {}"', name='slots'), box('"{} costs {}".format("pizza", 8)', name='filled')),
      step('text = "a\\nb"', 'A backslash and an n are one character: a new line. (⏎ here.)', row('text', lit=[1]), box('len(text)')),
      step('print(text)', 'Print it and the line breaks.', row('text', lit=[1])))

# ---------- while loops ----------
scene('while-loops/while-basics',
      step('battery = 100', 'A loop that runs until the battery is low.', box('battery')),
      step('while battery > 20:\n    battery -= 40', 'More than 20? Yes. Go around.', ask('100 > 20'), box('battery'), run='battery -= 40'),
      step('while battery > 20:\n    battery -= 40', 'Ask again. Still yes.', ask('60 > 20'), box('battery'), run='battery -= 40'),
      step('while battery > 20:', '20 is not more than 20. The loop stops.', ask('battery > 20'), box('battery'), run=''))
scene('while-loops/sentinel-input',
      step('temps = [71, 68, -1, 90]\ni = 0', 'The -1 is a stop sign, not a temperature.', row('temps', idx=True, lit=[0]), box('i')),
      step('while temps[i] != -1:\n    i += 1', '71 is not the stop sign. Move on.', row('temps', idx=True, lit=[1]), box('i'), run='i += 1'),
      step('while temps[i] != -1:\n    i += 1', '68 isn’t either.', row('temps', idx=True, lit=[2]), box('i'), run='i += 1'),
      step('while temps[i] != -1:', 'There it is. Stop, and never look at the 90.', row('temps', idx=True, lit=[2]), ask('temps[i] != -1'), run=''))
scene('while-loops/counting',
      step('count = 0\ntotal = 0', 'count is how many. total is the sum. Both start at 0.', box('count'), box('total')),
      step('count += 1\ntotal += 8', 'An 8 comes in: one more item, 8 more in total.', box('count'), box('total')),
      step('count += 1\ntotal += 4', 'Then a 4.', box('count'), box('total')),
      step('total / count', 'After the loop, divide for the average.', box('count'), box('total'), box('total / count')))
scene('while-loops/while-vs-for',
      step('for i in range(3):', 'Know how many times? Use for. It does the counting.', row('list(range(3))', name='i will be'), run=''),
      step('i = 0\nwhile i < 3:\n    i += 1', 'The while version works too, but you do the counting.', ask('0 < 3'), box('i'), run='i = 1'),
      step('while answer != "quit":', 'Don’t know how many times? That’s what while is for.', box('answer'), ask('answer != "quit"'), run='answer = "more"'))
scene('while-loops/nested-loops',
      step('row = 1', 'The outer loop picks a row and waits there.', box('row')),
      step('for col in 1, 2, 3:', 'The inner loop runs all the way through: 1, 2, 3.', box('row'), row('[row * c for c in (1, 2, 3)]', name='row * col'), run=''),
      step('row = 2', 'Only then does the outer loop move, and the inner one starts over.', box('row'), row('[row * c for c in (1, 2, 3)]', name='row * col')))
scene('while-loops/break-continue',
      step('for n in range(1, 8):', 'Seven numbers to go through.', row('list(range(1, 8))', name='n'), run=''),
      step('if n % 2 == 0:\n    continue', 'continue skips the rest of this lap. So long, even numbers.', row('list(range(1, 8))', name='n', lit=[1, 3]), run=''),
      step('if n > 4:\n    break', 'break leaves the loop for good. 6 and 7 never get a turn.', row('list(range(1, 8))', name='n', lit=[4]), run=''),
      step('print(n)', 'Only these made it to print.', row('[1, 3]', name='printed'), run='print(1)\nprint(3)'))
scene('while-loops/loop-traps',
      step('nums = [4, 6]\ni = 0', 'Two items: positions 0 and 1.', row('nums', idx=True, lit=[0]), box('i')),
      step('while i <= len(nums):', 'The trap: <= lets i reach 2.', row('nums', idx=True), box('i'), ask('i <= len(nums)'), run='i = 2'),
      step('nums[i]', 'There is no position 2, so it runs off the end.', row('nums', idx=True), box('i'), err=True),
      step('while i < len(nums):', 'Plain < stops in time.', row('nums', idx=True), box('i'), ask('i < len(nums)'), run=''))

# ---------- files ----------
scene('files/open-read',
      step('f = open("note.txt")', 'open finds the file. You haven’t read it yet.', file('note.txt')),
      step('text = f.read()', 'read pulls the whole thing into one string.', file('note.txt', lit=[0, 1]), box('text')),
      step('f.close()', 'Done? Close it, like a door behind you.', box('text')),
      files={'note.txt': 'milk\neggs\n'})
scene('files/lines',
      step('f = open("pets.txt")', 'Three lines in this file.', file('pets.txt')),
      step('for line in f:', 'Lap 1 gives you the first line, with its hidden \\n.', file('pets.txt', lit=[0]), box('line'), run='line = f.readline()'),
      step('line.strip()', 'strip takes the \\n off.', file('pets.txt', lit=[0]), box('line.strip()')),
      step('for line in f:', 'Lap 2 gives you the next one, and so on.', file('pets.txt', lit=[1]), box('line'), run='line = f.readline()'),
      files={'pets.txt': 'Rex\nMia\nTux\n'})
scene('files/parse',
      step('lines = open("n.txt").readlines()', 'Every line comes out as text, even the numbers.', file('n.txt'), row('lines')),
      step('int(lines[0])', 'int() turns the text into a number. It ignores the \\n.', row('lines', lit=[0]), box('int(lines[0])')),
      step('total = int(lines[0]) + int(lines[1])', 'Now you can add them.', row('lines', lit=[0, 1]), box('total')),
      files={'n.txt': '10\n25\n'})
scene('files/write',
      step('f = open("log.txt", "w")', '"w" gives you an empty page. If the file had anything in it, it’s gone.', file('log.txt')),
      step('f.write("day 1\\n")', 'write puts text in. You add the \\n yourself.', file('log.txt', lit=[0])),
      step('f.write(str(42) + "\\n")', 'It only takes strings, so numbers need str().', file('log.txt', lit=[1])),
      step('f.close()', 'close saves it.', file('log.txt')),
      files={'log.txt': 'old stuff\n'})
scene('files/append',
      step('f = open("list.txt", "a")', '"a" keeps what’s there and goes to the end.', file('list.txt')),
      step('f.write("eggs\\n")', 'The new line lands at the bottom.', file('list.txt', lit=[1])),
      step('f = open("list.txt", "w")', 'Use "w" by mistake, and the page is wiped.', file('list.txt')),
      files={'list.txt': 'milk\n'})
scene('files/file-to-dict',
      step('scores = {}', 'A file on one side, an empty dictionary on the other.', file('s.txt'), pairs('scores')),
      step('name, score = line.split(",")', 'Cut a line at the comma: a name and a score.', file('s.txt', lit=[0]), box('name'), box('score'), run='name, score = "Ana,90".split(",")'),
      step('scores[name] = int(score)', 'File it under the name.', file('s.txt', lit=[0]), pairs('scores')),
      step('scores[name] = int(score)', 'Next line, next pair.', file('s.txt', lit=[1]), pairs('scores'), run='scores["Ben"] = 75'),
      files={'s.txt': 'Ana,90\nBen,75\n'})
scene('files/cursor-count',
      step('f = open("p.txt")', 'Python keeps its finger on a spot in the file. It starts at the front.', row('"roses\\nred"', name='p.txt', lit=[0])),
      step('f.read(3)', 'Read 3 characters and the finger moves along by 3.', row('"roses\\nred"', name='p.txt', lit=[0, 1, 2]), box('got', name='you get'), run='got = f.read(3)'),
      step('f.read()', 'The next read starts where the finger is, not at the beginning.', row('"roses\\nred"', name='p.txt', lit=[3, 4, 5, 6, 7, 8]), box('got', name='you get'), run='got = f.read()'),
      step('f.read()', 'At the end there is nothing left, so you get an empty string.', row('"roses\\nred"', name='p.txt'), box('got', name='you get'), run='got = f.read()'),
      files={'p.txt': 'roses\nred'})
scene('files/file-functions',
      step('inf = open("in.txt")\noutf = open("out.txt", "w")', 'One file to read. One new file to fill.', file('in.txt'), file('out.txt')),
      step('outf.write(line.upper())', 'Read a line, change it, write it to the other file.', file('in.txt', lit=[0]), file('out.txt', lit=[0]), run='outf.write(inf.readline().upper())'),
      step('outf.write(line.upper())', 'Again for the next line. The first file never changes.', file('in.txt', lit=[1]), file('out.txt', lit=[1]), run='outf.write(inf.readline().upper())'),
      files={'in.txt': 'tea\ncake\n'})

# ---------- dictionaries ----------
scene('dictionaries/create-read',
      step('prices = {"tea": 3, "cake": 5}', 'Each key has a value next to it, like a word and its meaning.', pairs('prices')),
      step('prices["cake"]', 'Say the key, get its value. No counting positions.', pairs('prices', lit=['cake']), box('prices["cake"]')),
      step('prices["pie"]', 'A key that isn’t there stops the program.', pairs('prices'), err=True))
scene('dictionaries/add-update-delete',
      step('prices = {"tea": 3}', 'One pair.', pairs('prices')),
      step('prices["cake"] = 5', 'A new key makes a new pair.', pairs('prices', lit=['cake'])),
      step('prices["tea"] = 4', 'A key that’s already there gets a new value. Never two teas.', pairs('prices', lit=['tea'])),
      step('del prices["cake"]', 'del removes the whole pair.', pairs('prices')))
scene('dictionaries/in-get',
      step('ages = {"Ana": 19}', 'Is Ben in here?', pairs('ages')),
      step('"Ben" in ages', 'in checks the keys, and never crashes.', pairs('ages'), ask('"Ben" in ages')),
      step('ages.get("Ben", 0)', 'get gives you a backup value when the key is missing.', pairs('ages'), box('ages.get("Ben", 0)')),
      step('ages.get("Ana", 0)', 'When it’s there, you get the real one.', pairs('ages', lit=['Ana']), box('ages.get("Ana", 0)')))
scene('dictionaries/methods',
      step('d = {"a": 1, "b": 2}', 'Two pairs.', pairs('d')),
      step('d.update({"c": 3})', 'update pours another dictionary in.', pairs('d', lit=['c'])),
      step('v = d.pop("a")', 'pop removes a pair and hands you its value.', pairs('d'), box('v')),
      step('d.clear()', 'clear empties it.', pairs('d')))
scene('dictionaries/loop-items',
      step('cals = {"Coke": 90, "Tea": 0}', 'Go through every pair.', pairs('cals')),
      step('for soda, n in cals.items():', 'Lap 1: soda gets the key, n gets the value.', pairs('cals', lit=['Coke']), box('soda'), box('n'), run='soda, n = "Coke", 90'),
      step('for soda, n in cals.items():', 'Lap 2: the next pair.', pairs('cals', lit=['Tea']), box('soda'), box('n'), run='soda, n = "Tea", 0'))
scene('dictionaries/counting',
      step('votes = ["yes", "no", "yes"]\ntally = {}', 'Count the votes.', row('votes'), pairs('tally')),
      step('tally[v] = 1', 'First "yes": it’s new, so start at 1.', row('votes', lit=[0]), pairs('tally', lit=['yes']), run='tally["yes"] = 1'),
      step('tally[v] = 1', '"no" is new too.', row('votes', lit=[1]), pairs('tally', lit=['no']), run='tally["no"] = 1'),
      step('tally[v] += 1', '"yes" again. We’ve met, so add 1.', row('votes', lit=[2]), pairs('tally', lit=['yes']), run='tally["yes"] += 1'))
scene('dictionaries/nested',
      step('scores = {"Ana": [90, 85]}', 'The value can be a whole list.', pairs('scores')),
      step('scores["Ana"]', 'The key gets you the list.', pairs('scores', lit=['Ana']), row('scores["Ana"]', idx=True)),
      step('scores["Ana"][0]', 'Then a position gets you one number.', row('scores["Ana"]', idx=True, lit=[0]), box('scores["Ana"][0]')),
      step('scores["Ana"].append(100)', 'List methods work on it too.', row('scores["Ana"]', idx=True, lit=[2])))

# ---------- classes ----------
_DOG = 'class Dog:\n    def __init__(self, name):\n        self.name = name\n        self.tricks = 0\n'
scene('classes/class-init',
      step('class Dog:\n    def __init__(self):\n        self.name = ""\n        self.age = 0', 'A class is a blank form. No dog yet.', form('Dog', v=['name', 'age'])),
      step('rex = Dog()', 'Dog() fills one out: a real dog with its own name and age.', obj('rex')),
      step('rex.name = "Rex"', 'The dot reaches inside.', obj('rex', lit=['name'])),
      step('rex.age = 3', 'And again.', obj('rex', lit=['age'])))
scene('classes/methods',
      step('rex = Dog("Rex")', 'One dog. No tricks yet.', obj('rex'), run=_DOG + '    def learn(self):\n        self.tricks += 1\nrex = Dog("Rex")'),
      step('def learn(self):\n    self.tricks += 1', 'A method is something it can do. self means "this dog".', obj('rex'), run=''),
      step('rex.learn()', 'Rex learns. Rex’s own number goes up.', obj('rex', lit=['tricks'])),
      step('rex.learn()', 'And another.', obj('rex', lit=['tricks'])))
scene('classes/class-attrs',
      step('class Dog:\n    legs = 4', 'legs belongs to the class. Every dog shares it.', box('Dog.legs'), run='class Dog:\n    legs = 4\n    def __init__(self, name):\n        self.name = name'),
      step('a = Dog("Rex")\nb = Dog("Mia")', 'Names are their own. Legs are shared.', box('Dog.legs'), obj('a'), obj('b')),
      step('Dog.legs = 5', 'Change the shared one and every dog sees it.', box('Dog.legs'), box('a.legs'), box('b.legs')))
scene('classes/constructor-params',
      step('def __init__(self, name="?", year=1):', 'The form has blanks, with backup answers.', form('Student', v=['name', 'year']), run='class Student:\n    def __init__(self, name="?", year=1):\n        self.name = name\n        self.year = year'),
      step('a = Student("Ana", 2)', 'Give both, and both get used.', obj('a')),
      step('b = Student("Ben")', 'Leave one out, and the backup fills in.', obj('a'), obj('b', lit=['year'])))
scene('classes/many-objects',
      step('a = Dog("Rex")\nb = Dog("Mia")', 'One form, two separate dogs.', obj('a'), obj('b'), run=_DOG + 'a = Dog("Rex")\nb = Dog("Mia")'),
      step('a.tricks = 5', 'Changing one leaves the other alone.', obj('a', lit=['tricks']), obj('b')),
      step('c = a', 'This makes no new dog. c is another name for the same one.', obj('a', name='a and c'), obj('b')),
      step('c.tricks = 9', 'So changing c changes a too.', obj('a', name='a and c', lit=['tricks']), obj('b')))
scene('classes/objects-in-lists',
      step('dogs = [Dog("Rex"), Dog("Mia")]', 'A list can hold objects, like anything else.', row('dogs', idx=True), run=_DOG + 'dogs = [Dog("Rex"), Dog("Mia")]'),
      step('dogs[1]', 'A position picks one dog.', row('dogs', idx=True, lit=[1]), obj('dogs[1]')),
      step('dogs[1].name', 'Then the dot reaches inside.', row('dogs', idx=True, lit=[1]), obj('dogs[1]', lit=['name']), box('dogs[1].name')))
scene('classes/class-with-file',
      step('pets = []', 'Each line is one pet.', file('pets.txt'), row('pets'), run='class Pet:\n    def __init__(self, name, kind):\n        self.name = name\n        self.kind = kind\npets = []'),
      step('parts = line.strip().split(",")', 'Cut the line into its parts.', file('pets.txt', lit=[0]), row('parts'), run='parts = "Rex,dog".split(",")'),
      step('pets.append(Pet(parts[0], parts[1]))', 'Build a Pet from the parts and add it to the list.', row('pets', lit=[0]), obj('pets[0]')),
      files={'pets.txt': 'Rex,dog\nTux,cat\n'})
scene('classes/objects-together',
      step('ana = Person("Ana")\nam = Shift("morning")', 'Two different kinds of object.', obj('ana'), obj('am'), run='class Person:\n    def __init__(self, name):\n        self.name = name\nclass Shift:\n    def __init__(self, slot):\n        self.slot = slot\n        self.crew = []\n    def sign_up(self, p):\n        self.crew.append(p.name)\nana = Person("Ana")\nam = Shift("morning")'),
      step('am.sign_up(ana)', 'Hand one object to the other.', obj('ana', lit=['name']), obj('am'), run=''),
      step('self.crew.append(p.name)', 'The shift reads the person’s name and keeps it.', obj('ana', lit=['name']), obj('am', lit=['crew']), run='am.sign_up(ana)'))

# ---------- exceptions ----------
scene('exceptions/try-except',
      step('int("ten")', 'int can’t read a word. Normally the program ends right here.', broke('int("ten")'), err=True),
      step('try:\n    n = int("ten")\nexcept ValueError:\n    n = 0', 'try it, and if it breaks, do the except part. No crash.', box('n')),
      step('print("still going")', 'And the program carries on.', box('n')))
scene('exceptions/many-excepts',
      step('prices = {"tea": 3}', 'Different things can go wrong.', pairs('prices')),
      step('prices["pie"]', 'A missing key is a KeyError.', pairs('prices'), err=True),
      step('int("abc")', 'A bad number is a ValueError.', broke('int("abc")'), err=True),
      step('except KeyError as e:\n    print("No price for", e)', 'One except for each kind. as e keeps the message for you.', pairs('prices'), run='print("No price for", repr("pie"))'))
scene('exceptions/file-not-found',
      step('open("tea.txt")', 'This file is there.', file('tea.txt'), run=''),
      step('open("cake.txt")', 'This one isn’t.', file('tea.txt'), file('cake.txt'), err=True),
      step('try:\n    f = open("cake.txt")\nexcept FileNotFoundError:\n    print("No cake")', 'Catch it and say something helpful.', file('cake.txt')),
      step('else:\n    print("Found it")', 'else only runs when nothing broke.', file('tea.txt'), run='print("Found it")'),
      files={'tea.txt': 'green\nblack\n'})
scene('exceptions/raise',
      step('temp = 68', 'A thermostat that should stay between 50 and 90.', box('temp')),
      step('t = 120\nt > 90', 'Somebody asks for 120.', box('temp'), ask('t > 90')),
      step('raise ValueError("too hot")', 'raise sets off the alarm yourself.', box('temp'), err=True),
      step('print(temp)', 'The bad number never got in.', box('temp')))
scene('exceptions/propagate-finally',
      step('def half(text):\n    return int(text) / 2', 'No try inside this one.', fn('half("8")')),
      step('half("x")', 'It breaks, so the error travels up to whoever called it.', broke('half("x")'), err=True),
      step('try:\n    half("x")\nexcept ValueError:\n    print("caught")\nfinally:\n    print("always")', 'The caller catches it. finally runs either way.'))
