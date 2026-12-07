// Extra Try it problems ("Try more?") for the for-loops topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');
/** The starter that reads a count, then that many whole numbers, into a list with the given name. */
const readInto = (name: string) => py('n = int(input())', `${name} = []`, 'for i in range(n):', `    ${name}.append(int(input()))`);

const SNACKS = 'snacks = ["chips", "pretzels", "popcorn", "cookies", "fruit"]';
const TRAYS = 'trays = [[12, 20, 9], [15, 15, 30], [8, 25, 14]]';
const ORDERS = 'orders = [[6, 9, 4], [12, 3, 5], [7, 7, 10]]';

export const forLoopsMore: Record<string, Problem[]> = {
  'fl-fb-do': [
    {
      id: 'fl-fb-do-more-1',
      subskill: 'for-basics',
      prompt: 'Read one password with input(). Count how many of its characters are digits (0 to 9) and print the count as "Digits: 2". Print only that one line.',
      starter: 'password = input()\n',
      tests: [
        { name: 'blue42', stdin: ['blue42'], expectStdout: 'Digits: 2', why: 'Count only the characters that are digits, and print one line after the loop.' },
        { name: 'no digits', stdin: ['sunshine'], expectStdout: 'Digits: 0', hidden: true, why: 'With no digits the count never changes, so it has to start at 0.' },
        { name: 'all digits', stdin: ['90210'], expectStdout: 'Digits: 5', hidden: true, why: 'Every digit from 0 to 9 counts, and that includes 0.' },
        { name: 'a1b2c3', stdin: ['a1b2c3'], expectStdout: 'Digits: 3', hidden: true, why: 'Print once, after the loop ends. A print inside the loop prints a line for every character.' },
      ],
      rubric: [],
      hints: [
        'Make a counter that starts at 0, before the loop.',
        'The loop hands you one character at a time. Check whether that character is one of the ten digits.',
        'Inside the loop: if ch in "0123456789": then add 1. Print after the loop, not indented.',
      ],
      reference: py('password = input()', 'count = 0', 'for ch in password:', '    if ch in "0123456789":', '        count += 1', 'print(f"Digits: {count}")'),
      wrong: [
        py('password = input()', 'count = 1', 'for ch in password:', '    if ch in "0123456789":', '        count += 1', 'print(f"Digits: {count}")'),
        py('password = input()', 'count = 0', 'for ch in password:', '    if ch in "0123456789":', '        count += 1', '    print(f"Digits: {count}")'),
        py('password = input()', 'count = 0', 'for ch in password:', '    if ch in "123456789":', '        count += 1', 'print(f"Digits: {count}")'),
        py('password = input()', 'for ch in password:', '    count = 0', '    if ch in "0123456789":', '        count += 1', 'print(f"Digits: {count}")'),
      ],
    },
    {
      id: 'fl-fb-do-more-2',
      subskill: 'for-basics',
      prompt: 'Read a ticket number with input(). It is made of digits only, like 4052. Add up its digits and print the sum as "Sum: 11". Print only that one line.',
      starter: 'ticket = input()\n',
      tests: [
        { name: '4052', stdin: ['4052'], expectStdout: 'Sum: 11', why: 'Each character is a string like "4". Turn it into a number with int() before adding it.' },
        { name: 'all zeros', stdin: ['000'], expectStdout: 'Sum: 0', hidden: true, why: 'The total has to start at 0, before the loop.' },
        { name: 'one digit', stdin: ['7'], expectStdout: 'Sum: 7', hidden: true, why: 'Print once, after the loop ends, with the final total.' },
        { name: '999', stdin: ['999'], expectStdout: 'Sum: 27', hidden: true, why: 'Add each digit to the total with +=. A plain = keeps only the last digit.' },
      ],
      rubric: [],
      hints: [
        'Make a total that starts at 0, before the loop.',
        'The loop gives you one character at a time, and each one is a string. What turns "4" into the number 4?',
        'Inside the loop: total += int(ch). Print after the loop, not indented.',
      ],
      reference: py('ticket = input()', 'total = 0', 'for ch in ticket:', '    total += int(ch)', 'print(f"Sum: {total}")'),
      wrong: [
        py('ticket = input()', 'total = 0', 'for ch in ticket:', '    total += ch', 'print(f"Sum: {total}")'),
        py('ticket = input()', 'total = 0', 'for ch in ticket:', '    total = int(ch)', 'print(f"Sum: {total}")'),
        py('ticket = input()', 'total = 0', 'for ch in ticket:', '    total += int(ch)', '    print(f"Sum: {total}")'),
        py('ticket = input()', 'total = 1', 'for ch in ticket:', '    total += int(ch)', 'print(f"Sum: {total}")'),
      ],
    },
  ],

  'fl-ra-do': [
    {
      id: 'fl-ra-do-more-1',
      subskill: 'range',
      prompt: 'Read a whole number n with input(). An elevator goes up from floor 1 to floor n. Print each floor number, one per line, then print Top floor! on the last line. If n is 0, only print Top floor!.',
      starter: 'n = int(input())\n',
      tests: [
        { name: 'to 3', stdin: ['3'], expectStdout: '1\n2\n3\nTop floor!', why: 'range(n) starts at 0. The floors start at 1, so give range a start of 1.' },
        { name: 'to 1', stdin: ['1'], expectStdout: '1\nTop floor!', hidden: true, why: 'range stops before the end number. To include n, the end has to be n + 1.' },
        { name: 'to 0', stdin: ['0'], expectStdout: 'Top floor!', hidden: true, why: 'With n = 0 the loop runs zero times. Print Top floor! after the loop, not inside it.' },
        { name: 'to 5', stdin: ['5'], expectStdout: '1\n2\n3\n4\n5\nTop floor!', hidden: true, why: 'The floors go 1, 2, 3, 4, 5. Floor 5 itself has to print, so the end is n + 1.' },
      ],
      rubric: [],
      hints: [
        'Use two numbers in range: a start and an end.',
        'The end is never included. If the last number you want is n, what should the end be?',
      ],
      reference: py('n = int(input())', 'for floor in range(1, n + 1):', '    print(floor)', 'print("Top floor!")'),
      wrong: [
        py('n = int(input())', 'for floor in range(n):', '    print(floor)', 'print("Top floor!")'),
        py('n = int(input())', 'for floor in range(1, n):', '    print(floor)', 'print("Top floor!")'),
        py('n = int(input())', 'for floor in range(1, n + 1):', '    print(floor)', '    print("Top floor!")'),
        py('n = int(input())', 'for floor in range(n + 1):', '    print(floor)', 'print("Top floor!")'),
      ],
    },
    {
      id: 'fl-ra-do-more-2',
      subskill: 'range',
      prompt: 'Read a whole number n with input(). A timer counts up by tens: print 10, 20, 30 and so on, one number per line, and stop before going past n. If n is one of those numbers, print it too. Then print Ding! on the last line.',
      starter: 'n = int(input())\n',
      tests: [
        { name: 'up to 30', stdin: ['30'], expectStdout: '10\n20\n30\nDing!', why: 'range stops before the end number. To let 30 in, the end has to be n + 1.' },
        { name: 'up to 25', stdin: ['25'], expectStdout: '10\n20\nDing!', hidden: true, why: 'Count by tens with a step of 10. The next number, 30, is past 25, so it stops at 20.' },
        { name: 'up to 5', stdin: ['5'], expectStdout: 'Ding!', hidden: true, why: 'With n = 5 the loop runs zero times. Print Ding! after the loop, not inside it. The count starts at 10, not 0.' },
        { name: 'up to 10', stdin: ['10'], expectStdout: '10\nDing!', hidden: true, why: 'When n is 10, the 10 itself has to print. The end is never included, so use n + 1.' },
      ],
      rubric: [],
      hints: [
        'Counting by tens needs all three numbers in range: a start, an end, and a step.',
        'The start is 10 and the step is 10. The end is never included, so what end lets n itself in?',
      ],
      reference: py('n = int(input())', 'for t in range(10, n + 1, 10):', '    print(t)', 'print("Ding!")'),
      wrong: [
        py('n = int(input())', 'for t in range(10, n, 10):', '    print(t)', 'print("Ding!")'),
        py('n = int(input())', 'for t in range(0, n + 1, 10):', '    print(t)', 'print("Ding!")'),
        py('n = int(input())', 'for t in range(10, n + 1):', '    print(t)', 'print("Ding!")'),
        py('n = int(input())', 'for t in range(10, n + 1, 10):', '    print(t)', '    print("Ding!")'),
      ],
    },
  ],

  'fl-ll-do': [
    {
      id: 'fl-ll-do-more-1',
      subskill: 'list-loops',
      prompt: 'The first input line says how many days follow, and the starter code already reads the pages read on each day into the list pages. Print how many days had at least 20 pages as "Goal days: 2", then the fewest pages in one day as "Fewest: 5". There is always at least one day.',
      starter: readInto('pages') + '\n',
      tests: [
        { name: 'two goal days', stdin: ['4', '12', '30', '5', '22'], expectStdout: 'Goal days: 2\nFewest: 5', why: 'If fewest starts at 0, no day is ever lower, so it stays 0. Start it at pages[0].' },
        { name: 'exactly 20', stdin: ['3', '20', '19', '21'], expectStdout: 'Goal days: 2\nFewest: 19', hidden: true, why: '"At least 20" counts a day with exactly 20. Use >=.' },
        { name: 'every day a goal day', stdin: ['3', '40', '35', '25'], expectStdout: 'Goal days: 3\nFewest: 25', hidden: true, why: 'A day can reach the goal and also be the fewest. Use two separate if statements, not elif.' },
        { name: 'one day', stdin: ['1', '8'], expectStdout: 'Goal days: 0\nFewest: 8', hidden: true, why: 'With one day, the fewest is that day. Start fewest at pages[0] and the count at 0.' },
      ],
      rubric: [],
      hints: [
        'You need two trackers before the loop: a count that starts at 0, and fewest that starts at the first day, pages[0].',
        'Use two separate if statements inside the loop. A day can reach the goal and also be the fewest, so elif would skip the second check.',
      ],
      reference: py(
        readInto('pages'), 'count = 0', 'fewest = pages[0]', 'for p in pages:', '    if p >= 20:', '        count += 1', '    if p < fewest:', '        fewest = p',
        'print(f"Goal days: {count}")', 'print(f"Fewest: {fewest}")',
      ),
      wrong: [
        py(
          readInto('pages'), 'count = 0', 'fewest = 0', 'for p in pages:', '    if p >= 20:', '        count += 1', '    if p < fewest:', '        fewest = p',
          'print(f"Goal days: {count}")', 'print(f"Fewest: {fewest}")',
        ),
        py(
          readInto('pages'), 'count = 0', 'fewest = pages[0]', 'for p in pages:', '    if p > 20:', '        count += 1', '    if p < fewest:', '        fewest = p',
          'print(f"Goal days: {count}")', 'print(f"Fewest: {fewest}")',
        ),
        py(
          readInto('pages'), 'count = 0', 'fewest = pages[0]', 'for p in pages:', '    if p >= 20:', '        count += 1', '    elif p < fewest:', '        fewest = p',
          'print(f"Goal days: {count}")', 'print(f"Fewest: {fewest}")',
        ),
      ],
    },
    {
      id: 'fl-ll-do-more-2',
      subskill: 'list-loops',
      prompt: 'The first input line says how many height readings follow, and the starter code already reads them into the list heights. A negative reading is below sea level. Build a new list of the readings below sea level and print it with print(below). Then print the highest reading as "Highest: 40". There is always at least one reading. Zero is not below sea level.',
      starter: readInto('heights') + '\n',
      tests: [
        { name: 'two below', stdin: ['4', '15', '-8', '40', '-3'], expectStdout: '[-8, -3]\nHighest: 40', why: 'Start with an empty list before the loop and append each negative reading to it.' },
        { name: 'all below', stdin: ['3', '-9', '-3', '-6'], expectStdout: '[-9, -3, -6]\nHighest: -3', hidden: true, why: 'If highest starts at 0, no negative reading ever beats it. Start it at heights[0]. A reading can also be below sea level and the highest, so use two separate ifs.' },
        { name: 'a zero', stdin: ['3', '0', '-2', '7'], expectStdout: '[-2]\nHighest: 7', hidden: true, why: 'Zero is not below sea level. Use < 0, not <= 0.' },
        { name: 'none below', stdin: ['2', '5', '12'], expectStdout: '[]\nHighest: 12', hidden: true, why: 'With nothing below sea level the list stays empty and prints as [].' },
      ],
      rubric: [],
      hints: [
        'You need two trackers before the loop: an empty list, and highest that starts at the first reading, heights[0].',
        'Use two separate if statements inside the loop. A reading can be below sea level and also the highest, so elif would skip the second check.',
        'Add a reading to the new list with append. Print the list and the highest after the loop.',
      ],
      reference: py(
        readInto('heights'), 'below = []', 'highest = heights[0]', 'for h in heights:', '    if h < 0:', '        below.append(h)', '    if h > highest:', '        highest = h',
        'print(below)', 'print(f"Highest: {highest}")',
      ),
      wrong: [
        py(
          readInto('heights'), 'below = []', 'highest = 0', 'for h in heights:', '    if h < 0:', '        below.append(h)', '    if h > highest:', '        highest = h',
          'print(below)', 'print(f"Highest: {highest}")',
        ),
        py(
          readInto('heights'), 'below = []', 'highest = heights[0]', 'for h in heights:', '    if h <= 0:', '        below.append(h)', '    if h > highest:', '        highest = h',
          'print(below)', 'print(f"Highest: {highest}")',
        ),
        py(
          readInto('heights'), 'below = []', 'highest = heights[0]', 'for h in heights:', '    if h < 0:', '        below.append(h)', '    elif h > highest:', '        highest = h',
          'print(below)', 'print(f"Highest: {highest}")',
        ),
      ],
    },
  ],

  'fl-nl-do': [
    {
      id: 'fl-nl-do-more-1',
      subskill: 'nested-lists',
      prompt: 'trays holds the heights of the plants on three trays, and each row is one tray. Read a height with input(). For each tray, print how many of its plants are shorter than that height, like "Tray 1: 2". Number the trays from 1, in row order.',
      starter: TRAYS + '\nheight = int(input())\n',
      tests: [
        { name: 'height 16', stdin: ['16'], expectStdout: 'Tray 1: 2\nTray 2: 2\nTray 3: 2', why: 'Set the count back to 0 at the start of every row, or it keeps the last tray\'s count. Number the trays from 1.' },
        { name: 'height 15', stdin: ['15'], expectStdout: 'Tray 1: 2\nTray 2: 0\nTray 3: 2', hidden: true, why: '"Shorter than" does not count a plant that is exactly that height. Use <.' },
        { name: 'height 50', stdin: ['50'], expectStdout: 'Tray 1: 3\nTray 2: 3\nTray 3: 3', hidden: true, why: 'Each tray only has 3 plants. Set the count back to 0 at the start of every row.' },
        { name: 'height 5', stdin: ['5'], expectStdout: 'Tray 1: 0\nTray 2: 0\nTray 3: 0', hidden: true, why: 'No plant is shorter than 5, so every tray prints 0. Print one line per tray, after its inner loop.' },
      ],
      rubric: [],
      hints: [
        'Outer loop: for row in trays. Inner loop: for plant in row.',
        'Reset the count to 0 inside the outer loop, before the inner loop starts. Print after the inner loop ends, still inside the outer one.',
        'Keep a tray number that starts at 1 and goes up by 1 at the end of each row.',
      ],
      reference: py(
        TRAYS, 'height = int(input())', 'tray = 1', 'for row in trays:', '    count = 0', '    for plant in row:', '        if plant < height:', '            count += 1',
        '    print(f"Tray {tray}: {count}")', '    tray += 1',
      ),
      wrong: [
        py(
          TRAYS, 'height = int(input())', 'tray = 1', 'count = 0', 'for row in trays:', '    for plant in row:', '        if plant < height:', '            count += 1',
          '    print(f"Tray {tray}: {count}")', '    tray += 1',
        ),
        py(
          TRAYS, 'height = int(input())', 'tray = 1', 'for row in trays:', '    count = 0', '    for plant in row:', '        if plant <= height:', '            count += 1',
          '    print(f"Tray {tray}: {count}")', '    tray += 1',
        ),
        py(
          TRAYS, 'height = int(input())', 'tray = 0', 'for row in trays:', '    count = 0', '    for plant in row:', '        if plant < height:', '            count += 1',
          '    print(f"Tray {tray}: {count}")', '    tray += 1',
        ),
      ],
    },
    {
      id: 'fl-nl-do-more-2',
      subskill: 'nested-lists',
      prompt: 'orders holds the prices of what three tables ordered at a diner, and each row is one table. Read a tip amount with input(). For each table, add up its prices, add the tip once, and print the bill like "Table 1: 22". Number the tables from 1, in row order.',
      starter: ORDERS + '\ntip = int(input())\n',
      tests: [
        { name: 'tip 3', stdin: ['3'], expectStdout: 'Table 1: 22\nTable 2: 23\nTable 3: 27', why: 'Set the total back to 0 at the start of every row, or each bill includes the tables before it.' },
        { name: 'tip 0', stdin: ['0'], expectStdout: 'Table 1: 19\nTable 2: 20\nTable 3: 24', hidden: true, why: 'With no tip, each bill is just that table\'s own three prices. Start the total at 0 for every row.' },
        { name: 'tip 10', stdin: ['10'], expectStdout: 'Table 1: 29\nTable 2: 30\nTable 3: 34', hidden: true, why: 'The tip is added once per table, after the inner loop. Inside the inner loop it gets added 3 times.' },
        { name: 'tip 1', stdin: ['1'], expectStdout: 'Table 1: 20\nTable 2: 21\nTable 3: 25', hidden: true, why: 'Number the tables from 1, and add the tip to each table one time.' },
      ],
      rubric: [],
      hints: [
        'Outer loop: for row in orders. Inner loop: for price in row.',
        'Reset the total to 0 inside the outer loop, before the inner loop starts. Add the tip and print after the inner loop ends, still inside the outer one.',
        'Keep a table number that starts at 1 and goes up by 1 at the end of each row.',
      ],
      reference: py(
        ORDERS, 'tip = int(input())', 'table = 1', 'for row in orders:', '    total = 0', '    for price in row:', '        total += price',
        '    print(f"Table {table}: {total + tip}")', '    table += 1',
      ),
      wrong: [
        py(
          ORDERS, 'tip = int(input())', 'table = 1', 'total = 0', 'for row in orders:', '    for price in row:', '        total += price',
          '    print(f"Table {table}: {total + tip}")', '    table += 1',
        ),
        py(
          ORDERS, 'tip = int(input())', 'table = 1', 'for row in orders:', '    total = 0', '    for price in row:', '        total += price + tip',
          '    print(f"Table {table}: {total}")', '    table += 1',
        ),
        py(
          ORDERS, 'tip = int(input())', 'table = 0', 'for row in orders:', '    total = 0', '    for price in row:', '        total += price',
          '    print(f"Table {table}: {total + tip}")', '    table += 1',
        ),
      ],
    },
  ],

  'fl-ml-do': [
    {
      id: 'fl-ml-do-more-1',
      subskill: 'modify-lists',
      prompt: 'The first input line says how many stock counts follow, and the starter code reads them into stock. A count can never be below 0, so change every negative count to exactly 0, right in the list. Then print the list with print(stock), and on the next line how many counts you fixed, like "Fixed: 2".',
      starter: readInto('stock') + '\n',
      tests: [
        { name: 'two negatives', stdin: ['4', '12', '-3', '0', '-1'], expectStdout: '[12, 0, 0, 0]\nFixed: 2', why: 'The list itself has to change. Setting the loop variable to 0 leaves stock the same, so loop over positions and assign stock[i]. A count that is already 0 is not fixed.' },
        { name: 'nothing to fix', stdin: ['3', '4', '9', '2'], expectStdout: '[4, 9, 2]\nFixed: 0', hidden: true, why: 'With no negative counts the list stays the same and the counter stays 0.' },
        { name: 'last one too', stdin: ['2', '-5', '-8'], expectStdout: '[0, 0]\nFixed: 2', hidden: true, why: 'The last count has to be checked too. range(len(stock)) covers every position, 0 up to len(stock) - 1.' },
        { name: 'already 0', stdin: ['3', '0', '-4', '6'], expectStdout: '[0, 0, 6]\nFixed: 1', hidden: true, why: 'A count of exactly 0 is not negative, so it should not count as fixed. Use < 0.' },
      ],
      rubric: [],
      hints: [
        'for x in stock only gives you the values. To change the list you need the position: for i in range(len(stock)):',
        'Inside the loop, check stock[i] < 0. If it is, set stock[i] = 0 and add 1 to a counter that started at 0.',
      ],
      reference: py(readInto('stock'), 'fixed = 0', 'for i in range(len(stock)):', '    if stock[i] < 0:', '        stock[i] = 0', '        fixed += 1', 'print(stock)', 'print(f"Fixed: {fixed}")'),
      wrong: [
        py(readInto('stock'), 'fixed = 0', 'for x in stock:', '    if x < 0:', '        x = 0', '        fixed += 1', 'print(stock)', 'print(f"Fixed: {fixed}")'),
        py(readInto('stock'), 'fixed = 0', 'for i in range(len(stock) - 1):', '    if stock[i] < 0:', '        stock[i] = 0', '        fixed += 1', 'print(stock)', 'print(f"Fixed: {fixed}")'),
        py(readInto('stock'), 'fixed = 0', 'for i in range(len(stock)):', '    if stock[i] <= 0:', '        stock[i] = 0', '        fixed += 1', 'print(stock)', 'print(f"Fixed: {fixed}")'),
      ],
    },
    {
      id: 'fl-ml-do-more-2',
      subskill: 'modify-lists',
      prompt: 'The first input line says how many sensor readings follow, and the starter code reads them into readings. A reading of 0 means the sensor missed, so remove every 0 from the list. Loop over a copy of the list while you remove. Then print the list with print(readings), and on the next line how many you removed, like "Removed: 2".',
      starter: readInto('readings') + '\n',
      tests: [
        { name: 'two zeros', stdin: ['5', '7', '0', '3', '0', '9'], expectStdout: '[7, 3, 9]\nRemoved: 2', why: 'Remove each 0 from readings itself with remove, and add 1 to a counter each time.' },
        { name: 'zeros side by side', stdin: ['4', '0', '0', '5', '0'], expectStdout: '[5]\nRemoved: 3', hidden: true, why: 'Removing while looping over the same list makes the next item slide left and get skipped. Loop over a copy, readings[:].' },
        { name: 'a negative stays', stdin: ['3', '-2', '0', '4'], expectStdout: '[-2, 4]\nRemoved: 1', hidden: true, why: 'Only a reading of exactly 0 is removed. A negative reading stays. Use == 0.' },
        { name: 'no zeros', stdin: ['2', '6', '1'], expectStdout: '[6, 1]\nRemoved: 0', hidden: true, why: 'With no zeros the list stays the same and the counter stays 0.' },
      ],
      rubric: [],
      hints: [
        'Removing from a list while looping over that same list skips items. Loop over a copy instead.',
        'readings[:] makes the copy: for r in readings[:]:',
        'Inside the loop, if r == 0, call readings.remove(r) and add 1 to a counter that started at 0.',
      ],
      reference: py(readInto('readings'), 'removed = 0', 'for r in readings[:]:', '    if r == 0:', '        readings.remove(r)', '        removed += 1', 'print(readings)', 'print(f"Removed: {removed}")'),
      wrong: [
        py(readInto('readings'), 'removed = 0', 'for r in readings:', '    if r == 0:', '        readings.remove(r)', '        removed += 1', 'print(readings)', 'print(f"Removed: {removed}")'),
        py(readInto('readings'), 'removed = 0', 'for r in readings[:]:', '    if r <= 0:', '        readings.remove(r)', '        removed += 1', 'print(readings)', 'print(f"Removed: {removed}")'),
        py(readInto('readings'), 'removed = 0', 'for i in range(len(readings)):', '    if readings[i] == 0:', '        readings.remove(readings[i])', '        removed += 1', 'print(readings)', 'print(f"Removed: {removed}")'),
        py(readInto('readings'), 'removed = 0', 'for r in readings[:]:', '    if r == 0:', '        r = 0', '        removed += 1', 'print(readings)', 'print(f"Removed: {removed}")'),
      ],
    },
  ],

  'fl-mo-do': [
    {
      id: 'fl-mo-do-more-1',
      subskill: 'modules',
      prompt: 'The starter code reads a seed number, then how many times to flip a coin. Call random.seed() with the seed one time, then flip that many times with random.randint(0, 1), where 1 means heads. Print each flip (the 0 or 1) on its own line. Finish with how many were heads, like "Heads: 2".',
      starter: 'import random\nseed = int(input())\nflips = int(input())\n',
      tests: [
        { name: 'seed 3, four flips', stdin: ['3', '4'], expectStdout: '0\n0\n1\n1\nHeads: 2', why: 'A coin flip here is random.randint(0, 1). Both ends are included, so it gives 0 or 1.' },
        { name: 'seed 50, six flips', stdin: ['50', '6'], expectStdout: '1\n1\n1\n0\n1\n1\nHeads: 5', hidden: true, why: 'Seed once, before the loop. Seeding again inside the loop restarts the numbers, so every flip comes out the same.' },
        { name: 'one flip', stdin: ['21', '1'], expectStdout: '0\nHeads: 0', hidden: true, why: 'Save the flip in a variable, then print that variable. Start the heads count at 0.' },
        { name: 'seed 12, eight flips', stdin: ['12', '8'], expectStdout: '1\n1\n1\n0\n1\n0\n1\n1\nHeads: 6', hidden: true, why: 'Call randint one time per flip. Calling it again for the count gives a different number than the one you printed.' },
      ],
      rubric: [],
      hints: [
        'Call random.seed(seed) one time, before the loop. The loop runs range(flips) times.',
        'Inside the loop, save the flip in a variable and print it.',
        'Heads is 1 and tails is 0, so adding each flip to a total that started at 0 counts the heads.',
      ],
      reference: py(
        'import random', 'seed = int(input())', 'flips = int(input())', 'random.seed(seed)', 'heads = 0', 'for i in range(flips):', '    flip = random.randint(0, 1)', '    print(flip)', '    heads += flip',
        'print(f"Heads: {heads}")',
      ),
      wrong: [
        py(
          'import random', 'seed = int(input())', 'flips = int(input())', 'heads = 0', 'for i in range(flips):', '    random.seed(seed)', '    flip = random.randint(0, 1)', '    print(flip)', '    heads += flip',
          'print(f"Heads: {heads}")',
        ),
        py(
          'import random', 'seed = int(input())', 'flips = int(input())', 'random.seed(seed)', 'heads = 0', 'for i in range(flips):', '    flip = random.randrange(0, 1)', '    print(flip)', '    heads += flip',
          'print(f"Heads: {heads}")',
        ),
        py(
          'import random', 'seed = int(input())', 'flips = int(input())', 'random.seed(seed)', 'heads = 0', 'for i in range(flips):', '    print(random.randint(0, 1))', '    heads += random.randint(0, 1)',
          'print(f"Heads: {heads}")',
        ),
      ],
    },
    {
      id: 'fl-mo-do-more-2',
      subskill: 'modules',
      prompt: 'The starter code has a list of five snacks, then reads a seed number and how many snacks to pick. Call random.seed() with the seed one time. For each pick, get a random position with random.randint(0, 4) and print the snack at that position on its own line. The same snack can come up twice. Finish by printing Enjoy! on the last line.',
      starter: 'import random\n' + SNACKS + '\nseed = int(input())\npicks = int(input())\n',
      tests: [
        { name: 'seed 9, four picks', stdin: ['9', '4'], expectStdout: 'cookies\nfruit\npopcorn\npopcorn\nEnjoy!', why: 'The positions go 0 to 4, so use random.randint(0, 4). randint(1, 5) can ask for position 5, which does not exist.' },
        { name: 'seed 64, six picks', stdin: ['64', '6'], expectStdout: 'cookies\nchips\nfruit\ncookies\nfruit\nchips\nEnjoy!', hidden: true, why: 'Seed once, before the loop. Seeding again inside the loop restarts the numbers, so every pick comes out the same.' },
        { name: 'one pick', stdin: ['30', '1'], expectStdout: 'fruit\nEnjoy!', hidden: true, why: 'fruit is at position 4, the last one. randint(0, 4) includes the 4. randrange(0, 4) never gives it.' },
        { name: 'seed 4, five picks', stdin: ['4', '5'], expectStdout: 'pretzels\npopcorn\nchips\ncookies\ncookies\nEnjoy!', hidden: true, why: 'Print the snack at the position, not the position number. Print Enjoy! once, after the loop.' },
      ],
      rubric: [],
      hints: [
        'Call random.seed(seed) one time, before the loop. The loop runs range(picks) times.',
        'Inside the loop, save the random position in a variable. Both ends of randint are included.',
        'Use that variable as the index: snacks[spot] is the snack to print.',
      ],
      reference: py(
        'import random', SNACKS, 'seed = int(input())', 'picks = int(input())', 'random.seed(seed)', 'for i in range(picks):', '    spot = random.randint(0, 4)', '    print(snacks[spot])', 'print("Enjoy!")',
      ),
      wrong: [
        py(
          'import random', SNACKS, 'seed = int(input())', 'picks = int(input())', 'for i in range(picks):', '    random.seed(seed)', '    spot = random.randint(0, 4)', '    print(snacks[spot])', 'print("Enjoy!")',
        ),
        py(
          'import random', SNACKS, 'seed = int(input())', 'picks = int(input())', 'random.seed(seed)', 'for i in range(picks):', '    spot = random.randint(1, 5)', '    print(snacks[spot])', 'print("Enjoy!")',
        ),
        py(
          'import random', SNACKS, 'seed = int(input())', 'picks = int(input())', 'random.seed(seed)', 'for i in range(picks):', '    spot = random.randrange(0, 4)', '    print(snacks[spot])', 'print("Enjoy!")',
        ),
        py(
          'import random', SNACKS, 'seed = int(input())', 'picks = int(input())', 'random.seed(seed)', 'for i in range(picks):', '    spot = random.randint(0, 4)', '    print(spot)', 'print("Enjoy!")',
        ),
      ],
    },
  ],
};
