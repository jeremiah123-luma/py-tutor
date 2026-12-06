// Extra Try it problems ("Try more?") for the files topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');
// The same hidden checks the lessons use (../files.ts): every file the program opened is closed by the end.
const ALL_CLOSED =
  'import io\nfor _v in list(globals().values()):\n    if isinstance(_v, io.IOBase):\n        assert _v.closed, "A file is still open when the program ends. Call f.close() once you are done with it."';
const FN_CLOSED = (call: string) =>
  'import builtins\n_opened = []\n_real_open = builtins.open\ndef _track(*args, **kwargs):\n    _f = _real_open(*args, **kwargs)\n    _opened.append(_f)\n    return _f\nbuiltins.open = _track\ntry:\n    ' +
  call +
  '\nfinally:\n    builtins.open = _real_open\nfor _f in _opened:\n    assert _f.closed, "A file the function opened is still open when it returns. Close every file before the function ends."';

export const filesMore: Record<string, Problem[]> = {
  'files-or-do': [
    {
      id: 'files-or-do-more-1',
      subskill: 'open-read',
      prompt: 'Read a file name with input(). Open that file, and print everything in it in lowercase letters.',
      starter: 'name = input()\n# open the file, read it, close it, print it in lowercase\n',
      tests: [
        { name: 'sign.txt', stdin: ['sign.txt'], files: { 'sign.txt': 'SALE TODAY\nALL HATS HALF OFF\n' }, expectStdout: 'sale today\nall hats half off', why: 'Both lines of the file should print in lowercase. Read the whole file with f.read() and use .lower() on that string.' },
        { name: 'a different file', stdin: ['memo.txt'], files: { 'sign.txt': 'SALE\n', 'memo.txt': 'Call Mom\n' }, expectStdout: 'call mom', hidden: true, why: 'this test types a different file name. Open the name input() gave you, open(name), not a fixed name like "sign.txt".' },
        { name: 'closes the file', stdin: ['sign.txt'], files: { 'sign.txt': 'SALE TODAY\nALL HATS HALF OFF\n' }, check: ALL_CLOSED, hidden: true, why: 'The file is never closed. Call f.close() after f.read().' },
      ],
      rubric: [],
      hints: [
        'Three steps: open the file, read it, close it. Then print.',
        'Open the file using the name the user typed: open(name), not open("name").',
        'f.read() returns the contents as a string. Close the file, then print that string with .lower() on it.',
      ],
      reference: py('name = input()', 'f = open(name)', 'contents = f.read()', 'f.close()', 'print(contents.lower())'),
      wrong: [
        py('name = input()', 'f = open("sign.txt")', 'contents = f.read()', 'f.close()', 'print(contents.lower())'),
        py('name = input()', 'f = open(name)', 'contents = f.read()', 'f.close()', 'print(contents)'),
        py('name = input()', 'f = open(name)', 'contents = f.read()', 'f.close()', 'print(name.lower())'),
        py('name = input()', 'f = open(name)', 'contents = f.readline()', 'f.close()', 'print(contents.lower())'),
        py('name = input()', 'f = open(name)', 'contents = f.read()', 'print(contents.lower())'),
      ],
    },
    {
      id: 'files-or-do-more-2',
      subskill: 'open-read',
      prompt: 'Read a file name with input(). Open that file, and print how many characters are in it, as just the number. The end of each line counts as one character too.',
      starter: 'name = input()\n# open the file, read it, close it, print the count\n',
      tests: [
        { name: 'code.txt', stdin: ['code.txt'], files: { 'code.txt': 'open sesame\n' }, expectStdout: '12', why: 'open sesame is 11 characters and the end of the line is 1 more, so 12. Use len() on the string f.read() gives you, not on the file name.' },
        { name: 'a different file, two lines', stdin: ['list.txt'], files: { 'code.txt': 'open sesame\n', 'list.txt': 'ab\ncd\n' }, expectStdout: '6', hidden: true, why: 'ab and cd are 4 characters and the 2 line ends make 6. Read the whole file, not one line, and open the name that was typed, open(name).' },
        { name: 'closes the file', stdin: ['code.txt'], files: { 'code.txt': 'open sesame\n' }, check: ALL_CLOSED, hidden: true, why: 'The file is never closed. Call f.close() after f.read().' },
      ],
      rubric: [],
      hints: [
        'Three steps: open the file, read it, close it. Then print.',
        'f is the file object, not the text. f.read() returns the contents as one string.',
        'len() of a string is how many characters it has. Print len() of the string you read.',
      ],
      reference: py('name = input()', 'f = open(name)', 'contents = f.read()', 'f.close()', 'print(len(contents))'),
      wrong: [
        py('name = input()', 'f = open("code.txt")', 'contents = f.read()', 'f.close()', 'print(len(contents))'),
        py('name = input()', 'f = open(name)', 'contents = f.read()', 'f.close()', 'print(len(name))'),
        py('name = input()', 'f = open(name)', 'contents = f.readline()', 'f.close()', 'print(len(contents))'),
        py('name = input()', 'f = open(name)', 'print(len(f))', 'f.close()'),
        py('name = input()', 'f = open(name)', 'contents = f.read()', 'print(len(contents))'),
      ],
    },
  ],

  'files-ln-do': [
    {
      id: 'files-ln-do-more-1',
      subskill: 'lines',
      prompt: 'Read a file name with input(). Each line of the file is one guest\'s name. For every guest, print a greeting like "Welcome, Ana!". No blank lines in between.',
      starter: 'name = input()\n',
      tests: [
        { name: 'three guests', stdin: ['guests.txt'], files: { 'guests.txt': 'Ana\nBen\nCy\n' }, expectStdout: 'Welcome, Ana!\nWelcome, Ben!\nWelcome, Cy!', why: 'Each of the 3 names gets one greeting, with the ! right after the name. Strip the newline off each line first.' },
        { name: 'one guest', stdin: ['solo.txt'], files: { 'solo.txt': 'Dee\n' }, expectStdout: 'Welcome, Dee!', hidden: true, why: 'This file has 1 name, so 1 greeting prints. Open the name that was typed, open(name).' },
        { name: 'no newline at the very end', stdin: ['pair.txt'], files: { 'pair.txt': 'Ed\nFlo' }, expectStdout: 'Welcome, Ed!\nWelcome, Flo!', hidden: true, why: 'The last line has no newline, but it is still a line. for line in f gives you both names.' },
        { name: 'empty file', stdin: ['empty.txt'], files: { 'empty.txt': '' }, expectStdout: '', hidden: true, why: 'An empty file has no lines, so nothing should print. Let the for loop do the reading.' },
        { name: 'closes the file', stdin: ['guests.txt'], files: { 'guests.txt': 'Ana\nBen\nCy\n' }, check: ALL_CLOSED, hidden: true, why: 'The file is never closed. Call f.close() after the loop.' },
      ],
      rubric: [],
      hints: [
        'Open the file, then use for line in f: to get one name per pass.',
        'Each line ends with "\\n". Use line.strip() so the ! lands right after the name.',
      ],
      reference: py('name = input()', 'f = open(name)', 'for line in f:', '    print(f"Welcome, {line.strip()}!")', 'f.close()'),
      wrong: [
        py('name = input()', 'f = open(name)', 'for line in f:', '    print(f"Welcome, {line}!")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'line = f.readline()', 'print(f"Welcome, {line.strip()}!")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'for line in f.read():', '    print(f"Welcome, {line.strip()}!")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'for line in f:', '    print(f"Welcome, {name}!")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'for line in f:', '    print(f"Welcome, {line.strip()}!")'),
      ],
    },
    {
      id: 'files-ln-do-more-2',
      subskill: 'lines',
      prompt: 'Read a file name with input(). The first line of the file is a title. Print the title in capital letters. Then print every other line with a dash and a space in front, like "- soup". No blank lines in between.',
      starter: 'name = input()\n',
      tests: [
        { name: 'menu', stdin: ['menu.txt'], files: { 'menu.txt': 'Lunch\nsoup\nsalad\n' }, expectStdout: 'LUNCH\n- soup\n- salad', why: 'The title prints once in capitals, then the 2 other lines each get a dash. Read the title with f.readline() before the loop, and strip the newline off every line.' },
        { name: 'no newline at the very end', stdin: ['trip.txt'], files: { 'trip.txt': 'Trip\nmap\nsnacks' }, expectStdout: 'TRIP\n- map\n- snacks', hidden: true, why: 'The last line has no newline, but it is still a line. The loop picks up after the title and gives you the 2 lines that are left.' },
        { name: 'one item', stdin: ['pack.txt'], files: { 'pack.txt': 'Pack\nsocks\n' }, expectStdout: 'PACK\n- socks', hidden: true, why: 'This file has a title and 1 other line. Only the title is in capitals, and only the other line gets a dash.' },
        { name: 'closes the file', stdin: ['menu.txt'], files: { 'menu.txt': 'Lunch\nsoup\nsalad\n' }, check: ALL_CLOSED, hidden: true, why: 'The file is never closed. Call f.close() after the loop.' },
      ],
      rubric: [],
      hints: [
        'f.readline() reads one line, the first one. Do that before the loop and print it in capitals.',
        'for line in f: then gives you only the lines that are left, because your place in the file never jumps back.',
        'Every line ends with "\\n", the title too. Use .strip() on each one before you print it.',
      ],
      reference: py('name = input()', 'f = open(name)', 'title = f.readline()', 'print(title.strip().upper())', 'for line in f:', '    print(f"- {line.strip()}")', 'f.close()'),
      wrong: [
        py('name = input()', 'f = open(name)', 'title = f.readline()', 'print(title.upper())', 'for line in f:', '    print(f"- {line.strip()}")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'title = f.readline()', 'print(title.strip().upper())', 'for line in f:', '    print(f"- {line}")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'for line in f:', '    print(f"- {line.strip()}")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'title = f.readline()', 'print(title.strip())', 'for line in f:', '    print(f"- {line.strip()}")', 'f.close()'),
        py('name = input()', 'f = open(name)', 'title = f.readline()', 'print(title.strip().upper())', 'for line in f:', '    print(f"- {line.strip()}")'),
      ],
    },
  ],

  'files-pa-do': [
    {
      id: 'files-pa-do-more-1',
      subskill: 'parse',
      prompt: 'Read a file name with input(). Each line of the file is a student, a space, and a whole number quiz score, like "Ana 8". Print the total of all the scores as "Total: 25". Then print how many students scored 7 or more as "Passed: 2".',
      starter: 'name = input()\ntotal = 0\npassed = 0\n',
      tests: [
        { name: 'three students', stdin: ['quiz.txt'], files: { 'quiz.txt': 'Ana 8\nBen 5\nCy 12\n' }, expectStdout: 'Total: 25\nPassed: 2', why: 'Each line prints once, after the loop. Ana and Cy scored 7 or more, so 2 passed. Turn each score into an int before adding or comparing.' },
        { name: 'exactly 7', stdin: ['unit.txt'], files: { 'unit.txt': 'Dee 7\nEd 6\n' }, expectStdout: 'Total: 13\nPassed: 1', hidden: true, why: 'Dee scored exactly 7, and 7 counts. Use >=, not >.' },
        { name: 'nobody passed', stdin: ['low.txt'], files: { 'low.txt': 'Flo 3\nGus 4\n' }, expectStdout: 'Total: 7\nPassed: 0', hidden: true, why: 'Both scores are under 7, so 0 passed. Count only the scores that are 7 or more, not every line.' },
        { name: 'one student', stdin: ['one.txt'], files: { 'one.txt': 'Hal 10\n' }, expectStdout: 'Total: 10\nPassed: 1', hidden: true, why: 'As strings, "10" is smaller than "7" because 1 comes before 7. Compare the score as an int.' },
      ],
      rubric: [],
      hints: [
        'Strip each line and split it with .split(). The student is parts[0] and the score is parts[1].',
        'parts[1] is text like "8". Turn it into a number with int() before you add it or compare it.',
        'Inside the loop, add the score to total, and if the score is >= 7 add 1 to passed. Print both lines after the loop.',
      ],
      reference: py(
        'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    score = int(parts[1])', '    total += score',
        '    if score >= 7:', '        passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
      ),
      wrong: [
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    total += parts[1]',
          '    if parts[1] >= 7:', '        passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
        ),
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    total += int(parts[1])',
          '    if parts[1] >= "7":', '        passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
        ),
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    score = int(parts[1])', '    total += score',
          '    if score > 7:', '        passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
        ),
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    score = int(parts[1])', '    total += score',
          '    passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
        ),
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    score = int(parts[1])', '    total += score',
          '    if score >= 7:', '        passed += 1', '    print(f"Total: {total}")', 'f.close()', 'print(f"Passed: {passed}")',
        ),
        py(
          'name = input()', 'total = 0', 'passed = 0', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    score = int(parts[1])', '    total = score',
          '    if score >= 7:', '        passed += 1', 'f.close()', 'print(f"Total: {total}")', 'print(f"Passed: {passed}")',
        ),
      ],
    },
    {
      id: 'files-pa-do-more-2',
      subskill: 'parse',
      prompt: 'Read a file name with input(). Each line of the file is a one-word book title, a space, and its number of pages, like "Dune 412". Print the title with the most pages as "Longest: Dune". Then print its page count as "Pages: 412". If two books tie for the most, print the one that comes first in the file.',
      starter: 'name = input()\nbest_title = ""\nbest_pages = -1\n',
      tests: [
        { name: 'three books', stdin: ['shelf.txt'], files: { 'shelf.txt': 'Holes 233\nDune 412\nEmma 320\n' }, expectStdout: 'Longest: Dune\nPages: 412', why: 'Each line prints once, after the loop. Dune has the most pages, 412. When a book beats the best so far, save both its title and its pages.' },
        { name: 'one book', stdin: ['one.txt'], files: { 'one.txt': 'Matilda 240\n' }, expectStdout: 'Longest: Matilda\nPages: 240', hidden: true, why: 'With 1 book in the file, that book is the longest. Open the name that was typed, open(name).' },
        { name: 'a tie', stdin: ['tie.txt'], files: { 'tie.txt': 'Ivanhoe 300\nUlysses 300\nHatchet 190\n' }, expectStdout: 'Longest: Ivanhoe\nPages: 300', hidden: true, why: 'Ivanhoe and Ulysses both have 300 pages. Use >, not >=, so the first one keeps the spot.' },
        { name: 'short and long', stdin: ['two.txt'], files: { 'two.txt': 'Heidi 95\nEragon 120\n' }, expectStdout: 'Longest: Eragon\nPages: 120', hidden: true, why: 'As strings, "95" is bigger than "120" because 9 comes after 1. Turn the pages into an int before comparing.' },
      ],
      rubric: [],
      hints: [
        'Strip each line and split it with .split(). The title is parts[0] and the pages are parts[1].',
        'parts[1] is text like "412". Turn it into a number with int() before you compare it.',
        'If the pages are bigger than best_pages, save them in best_pages and save the title in best_title. Use >, not >=, so a tie keeps the first book.',
      ],
      reference: py(
        'name = input()', 'best_title = ""', 'best_pages = -1', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    pages = int(parts[1])',
        '    if pages > best_pages:', '        best_pages = pages', '        best_title = parts[0]', 'f.close()', 'print(f"Longest: {best_title}")', 'print(f"Pages: {best_pages}")',
      ),
      wrong: [
        py(
          'name = input()', 'best_title = ""', 'best_pages = ""', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()',
          '    if parts[1] > best_pages:', '        best_pages = parts[1]', '        best_title = parts[0]', 'f.close()', 'print(f"Longest: {best_title}")', 'print(f"Pages: {best_pages}")',
        ),
        py(
          'name = input()', 'best_title = ""', 'best_pages = -1', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    pages = int(parts[1])',
          '    if pages >= best_pages:', '        best_pages = pages', '        best_title = parts[0]', 'f.close()', 'print(f"Longest: {best_title}")', 'print(f"Pages: {best_pages}")',
        ),
        py(
          'name = input()', 'best_title = ""', 'best_pages = -1', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    pages = int(parts[1])',
          '    if pages > best_pages:', '        best_pages = pages', 'f.close()', 'print(f"Longest: {best_title}")', 'print(f"Pages: {best_pages}")',
        ),
        py(
          'name = input()', 'best_title = ""', 'best_pages = -1', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    pages = int(parts[1])',
          '    if pages > best_pages:', '        best_pages = pages', '    best_title = parts[0]', 'f.close()', 'print(f"Longest: {best_title}")', 'print(f"Pages: {best_pages}")',
        ),
        py(
          'name = input()', 'best_title = ""', 'best_pages = -1', 'f = open(name)', 'for line in f:', '    parts = line.strip().split()', '    pages = int(parts[1])',
          '    if pages > best_pages:', '        best_pages = pages', '        best_title = parts[0]', '    print(f"Longest: {best_title}")', 'f.close()', 'print(f"Pages: {best_pages}")',
        ),
      ],
    },
  ],

  'files-wr-do': [
    {
      id: 'files-wr-do-more-1',
      subskill: 'write',
      prompt: 'Read a number n with input(). Write a file called table.txt with n times 1 through n times 10, one per line (for 3: 3, 6, 9, up to 30). If table.txt already has something in it, replace it. Then print "Saved".',
      starter: 'n = int(input())\n',
      tests: [
        { name: 'n = 3, old file replaced', stdin: ['3'], files: { 'table.txt': 'old table\n' }, expectStdout: 'Saved', expectFiles: { 'table.txt': '3\n6\n9\n12\n15\n18\n21\n24\n27\n30\n' }, why: 'table.txt should hold only the 10 answers, 3 through 30, one per line. "w" erases the old table, a newline goes after each number, the loop runs from 1 through 10, and f.close() saves it.' },
        { name: 'n = 7, no file yet', stdin: ['7'], expectStdout: 'Saved', expectFiles: { 'table.txt': '7\n14\n21\n28\n35\n42\n49\n56\n63\n70\n' }, hidden: true, why: 'Start at 1 and include 10 itself: range(1, 11). The first line is 7 and the last is 70.' },
        {
          name: 'ten lines',
          stdin: ['2'],
          check: 'f = open("table.txt")\nlines = f.readlines()\nf.close()\nassert len(lines) == 10, f"table.txt should have 10 lines, but it has {len(lines)}. Put a newline after each number."',
          hidden: true,
          why: 'table.txt should have 10 lines, one for each answer. Put a newline after each number, and loop from 1 through 10.',
        },
      ],
      rubric: [],
      hints: [
        'Open table.txt with mode "w" before the loop. The contents of an existing file are overwritten.',
        'Loop i from 1 to 10 with range(1, 11).',
        'Write str(n * i) + "\\n". write() only accepts string arguments, and it won\'t add the newline for you. Close the file after the loop.',
      ],
      reference: py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(1, 11):', '    f.write(str(n * i) + "\\n")', 'f.close()', 'print("Saved")'),
      wrong: [
        py('n = int(input())', 'f = open("table.txt", "a")', 'for i in range(1, 11):', '    f.write(str(n * i) + "\\n")', 'f.close()', 'print("Saved")'),
        py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(1, 11):', '    f.write(n * i)', 'f.close()', 'print("Saved")'),
        py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(1, 11):', '    f.write(str(n * i))', 'f.close()', 'print("Saved")'),
        py('n = int(input())', 'for i in range(1, 11):', '    f = open("table.txt", "w")', '    f.write(str(n * i) + "\\n")', '    f.close()', 'print("Saved")'),
        py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(10):', '    f.write(str(n * i) + "\\n")', 'f.close()', 'print("Saved")'),
        py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(1, 10):', '    f.write(str(n * i) + "\\n")', 'f.close()', 'print("Saved")'),
        py('n = int(input())', 'f = open("table.txt", "w")', 'for i in range(1, 11):', '    f.write(str(n * i) + "\\n")', 'print("Saved")'),
      ],
    },
    {
      id: 'files-wr-do-more-2',
      subskill: 'write',
      prompt: 'Read a sentence with input(), then a number n with input(). Write a file called lines.txt with the sentence n times, each on its own line. If lines.txt already has something in it, replace it. Then print "Done".',
      starter: 'sentence = input()\nn = int(input())\n',
      tests: [
        { name: 'three times, old file replaced', stdin: ['I will be on time', '3'], files: { 'lines.txt': 'old lines\n' }, expectStdout: 'Done', expectFiles: { 'lines.txt': 'I will be on time\nI will be on time\nI will be on time\n' }, why: 'lines.txt should hold only the sentence, 3 times, one per line. "w" erases the old lines, a newline goes after each sentence, and f.close() saves it.' },
        { name: 'once, no file yet', stdin: ['Hi', '1'], expectStdout: 'Done', expectFiles: { 'lines.txt': 'Hi\n' }, hidden: true, why: 'For n = 1 the file is the sentence 1 time. Let the loop run n times, with range(n). range(1, n) would write nothing.' },
        {
          name: 'one sentence per line',
          stdin: ['ok', '4'],
          check: 'f = open("lines.txt")\nlines = f.readlines()\nf.close()\nassert len(lines) == 4, f"lines.txt should have 4 lines for n = 4, but it has {len(lines)}. Put a newline after each sentence."',
          hidden: true,
          why: 'lines.txt should have 4 lines for n = 4. Put a newline after each sentence.',
        },
      ],
      rubric: [],
      hints: [
        'Open lines.txt with mode "w" before the loop. The contents of an existing file are overwritten.',
        'A loop with range(n) runs n times.',
        'Each pass, write sentence + "\\n". write() won\'t add the newline for you. Close the file after the loop.',
      ],
      reference: py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "w")', 'for i in range(n):', '    f.write(sentence + "\\n")', 'f.close()', 'print("Done")'),
      wrong: [
        py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "a")', 'for i in range(n):', '    f.write(sentence + "\\n")', 'f.close()', 'print("Done")'),
        py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "w")', 'for i in range(n):', '    f.write(sentence)', 'f.close()', 'print("Done")'),
        py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "w")', 'for i in range(1, n):', '    f.write(sentence + "\\n")', 'f.close()', 'print("Done")'),
        py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "w")', 'f.write(sentence * n + "\\n")', 'f.close()', 'print("Done")'),
        py('sentence = input()', 'n = int(input())', 'for i in range(n):', '    f = open("lines.txt", "w")', '    f.write(sentence + "\\n")', '    f.close()', 'print("Done")'),
        py('sentence = input()', 'n = int(input())', 'f = open("lines.txt", "w")', 'for i in range(n):', '    f.write(sentence + "\\n")', 'print("Done")'),
      ],
    },
  ],

  'files-ap-do': [
    {
      id: 'files-ap-do-more-1',
      subskill: 'append',
      prompt: 'guests.txt may already have names in it, one per line. It might not exist yet. Read one name with input(). Add it to the end of guests.txt on its own line, keeping the old names. Then print how many names guests.txt has now, like "Guests: 3".',
      starter: 'name = input()\n# add name to guests.txt, then count the lines\n',
      tests: [
        { name: 'adds to the list', stdin: ['Cy'], files: { 'guests.txt': 'Ana\nBen\n' }, expectStdout: 'Guests: 3', expectFiles: { 'guests.txt': 'Ana\nBen\nCy\n' }, why: 'Ana and Ben have to stay, so open with "a", not "w". Write a newline after the name, close the file, then count every line in the file, old ones too.' },
        { name: 'no file yet', stdin: ['Dee'], expectStdout: 'Guests: 1', expectFiles: { 'guests.txt': 'Dee\n' }, hidden: true, why: 'With no guests.txt yet, "a" makes a new one, and it ends up with 1 name followed by a newline.' },
        { name: 'a longer list', stdin: ['Ed'], files: { 'guests.txt': 'Flo\nGus\nHal\nIvy\n' }, expectStdout: 'Guests: 5', expectFiles: { 'guests.txt': 'Flo\nGus\nHal\nIvy\nEd\n' }, hidden: true, why: 'There were 4 names and 1 was added, so 5. Count the lines in the file, not the names you added.' },
        {
          name: 'newline after the name',
          stdin: ['Cy'],
          files: { 'guests.txt': 'Ana\nBen\n' },
          check: 'f = open("guests.txt")\ntext = f.read()\nf.close()\nassert text.endswith("\\n"), "guests.txt should end with a newline, so the next name added starts on its own line. Write a newline after the name."',
          hidden: true,
          why: 'The name was written with no newline after it, so the next name added would land on the same line. Write the name plus "\\n".',
        },
      ],
      rubric: [],
      hints: [
        'Open guests.txt with mode "a" (append), not "w", so the old names stay.',
        'Write name + "\\n", then close the file.',
        'Then open the file again for reading. readlines() returns a list of strings, one per line, so len(f.readlines()) is the count.',
      ],
      reference: py('name = input()', 'f = open("guests.txt", "a")', 'f.write(name + "\\n")', 'f.close()', 'f = open("guests.txt")', 'print(f"Guests: {len(f.readlines())}")', 'f.close()'),
      wrong: [
        py('name = input()', 'f = open("guests.txt", "w")', 'f.write(name + "\\n")', 'f.close()', 'f = open("guests.txt")', 'print(f"Guests: {len(f.readlines())}")', 'f.close()'),
        py('name = input()', 'f = open("guests.txt", "a")', 'f.write(name)', 'f.close()', 'f = open("guests.txt")', 'print(f"Guests: {len(f.readlines())}")', 'f.close()'),
        py('name = input()', 'f = open("guests.txt", "a")', 'f.write(name + "\\n")', 'f.close()', 'print("Guests: 1")'),
        py('name = input()', 'f = open("guests.txt", "a")', 'f.write(name + "\\n")', 'r = open("guests.txt")', 'print(f"Guests: {len(r.readlines())}")', 'r.close()'),
        py('name = input()', 'f = open("guests.txt", "a")', 'f.write(name + "\\n")', 'f.close()', 'f = open("guests.txt")', 'print(f"Guests: {len(f.read())}")', 'f.close()'),
      ],
    },
    {
      id: 'files-ap-do-more-2',
      subskill: 'append',
      prompt: 'journal.txt may already have lines in it. It might not exist yet. Read lines with input() until you get "end" (don\'t save "end"). Add each line to the end of journal.txt on its own line, keeping the old lines. Then print everything that is in journal.txt now.',
      starter: 'line = input()\nwhile line != "end":\n    # add line to journal.txt\n    line = input()\n',
      tests: [
        { name: 'adds to the journal', stdin: ['Ran two miles', 'Made soup', 'end'], files: { 'journal.txt': 'Slept late\n' }, expectStdout: 'Slept late\nRan two miles\nMade soup', expectFiles: { 'journal.txt': 'Slept late\nRan two miles\nMade soup\n' }, why: 'Slept late has to stay, so open with "a", not "w". Write a newline after each line, close the file, then open it again to read and print all 3 lines.' },
        { name: 'no file yet', stdin: ['Day one', 'end'], expectStdout: 'Day one', expectFiles: { 'journal.txt': 'Day one\n' }, hidden: true, why: 'With no journal.txt yet, "a" makes a new one. It ends up with 1 line followed by a newline.' },
        { name: 'nothing to add', stdin: ['end'], files: { 'journal.txt': 'Slept late\nMade soup\n' }, expectStdout: 'Slept late\nMade soup', expectFiles: { 'journal.txt': 'Slept late\nMade soup\n' }, hidden: true, why: 'Nothing new was typed, but the file still has 2 lines. Print what is in the file, not only what you added.' },
      ],
      rubric: [],
      hints: [
        'Open journal.txt with mode "a" (append), not "w", so the old lines stay.',
        'Write line + "\\n" each time through the loop, and close the file after the loop.',
        'Then open the file again for reading and print what f.read() gives you. Close it again.',
      ],
      reference: py('f = open("journal.txt", "a")', 'line = input()', 'while line != "end":', '    f.write(line + "\\n")', '    line = input()', 'f.close()', 'f = open("journal.txt")', 'print(f.read())', 'f.close()'),
      wrong: [
        py('f = open("journal.txt", "w")', 'line = input()', 'while line != "end":', '    f.write(line + "\\n")', '    line = input()', 'f.close()', 'f = open("journal.txt")', 'print(f.read())', 'f.close()'),
        py('f = open("journal.txt", "a")', 'line = input()', 'while line != "end":', '    f.write(line)', '    line = input()', 'f.close()', 'f = open("journal.txt")', 'print(f.read())', 'f.close()'),
        py('f = open("journal.txt", "a")', 'line = input()', 'while line != "end":', '    f.write(line + "\\n")', '    print(line)', '    line = input()', 'f.close()'),
        py('f = open("journal.txt", "a")', 'line = input()', 'while line != "end":', '    f.write(line + "\\n")', '    line = input()', 'r = open("journal.txt")', 'print(r.read())', 'r.close()'),
        py('f = open("journal.txt", "a")', 'line = input()', 'while line != "end":', '    line = input()', '    f.write(line + "\\n")', 'f.close()', 'f = open("journal.txt")', 'print(f.read())', 'f.close()'),
      ],
    },
  ],

  'files-fd-do': [
    {
      id: 'files-fd-do-more-1',
      subskill: 'file-to-dict',
      prompt: 'orders.txt has lines like "tea,2": a drink, a comma, then how many cups. A drink can show up more than once. Add up the cups for each drink. Write totals.txt (replace it if it exists) with one line per drink, like "tea: 5", in the order drinks first appear in orders.txt. Then print how many different drinks there are, as just the number.',
      starter: 'cups = {}\n',
      tests: [
        { name: 'repeated drinks', files: { 'orders.txt': 'tea,2\ncocoa,1\ntea,3\n' }, expectStdout: '2', expectFiles: { 'totals.txt': 'tea: 5\ncocoa: 1\n' }, why: 'tea shows up twice, so its line is 2 + 3 = 5, and there are 2 different drinks (not 3 lines). Add to a drink that is already a key instead of replacing it, and close totals.txt so it is saved.' },
        { name: 'every drink once', files: { 'orders.txt': 'milk,4\njuice,6\n' }, expectStdout: '2', expectFiles: { 'totals.txt': 'milk: 4\njuice: 6\n' }, hidden: true, why: 'Each of the 2 drinks is in the file once, so each total is its own number. Every line in totals.txt ends with a newline.' },
        { name: 'one drink, three times', files: { 'orders.txt': 'latte,1\nlatte,2\nlatte,4\n', 'totals.txt': 'old totals\n' }, expectStdout: '1', expectFiles: { 'totals.txt': 'latte: 7\n' }, hidden: true, why: 'latte is the only drink, and 1 + 2 + 4 = 7. Open totals.txt with "w" so the old totals are erased.' },
        { name: 'drinks out of alphabetical order', files: { 'orders.txt': 'soda,3\nchai,4\nsoda,1\n' }, expectStdout: '2', expectFiles: { 'totals.txt': 'soda: 4\nchai: 4\n' }, hidden: true, why: 'totals.txt has to list drinks in the order they first appear in orders.txt (here soda, then chai), not sorted.' },
      ],
      rubric: [],
      hints: [
        'Same as the example, but if the drink is already a key, add to it instead of replacing it.',
        'Convert the cups with int() before adding, or "2" + "3" becomes "23".',
        'After the loop, open totals.txt with "w" and loop over cups.items(), writing f"{drink}: {total}\\n". len(cups) is the number of drinks.',
      ],
      reference: py(
        'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    if drink in cups:', '        cups[drink] += int(count)', '    else:', '        cups[drink] = int(count)',
        'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'out.close()', 'print(len(cups))',
      ),
      wrong: [
        py(
          'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    cups[drink] = int(count)',
          'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'out.close()', 'print(len(cups))',
        ),
        py(
          'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    if drink in cups:', '        cups[drink] += count', '    else:', '        cups[drink] = count',
          'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'out.close()', 'print(len(cups))',
        ),
        py(
          'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    if drink in cups:', '        cups[drink] += int(count)', '    else:', '        cups[drink] = int(count)',
          'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}")', 'out.close()', 'print(len(cups))',
        ),
        py(
          'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    if drink in cups:', '        cups[drink] += int(count)', '    else:', '        cups[drink] = int(count)',
          'f.close()', 'out = open("totals.txt", "a")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'out.close()', 'print(len(cups))',
        ),
        py(
          'cups = {}', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    if drink in cups:', '        cups[drink] += int(count)', '    else:', '        cups[drink] = int(count)',
          'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'print(len(cups))',
        ),
        py(
          'cups = {}', 'lines = 0', 'f = open("orders.txt")', 'for line in f:', '    drink, count = line.strip().split(",")', '    lines += 1', '    if drink in cups:', '        cups[drink] += int(count)', '    else:', '        cups[drink] = int(count)',
          'f.close()', 'out = open("totals.txt", "w")', 'for drink, total in cups.items():', '    out.write(f"{drink}: {total}\\n")', 'out.close()', 'print(lines)',
        ),
      ],
    },
    {
      id: 'files-fd-do-more-2',
      subskill: 'file-to-dict',
      prompt: 'visits.txt has one name per line, one line for each time that person came to the gym. A name can show up more than once. Count the visits for each person. Write counts.txt (replace it if it exists) with one line per person, like "Ana: 2", in the order names first appear in visits.txt. Then print how many different people there are, as just the number.',
      starter: 'counts = {}\n',
      tests: [
        { name: 'repeat visitors', files: { 'visits.txt': 'Ana\nBen\nAna\n' }, expectStdout: '2', expectFiles: { 'counts.txt': 'Ana: 2\nBen: 1\n' }, why: 'Ana came twice, so her line is 2, and there are 2 different people (not 3 lines). Strip each line, add 1 for a name that is already a key, and close counts.txt so it is saved.' },
        { name: 'everyone once', files: { 'visits.txt': 'Cy\nDee\nEd\n' }, expectStdout: '3', expectFiles: { 'counts.txt': 'Cy: 1\nDee: 1\nEd: 1\n' }, hidden: true, why: 'Each of the 3 people came once. A new name starts at 1, not 0.' },
        { name: 'one person, old counts file', files: { 'visits.txt': 'Flo\nFlo\nFlo\nFlo\n', 'counts.txt': 'old counts\n' }, expectStdout: '1', expectFiles: { 'counts.txt': 'Flo: 4\n' }, hidden: true, why: 'Flo came 4 times and is the only person. Open counts.txt with "w" so the old counts are erased.' },
        { name: 'no newline at the very end', files: { 'visits.txt': 'Zed\nAmy\nZed' }, expectStdout: '2', expectFiles: { 'counts.txt': 'Zed: 2\nAmy: 1\n' }, hidden: true, why: 'The last Zed has no newline after it. Without strip, the two Zed lines count as two different people. The order is Zed, then Amy, as they first appear, not sorted.' },
      ],
      rubric: [],
      hints: [
        'Each line is just a name. Strip it, and use it as the key.',
        'If the name is already a key, add 1 to its value. If not, store it with the value 1.',
        'After the loop, open counts.txt with "w" and loop over counts.items(), writing f"{name}: {count}\\n". len(counts) is the number of people.',
      ],
      reference: py(
        'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 1',
        'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'out.close()', 'print(len(counts))',
      ),
      wrong: [
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 1',
          'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'out.close()', 'print(len(counts))',
        ),
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    counts[name] = 1',
          'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'out.close()', 'print(len(counts))',
        ),
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 0',
          'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'out.close()', 'print(len(counts))',
        ),
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 1',
          'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}")', 'out.close()', 'print(len(counts))',
        ),
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 1',
          'f.close()', 'out = open("counts.txt", "a")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'out.close()', 'print(len(counts))',
        ),
        py(
          'counts = {}', 'f = open("visits.txt")', 'for line in f:', '    name = line.strip()', '    if name in counts:', '        counts[name] += 1', '    else:', '        counts[name] = 1',
          'f.close()', 'out = open("counts.txt", "w")', 'for name, count in counts.items():', '    out.write(f"{name}: {count}\\n")', 'print(len(counts))',
        ),
      ],
    },
  ],

  'files-cc-do': [
    {
      id: 'files-cc-do-more-1',
      subskill: 'cursor-count',
      prompt: 'Write a function word_report(name). It opens the file called name and returns a string that tells how many words and how many lines the file has, like "Words: 6, Lines: 2". That is the answer when the file holds pack a lunch and lock the door, each on its own line ending in a newline. Close the file before you return. Only write the function: the tests call it.',
      starter: 'def word_report(name):\n',
      tests: [
        { name: 'two lines', files: { 'todo.txt': 'pack a lunch\nlock the door\n' }, check: 'print(word_report("todo.txt"))', expectStdout: 'Words: 6, Lines: 2', why: 'pack a lunch is 3 words and lock the door is 3 more: 6 words on 2 lines. Return the string, don\'t print it. If the lines come out as 0, a read() already moved the cursor to the end.' },
        { name: 'empty file', files: { 'empty.txt': '' }, check: 'print(word_report("empty.txt"))', expectStdout: 'Words: 0, Lines: 0', hidden: true, why: 'An empty file has 0 words and 0 lines. Open the name the function was given, open(name).' },
        { name: 'no newline at the end', files: { 'one.txt': 'one two' }, check: 'print(word_report("one.txt"))', expectStdout: 'Words: 2, Lines: 1', hidden: true, why: 'The last line has no newline, but it is still a line. Counting "\\n" characters misses it. readlines() counts it.' },
        { name: 'a blank line', files: { 'gap.txt': 'a\n\nb\n' }, check: 'print(word_report("gap.txt"))', expectStdout: 'Words: 2, Lines: 3', hidden: true, why: 'A blank line is still a line, so there are 3 lines, but it has no words. Use split() with nothing inside to count words.' },
        { name: 'closes the file', files: { 'todo.txt': 'pack a lunch\nlock the door\n' }, check: FN_CLOSED('word_report("todo.txt")'), hidden: true, why: 'The file is never closed. Call f.close() before the return.' },
      ],
      rubric: [],
      hints: [
        'f.readlines() gives the lines. len() of that list is the line count.',
        'Loop over the lines and add len(line.split()) to a word count.',
        'Build the answer with an f-string, f"Words: {words}, Lines: {len(lines)}", and return it after f.close().',
      ],
      reference: py(
        'def word_report(name):', '    f = open(name)', '    lines = f.readlines()', '    f.close()', '    words = 0', '    for line in lines:', '        words += len(line.split())',
        '    return f"Words: {words}, Lines: {len(lines)}"',
      ),
      wrong: [
        py('def word_report(name):', '    f = open(name)', '    text = f.read()', '    lines = f.readlines()', '    f.close()', '    return f"Words: {len(text.split())}, Lines: {len(lines)}"'),
        py('def word_report(name):', '    f = open(name)', '    text = f.read()', '    f.close()', '    lines = text.count("\\n")', '    return f"Words: {len(text.split())}, Lines: {lines}"'),
        py(
          'def word_report(name):', '    f = open(name)', '    lines = f.readlines()', '    f.close()', '    words = 0', '    for line in lines:', '        words += len(line.split(" "))',
          '    return f"Words: {words}, Lines: {len(lines)}"',
        ),
        py(
          'def word_report(name):', '    f = open(name)', '    lines = f.readlines()', '    f.close()', '    words = 0', '    for line in lines:', '        words += len(line.split())',
          '    print(f"Words: {words}, Lines: {len(lines)}")',
        ),
        py(
          'def word_report(name):', '    f = open(name)', '    lines = f.readlines()', '    words = 0', '    for line in lines:', '        words += len(line.split())',
          '    return f"Words: {words}, Lines: {len(lines)}"',
        ),
        py(
          'def word_report(name):', '    f = open(name)', '    lines = f.readlines()', '    f.close()', '    words = 0', '    for line in lines:', '        words += len(line)',
          '    return f"Words: {words}, Lines: {len(lines)}"',
        ),
      ],
    },
    {
      id: 'files-cc-do-more-2',
      subskill: 'cursor-count',
      prompt: 'Write a function peek(name). It opens the file called name and returns a string with two things split by one space: the first 5 characters of the file, then how many characters come after those 5. Every character counts, newlines too. If the file holds hello world on one line ending in a newline, peek returns "hello 7". Close the file before you return. Only write the function: the tests call it.',
      starter: 'def peek(name):\n',
      tests: [
        { name: 'one line', files: { 'hi.txt': 'hello world\n' }, check: 'print(peek("hi.txt"))', expectStdout: 'hello 7', why: 'hello is the first 5 characters. After it come a space, world, and the newline: 7 characters. Use read(5), then read() for the rest. Return the string, don\'t print it.' },
        { name: 'two lines', files: { 'snack.txt': 'apple pie\nand tea\n' }, check: 'print(peek("snack.txt"))', expectStdout: 'apple 13', hidden: true, why: 'After apple there are 13 characters, spread over both lines. read() with nothing inside reads all the rest, not just one line.' },
        { name: 'exactly 5 characters', files: { 'num.txt': 'seven' }, check: 'print(peek("num.txt"))', expectStdout: 'seven 0', hidden: true, why: 'The file has exactly 5 characters, so 0 are left after them. Count only what comes after the first 5.' },
        { name: 'closes the file', files: { 'hi.txt': 'hello world\n' }, check: FN_CLOSED('peek("hi.txt")'), hidden: true, why: 'The file is never closed. Call f.close() before the return.' },
      ],
      rubric: [],
      hints: [
        'f.read(5) reads the next 5 characters and moves the cursor past them.',
        'After that, f.read() with nothing inside reads everything that is left. len() of that string is the second number.',
        'Build the answer with an f-string, f"{start} {len(rest)}", and return it after f.close().',
      ],
      reference: py('def peek(name):', '    f = open(name)', '    start = f.read(5)', '    rest = f.read()', '    f.close()', '    return f"{start} {len(rest)}"'),
      wrong: [
        py('def peek(name):', '    f = open(name)', '    start = f.read(5)', '    rest = f.read(5)', '    f.close()', '    return f"{start} {len(rest)}"'),
        py('def peek(name):', '    f = open(name)', '    start = f.read(5)', '    rest = f.readline()', '    f.close()', '    return f"{start} {len(rest)}"'),
        py('def peek(name):', '    f = open(name)', '    text = f.read()', '    f.close()', '    return f"{text[:5]} {len(text)}"'),
        py('def peek(name):', '    f = open(name)', '    rest = f.read()', '    start = f.read(5)', '    f.close()', '    return f"{start} {len(rest)}"'),
        py('def peek(name):', '    f = open(name)', '    start = f.read(5)', '    rest = f.read()', '    f.close()', '    print(f"{start} {len(rest)}")'),
        py('def peek(name):', '    f = open(name)', '    start = f.read(5)', '    rest = f.read()', '    return f"{start} {len(rest)}"'),
      ],
    },
  ],

  'files-ff-do': [
    {
      id: 'files-ff-do-more-1',
      subskill: 'file-functions',
      prompt: 'Write a function mark_quiz(in_name, out_name). Each line of the input file should be a student, a comma, and a score made of digits only, like "Ana, 8". Spaces around either piece don\'t matter. For each line, write one line to the output file. If the line has exactly two pieces and the score is all digits, write the student, a colon, a space, the score, a space, and then pass if the score is 6 or more or retry if not, like "Ana: 8 pass". Otherwise write invalid. Replace the output file if it exists. The function returns nothing. Only write the function: the tests call it.',
      starter: 'def mark_quiz(in_name, out_name):\n',
      tests: [
        {
          name: 'two good lines',
          files: { 'quiz.txt': 'Ana, 8\nBen,4\n', 'marks.txt': 'old marks\n' },
          check: 'mark_quiz("quiz.txt", "marks.txt")',
          expectFiles: { 'marks.txt': 'Ana: 8 pass\nBen: 4 retry\n' },
          why: 'One output line per input line, each ending in "\\n". Open the output with "w" so the old marks are replaced, strip the student, and compare the score as a number.',
        },
        {
          name: 'bad lines',
          files: { 'quiz.txt': 'Cy, ten\nDee\nEd, 7, 2\n' },
          check: 'mark_quiz("quiz.txt", "marks.txt")',
          expectFiles: { 'marks.txt': 'invalid\ninvalid\ninvalid\n' },
          hidden: true,
          why: 'ten is not digits, Dee has no comma (one piece), and Ed has three pieces. Check len(parts) == 2 before you touch parts[1].',
        },
        {
          name: 'extra spaces',
          files: { 'quiz.txt': '  Flo ,  10 \n' },
          check: 'mark_quiz("quiz.txt", "marks.txt")',
          expectFiles: { 'marks.txt': 'Flo: 10 pass\n' },
          hidden: true,
          why: 'Strip each piece. The student should be Flo with no spaces, and the score 10. As a number 10 is more than 6, but as a string "10" comes before "6".',
        },
        {
          name: 'other file names, and exactly 6',
          files: { 'unit2.txt': 'Gus,6\n' },
          check: 'mark_quiz("unit2.txt", "out.txt")',
          expectFiles: { 'out.txt': 'Gus: 6 pass\n' },
          hidden: true,
          why: 'Open the names the function was given: open(in_name), not open("quiz.txt"). And 6 counts as 6 or more, so it is pass.',
        },
        {
          name: 'closes both files',
          files: { 'quiz.txt': 'Ana, 8\n' },
          check: FN_CLOSED('mark_quiz("quiz.txt", "marks.txt")'),
          hidden: true,
          why: 'A file is still open when the function returns. Close the input file and the output file.',
        },
      ],
      rubric: [],
      hints: [
        'Open in_name to read and out_name with "w". Loop over the input lines.',
        'parts = line.split(","). The line is good only if len(parts) == 2 and parts[1].strip().isdigit().',
        'For a good line, student = parts[0].strip() and score = int(parts[1]). Write an f-string ending in "\\n". Close both files after the loop.',
      ],
      reference: py(
        'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
        '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
        '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
        '    inf.close()', '    outf.close()',
      ),
      wrong: [
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open("quiz.txt")', '    outf = open("marks.txt", "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0]', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score > 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = parts[1].strip()', '            if score >= "6":',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass")', '            else:', '                outf.write(f"{student}: {score} retry")', '        else:', '            outf.write("invalid")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "a")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()', '    outf.close()',
        ),
        py(
          'def mark_quiz(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            student = parts[0].strip()', '            score = int(parts[1])', '            if score >= 6:',
          '                outf.write(f"{student}: {score} pass\\n")', '            else:', '                outf.write(f"{student}: {score} retry\\n")', '        else:', '            outf.write("invalid\\n")',
          '    inf.close()',
        ),
      ],
    },
    {
      id: 'files-ff-do-more-2',
      subskill: 'file-functions',
      prompt: 'Write a function ticket_bills(in_name, out_name). Each line of the input file should be a name, a comma, and a number of tickets made of digits only, like "Maya, 3". Spaces around either piece don\'t matter. Tickets cost 5 dollars each. For each line, write one line to the output file. If the line has exactly two pieces and the number is all digits, write the name, the word owes, and the cost with a dollar sign, like "Maya owes $15". Otherwise write invalid. Replace the output file if it exists. The function returns nothing. Only write the function: the tests call it.',
      starter: 'def ticket_bills(in_name, out_name):\n',
      tests: [
        {
          name: 'two good lines',
          files: { 'orders.txt': 'Maya, 3\nNoel,10\n', 'bills.txt': 'old bills\n' },
          check: 'ticket_bills("orders.txt", "bills.txt")',
          expectFiles: { 'bills.txt': 'Maya owes $15\nNoel owes $50\n' },
          why: 'One output line per input line, each ending in "\\n". Open the output with "w" so the old bills are replaced, strip the name, and turn the tickets into an int before multiplying by 5.',
        },
        {
          name: 'bad lines',
          files: { 'orders.txt': 'Omar, two\nPia\nQuinn, 4, 1\n' },
          check: 'ticket_bills("orders.txt", "bills.txt")',
          expectFiles: { 'bills.txt': 'invalid\ninvalid\ninvalid\n' },
          hidden: true,
          why: 'two is not digits, Pia has no comma (one piece), and Quinn has three pieces. Check len(parts) == 2 before you touch parts[1].',
        },
        {
          name: 'extra spaces',
          files: { 'orders.txt': '  Rosa ,  2 \n' },
          check: 'ticket_bills("orders.txt", "bills.txt")',
          expectFiles: { 'bills.txt': 'Rosa owes $10\n' },
          hidden: true,
          why: 'Strip each piece. The name should be Rosa with no spaces, and 2 tickets cost 10 dollars.',
        },
        {
          name: 'other file names',
          files: { 'friday.txt': 'Sam,1\n' },
          check: 'ticket_bills("friday.txt", "out.txt")',
          expectFiles: { 'out.txt': 'Sam owes $5\n' },
          hidden: true,
          why: 'Open the names the function was given: open(in_name), not open("orders.txt"). 1 ticket costs 5 dollars.',
        },
        {
          name: 'closes both files',
          files: { 'orders.txt': 'Maya, 3\n' },
          check: FN_CLOSED('ticket_bills("orders.txt", "bills.txt")'),
          hidden: true,
          why: 'A file is still open when the function returns. Close the input file and the output file.',
        },
      ],
      rubric: [],
      hints: [
        'Open in_name to read and out_name with "w". Loop over the input lines.',
        'parts = line.split(","). The line is good only if len(parts) == 2 and parts[1].strip().isdigit().',
        'For a good line, name = parts[0].strip() and cost = int(parts[1]) * 5. Write an f-string ending in "\\n". Close both files after the loop.',
      ],
      reference: py(
        'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
        '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
        '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
      ),
      wrong: [
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open("orders.txt")', '    outf = open("bills.txt", "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0]', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = parts[1].strip() * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}")',
          '        else:', '            outf.write("invalid")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "a")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()', '    outf.close()',
        ),
        py(
          'def ticket_bills(in_name, out_name):', '    inf = open(in_name)', '    outf = open(out_name, "w")', '    for line in inf:', '        parts = line.split(",")',
          '        if len(parts) == 2 and parts[1].strip().isdigit():', '            name = parts[0].strip()', '            cost = int(parts[1]) * 5', '            outf.write(f"{name} owes ${cost}\\n")',
          '        else:', '            outf.write("invalid\\n")', '    inf.close()',
        ),
      ],
    },
  ],
};
