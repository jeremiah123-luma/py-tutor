// Write-it problems for the "Try and except" set. Same rules as the other coding problems: the reference passes every
// test and every wrong answer fails one (tests/extra-practice.test.ts).
import type { ExamProblem } from '../types';

const py = (...lines: string[]) => lines.join('\n');
const base = { concept: 'exceptions' as const, subskill: 'extra', layout: 'indent' as const, rubric: [], starter: '' };

export const extraExcept: ExamProblem[] = [
  {
    ...base,
    id: 'xe-safe-divide',
    note: 'Write only the function.',
    prompt: py('Define safe_divide(a, b). It returns a divided by b. If b is zero, it returns the string "cannot divide" instead.', 'Use try and except.'),
    tests: [
      { name: 'ordinary numbers', check: 'print(safe_divide(9, 2))', expectStdout: '4.5', why: 'Return a / b.' },
      { name: 'dividing by zero', check: 'print(safe_divide(5, 0))', expectStdout: 'cannot divide', why: 'Catch ZeroDivisionError and return the string.' },
      { name: 'zero divided by something', check: 'print(safe_divide(0, 5))', expectStdout: '0.0', hidden: true, why: 'Only a zero divisor is a problem.' },
    ],
    hints: ['Put the division under try:.', 'The error for dividing by zero is ZeroDivisionError.', 'return a / b inside try, and return "cannot divide" inside except ZeroDivisionError:.'],
    reference: py('def safe_divide(a, b):', '    try:', '        return a / b', '    except ZeroDivisionError:', '        return "cannot divide"'),
    wrong: [
      py('def safe_divide(a, b):', '    return a / b'),
      py('def safe_divide(a, b):', '    try:', '        print(a / b)', '    except ZeroDivisionError:', '        print("cannot divide")'),
      py('def safe_divide(a, b):', '    if a == 0 or b == 0:', '        return "cannot divide"', '    return a / b'),
    ],
  },
  {
    ...base,
    id: 'xe-sum-numbers',
    note: 'Write only the function.',
    prompt: py('Define sum_numbers(words). words is a list of strings. Return the total of the ones that are whole numbers, and skip the rest.', '    sum_numbers(["4", "six", "10"])', 'returns 14.'),
    tests: [
      { name: 'the example', check: 'print(sum_numbers(["4", "six", "10"]))', expectStdout: '14', why: 'int() raises ValueError for "six". Skip that one and carry on.' },
      { name: 'a bad one first', check: 'print(sum_numbers(["x", "2", "3"]))', expectStdout: '5', why: 'The try goes inside the loop, so one bad word does not end it.' },
      { name: 'nothing to add', check: 'print(sum_numbers(["a", ""]))', expectStdout: '0', hidden: true, why: 'Start the total at 0.' },
      { name: 'negative numbers', check: 'print(sum_numbers(["-3", "8"]))', expectStdout: '5', hidden: true, why: 'int() already reads "-3".' },
    ],
    hints: ['Start total at 0 and loop over words.', 'Inside the loop: try to add int(word).', 'except ValueError: pass (or continue). Return total after the loop.'],
    reference: py('def sum_numbers(words):', '    total = 0', '    for word in words:', '        try:', '            total += int(word)', '        except ValueError:', '            pass', '    return total'),
    wrong: [
      py('def sum_numbers(words):', '    total = 0', '    try:', '        for word in words:', '            total += int(word)', '    except ValueError:', '        pass', '    return total'),
      py('def sum_numbers(words):', '    total = 0', '    for word in words:', '        total += int(word)', '    return total'),
      py('def sum_numbers(words):', '    total = 0', '    for word in words:', '        if word.isdigit():', '            total += int(word)', '    return total'),
    ],
  },
  {
    ...base,
    id: 'xe-count-lines',
    note: 'Write only the function.',
    prompt: py('Define line_count(filename). Return how many lines the file has. If there is no such file, return -1.'),
    tests: [
      { name: 'three lines', files: { 'a.txt': 'one\ntwo\nthree\n' }, check: 'print(line_count("a.txt"))', expectStdout: '3', why: 'Open the file and count one for each line.' },
      { name: 'a missing file', check: 'print(line_count("nope.txt"))', expectStdout: '-1', why: 'open() raises FileNotFoundError. Catch it and return -1.' },
      { name: 'an empty file', files: { 'e.txt': '' }, check: 'print(line_count("e.txt"))', expectStdout: '0', hidden: true, why: 'An empty file has no lines, which is not the same as missing.' },
    ],
    hints: ['open() is the line that can fail, so it goes under try:.', 'Count with a for loop over the file, or len(source.readlines()).', 'except FileNotFoundError: return -1.'],
    reference: py('def line_count(filename):', '    try:', '        source = open(filename)', '    except FileNotFoundError:', '        return -1', '    count = len(source.readlines())', '    source.close()', '    return count'),
    wrong: [
      py('def line_count(filename):', '    source = open(filename)', '    count = len(source.readlines())', '    source.close()', '    return count'),
      py('def line_count(filename):', '    try:', '        source = open(filename)', '        return len(source.read())', '    except FileNotFoundError:', '        return -1'),
      py('def line_count(filename):', '    try:', '        source = open(filename)', '        return len(source.readlines())', '    except FileNotFoundError:', '        return 0'),
    ],
  },
  {
    ...base,
    id: 'xe-ask-until',
    note: 'Use input() with no prompt text inside the brackets.',
    prompt: py('Read lines until one of them is a whole number. For every line that is not, print Try again. Then print that number doubled.', 'If the input is', '    cat', '    7', 'the program prints', '    Try again', '    14'),
    tests: [
      { name: 'one bad line, then a number', stdin: ['cat', '7'], expectStdout: 'Try again\n14', why: 'Loop until int() works. Print Try again in the except.' },
      { name: 'a number straight away', stdin: ['21'], expectStdout: '42', why: 'No Try again when the first line is fine.' },
      { name: 'several bad lines', stdin: ['a', 'b', '3.5', '-4'], expectStdout: 'Try again\nTry again\nTry again\n-8', hidden: true, why: 'int("3.5") is a ValueError too.' },
    ],
    hints: ['Use while True:.', 'Under try: n = int(input()), then break.', 'except ValueError: print("Try again"). Print n * 2 after the loop.'],
    reference: py('while True:', '    try:', '        n = int(input())', '        break', '    except ValueError:', '        print("Try again")', 'print(n * 2)'),
    wrong: [
      py('n = int(input())', 'print(n * 2)'),
      py('try:', '    n = int(input())', '    print(n * 2)', 'except ValueError:', '    print("Try again")'),
      py('while True:', '    line = input()', '    if line.isdigit():', '        break', '    print("Try again")', 'print(int(line) * 2)'),
    ],
  },
];
