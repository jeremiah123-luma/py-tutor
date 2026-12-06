// Extra Try it problems ("Try more?") for the while-loops topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');

export const whileLoopsMore: Record<string, Problem[]> = {
  'wl-wb-do': [
    {
      id: 'wl-wb-do-more-1',
      subskill: 'while-basics',
      prompt: 'Read a whole number of pizza slices with int(input()). While the number is greater than 0, print it, then take 3 slices away. After the loop, print Box empty. For 8 the output is 8, 5, 2, then Box empty, each on its own line.',
      starter: 'slices = int(input())\n',
      tests: [
        { name: 'start at 8', stdin: ['8'], expectStdout: '8\n5\n2\nBox empty', why: 'Print the number first, then take 3 away. If you subtract first, the 8 never prints and a negative number shows up.' },
        { name: 'start at 9', stdin: ['9'], expectStdout: '9\n6\n3\nBox empty', hidden: true, why: 'The loop runs only while the number is greater than 0. When it reaches 0 the loop ends, so 0 is never printed.' },
        { name: 'start at 3', stdin: ['3'], expectStdout: '3\nBox empty', hidden: true, why: 'With 3 the body runs one time. Box empty prints once, after the loop, with no indent.' },
        { name: 'start at 0', stdin: ['0'], expectStdout: 'Box empty', hidden: true, why: 'With 0 the condition is False the very first time, so the body never runs. Only Box empty prints.' },
      ],
      rubric: [],
      hints: ['The condition is slices > 0.', 'Inside the body: print(slices) first, then slices -= 3. Box empty goes after the loop, with no indent.'],
      reference: py('slices = int(input())', 'while slices > 0:', '    print(slices)', '    slices -= 3', 'print("Box empty")'),
      wrong: [
        py('slices = int(input())', 'while slices > 0:', '    slices -= 3', '    print(slices)', 'print("Box empty")'),
        py('slices = int(input())', 'while slices >= 0:', '    print(slices)', '    slices -= 3', 'print("Box empty")'),
        py('slices = int(input())', 'while slices > 0:', '    print(slices)', '    slices -= 3', '    print("Box empty")'),
        py('slices = int(input())', 'if slices > 0:', '    print(slices)', '    slices -= 3', 'print("Box empty")'),
      ],
    },
    {
      id: 'wl-wb-do-more-2',
      subskill: 'while-basics',
      prompt: 'Read a whole number of video views (more than 0) with int(input()). While the number is less than 1000, print it, then double it. After the loop, print Viral. For 150 the output is 150, 300, 600, then Viral, each on its own line.',
      starter: 'views = int(input())\n',
      tests: [
        { name: 'start at 150', stdin: ['150'], expectStdout: '150\n300\n600\nViral', why: 'Print the number first, then double it. If you double first, the 150 never prints and 1200 shows up.' },
        { name: 'start at 250', stdin: ['250'], expectStdout: '250\n500\nViral', hidden: true, why: 'After 500 the number is 1000, and 1000 is not less than 1000, so the loop ends without printing it. Use < 1000, not <= 1000.' },
        { name: 'start at 1000', stdin: ['1000'], expectStdout: 'Viral', hidden: true, why: 'With 1000 the condition is False the very first time, so the body never runs. Only Viral prints.' },
        { name: 'start at 400', stdin: ['400'], expectStdout: '400\n800\nViral', hidden: true, why: 'The loop has to repeat. An if runs the body only one time, so the 800 never prints.' },
      ],
      rubric: [],
      hints: ['The condition is views < 1000.', 'Inside the body: print(views) first, then views *= 2. Viral goes after the loop, with no indent.'],
      reference: py('views = int(input())', 'while views < 1000:', '    print(views)', '    views *= 2', 'print("Viral")'),
      wrong: [
        py('views = int(input())', 'while views < 1000:', '    views *= 2', '    print(views)', 'print("Viral")'),
        py('views = int(input())', 'while views <= 1000:', '    print(views)', '    views *= 2', 'print("Viral")'),
        py('views = int(input())', 'while views < 1000:', '    print(views)', '    views *= 2', '    print("Viral")'),
        py('views = int(input())', 'if views < 1000:', '    print(views)', '    views *= 2', 'print("Viral")'),
      ],
    },
  ],

  'wl-si-do': [
    {
      id: 'wl-si-do-more-1',
      subskill: 'sentinel-input',
      prompt: 'You are packing a bag. Read items with input(), one per line, until the word stop. Print each item as you read it, like "Packed: socks", but never print stop itself. After the loop, print Ready. Only stop in lowercase stops the loop.',
      starter: 'item = input()\n# loop until the item is "stop"\n',
      tests: [
        { name: 'two items', stdin: ['socks', 'hat', 'stop'], expectStdout: 'Packed: socks\nPacked: hat\nReady', why: 'Print the item you already have, then read the next one as the last line of the body. Reading first skips socks and packs stop.' },
        { name: 'stop right away', stdin: ['stop'], expectStdout: 'Ready', hidden: true, why: 'If the first item is stop, the body should never run. Read the first item before the loop so the condition can check it.' },
        { name: 'capital Stop is an item', stdin: ['Stop', 'stop'], expectStdout: 'Packed: Stop\nReady', hidden: true, why: 'Only the exact word stop ends the loop. Compare the item as it was typed, not a lowercase copy of it.' },
        { name: 'lines after stop', stdin: ['map', 'stop', 'keys'], expectStdout: 'Packed: map\nReady', hidden: true, why: 'The loop ends at stop. Anything typed after it is never read, and Ready prints one time.' },
      ],
      rubric: [],
      hints: ['The condition is item != "stop".', 'Inside the body: print "Packed: " and the item first, then item = input() as the last line.'],
      reference: py('item = input()', 'while item != "stop":', '    print(f"Packed: {item}")', '    item = input()', 'print("Ready")'),
      wrong: [
        py('item = ""', 'while item != "stop":', '    item = input()', '    print(f"Packed: {item}")', 'print("Ready")'),
        py('item = input()', 'while item.lower() != "stop":', '    print(f"Packed: {item}")', '    item = input()', 'print("Ready")'),
        py('item = input()', 'while item != "stop":', '    item = input()', '    print(f"Packed: {item}")', 'print("Ready")'),
        py('item = input()', 'if item != "stop":', '    print(f"Packed: {item}")', '    item = input()', 'print("Ready")'),
      ],
    },
    {
      id: 'wl-si-do-more-2',
      subskill: 'sentinel-input',
      prompt: 'A teacher adds 5 bonus points to every test score. Read scores with int(input()), one per line, until -1. Print each score plus 5 as you read it, but never print anything for the -1. After the loop, print Curved. A score of 0 is a real score.',
      starter: 'score = int(input())\n# loop until the score is -1\n',
      tests: [
        { name: 'two scores', stdin: ['70', '88', '-1'], expectStdout: '75\n93\nCurved', why: 'Use the score you already have, then read the next one as the last line of the body. Reading first skips the 70 and prints 4 for the -1.' },
        { name: 'no scores', stdin: ['-1'], expectStdout: 'Curved', hidden: true, why: 'If the first number is -1, the body should never run. Read the first score before the loop so the condition can check it.' },
        { name: 'a zero is a score', stdin: ['0', '95', '-1'], expectStdout: '5\n100\nCurved', hidden: true, why: '0 is a real score, not the stop value. Only -1 ends the loop.' },
        { name: 'lines after -1', stdin: ['60', '-1', '90'], expectStdout: '65\nCurved', hidden: true, why: 'The loop ends at -1. The 90 after it is never read, and Curved prints one time.' },
      ],
      rubric: [],
      hints: ['The condition is score != -1.', 'Inside the body: print(score + 5) first, then score = int(input()) as the last line.'],
      reference: py('score = int(input())', 'while score != -1:', '    print(score + 5)', '    score = int(input())', 'print("Curved")'),
      wrong: [
        py('score = 0', 'while score != -1:', '    score = int(input())', '    print(score + 5)', 'print("Curved")'),
        py('score = int(input())', 'while score > 0:', '    print(score + 5)', '    score = int(input())', 'print("Curved")'),
        py('score = int(input())', 'while score != -1:', '    score = int(input())', '    print(score + 5)', 'print("Curved")'),
        py('score = int(input())', 'if score != -1:', '    print(score + 5)', '    score = int(input())', 'print("Curved")'),
      ],
    },
  ],

  'wl-co-do': [
    {
      id: 'wl-co-do-more-1',
      subskill: 'counting',
      prompt: 'Read the price of each item in a shopping cart with int(input()), one per line, until the user types 0. Then print how many prices came before the 0 and what they add up to, like "Items: 3, total: $42". The 0 is not an item. If the very first number is 0, print "Empty cart" instead.',
      starter: 'count = 0\ntotal = 0\nprice = int(input())\n',
      tests: [
        { name: 'three items', stdin: ['12', '20', '10', '0'], expectStdout: 'Items: 3, total: $42', why: 'Add 1 to the count and the price to the total on every pass. The 0 that stops the loop is not an item, so the count is 3.' },
        { name: 'empty cart', stdin: ['0'], expectStdout: 'Empty cart', hidden: true, why: 'With nothing entered, count is still 0 after the loop. Check count with an if and print Empty cart.' },
        { name: 'one item', stdin: ['7', '0'], expectStdout: 'Items: 1, total: $7', hidden: true, why: 'Set count and total to 0 before the loop and read the first price before the loop too, so one price gives a count of 1.' },
        { name: 'a coupon', stdin: ['30', '-5', '0'], expectStdout: 'Items: 2, total: $25', hidden: true, why: 'Only 0 is the stop value. A negative price like -5 is real data, so it is counted and added.' },
      ],
      rubric: [],
      hints: [
        'Loop while price != 0. What two things change each time, and where does the next input() go?',
        'Inside the loop: count += 1, total += price, then price = int(input()) as the last line.',
        'After the loop, use if count == 0: to print Empty cart. Otherwise use an f-string with {count} and {total}.',
      ],
      reference: py(
        'count = 0', 'total = 0', 'price = int(input())',
        'while price != 0:', '    count += 1', '    total += price', '    price = int(input())',
        'if count == 0:', '    print("Empty cart")', 'else:', '    print(f"Items: {count}, total: ${total}")',
      ),
      wrong: [
        py(
          'count = 0', 'total = 0', 'price = -1',
          'while price != 0:', '    price = int(input())', '    count += 1', '    total += price',
          'if count == 0:', '    print("Empty cart")', 'else:', '    print(f"Items: {count}, total: ${total}")',
        ),
        py(
          'count = 0', 'total = 0', 'price = int(input())',
          'while price != 0:', '    count += 1', '    total += price', '    price = int(input())',
          'print(f"Items: {count}, total: ${total}")',
        ),
        py(
          'count = 0', 'total = 0', 'price = int(input())',
          'while price > 0:', '    count += 1', '    total += price', '    price = int(input())',
          'if count == 0:', '    print("Empty cart")', 'else:', '    print(f"Items: {count}, total: ${total}")',
        ),
        py(
          'count = 0', 'total = 0', 'price = int(input())',
          'while price != 0:', '    count = 0', '    total = 0', '    count += 1', '    total += price', '    price = int(input())',
          'if count == 0:', '    print("Empty cart")', 'else:', '    print(f"Items: {count}, total: ${total}")',
        ),
      ],
    },
    {
      id: 'wl-co-do-more-2',
      subskill: 'counting',
      prompt: 'Read outdoor temperatures as whole numbers with int(input()), one per line, until the user types 999. Then print how many temperatures came before the 999 and their average with two decimal places, like "Readings: 4, average: 61.50". The 999 is not a temperature. If the very first number is 999, print "No readings" instead.',
      starter: 'count = 0\ntotal = 0\ntemp = int(input())\n',
      tests: [
        { name: 'four readings', stdin: ['60', '65', '59', '62', '999'], expectStdout: 'Readings: 4, average: 61.50', why: 'The four readings add up to 246, and 246 / 4 is 61.50. The 999 must not be counted or added.' },
        { name: 'no readings', stdin: ['999'], expectStdout: 'No readings', hidden: true, why: 'With nothing entered, count is 0 and total / count would divide by zero. Check count with an if before you divide.' },
        { name: 'one reading', stdin: ['70', '999'], expectStdout: 'Readings: 1, average: 70.00', hidden: true, why: 'Set count and total to 0 before the loop, not inside it, and show the average with two decimal places.' },
        { name: 'a zero counts', stdin: ['0', '10', '999'], expectStdout: 'Readings: 2, average: 5.00', hidden: true, why: '0 degrees is a real temperature, not the stop value. Only 999 ends the loop.' },
        { name: 'below zero', stdin: ['-4', '4', '999'], expectStdout: 'Readings: 2, average: 0.00', hidden: true, why: 'Only 999 is the stop value. Temperatures below zero are real data.' },
      ],
      rubric: [],
      hints: [
        'Loop while temp != 999. What two things change each time, and where does the next input() go?',
        'Inside the loop: count += 1, total += temp, then temp = int(input()) as the last line.',
        'After the loop, use if count == 0: to print No readings. Otherwise use an f-string with {total / count:.2f}.',
      ],
      reference: py(
        'count = 0', 'total = 0', 'temp = int(input())',
        'while temp != 999:', '    count += 1', '    total += temp', '    temp = int(input())',
        'if count == 0:', '    print("No readings")', 'else:', '    print(f"Readings: {count}, average: {total / count:.2f}")',
      ),
      wrong: [
        py(
          'count = 0', 'total = 0', 'temp = 0',
          'while temp != 999:', '    temp = int(input())', '    count += 1', '    total += temp',
          'if count == 0:', '    print("No readings")', 'else:', '    print(f"Readings: {count}, average: {total / count:.2f}")',
        ),
        py(
          'count = 0', 'total = 0', 'temp = int(input())',
          'while temp != 999:', '    count += 1', '    total += temp', '    temp = int(input())',
          'print(f"Readings: {count}, average: {total / count:.2f}")',
        ),
        py(
          'count = 0', 'total = 0', 'temp = int(input())',
          'while temp > 0:', '    count += 1', '    total += temp', '    temp = int(input())',
          'if count == 0:', '    print("No readings")', 'else:', '    print(f"Readings: {count}, average: {total / count:.2f}")',
        ),
        py(
          'count = 0', 'total = 0', 'temp = int(input())',
          'while temp != 999:', '    count = 0', '    total = 0', '    count += 1', '    total += temp', '    temp = int(input())',
          'if count == 0:', '    print("No readings")', 'else:', '    print(f"Readings: {count}, average: {total / count:.2f}")',
        ),
      ],
    },
  ],

  'wl-wf-do': [
    {
      id: 'wl-wf-do-more-1',
      subskill: 'while-vs-for',
      prompt: 'Read two whole numbers: the price of one fair ticket (more than 0), then the money in your pocket. Part 1 has a known count, so use a for loop with range(): print the cost of 1, 2 and 3 tickets, like "Qty 1: 4". Part 2 has an unknown count, so use a while loop: while you have enough money for one more ticket, take the price off your money and count the ticket, then print "You can buy 5 tickets". If you cannot afford any, that is 0 tickets.',
      starter: 'price = int(input())\nmoney = int(input())\n',
      tests: [
        { name: 'price 4, money 20', stdin: ['4', '20'], expectStdout: 'Qty 1: 4\nQty 2: 8\nQty 3: 12\nYou can buy 5 tickets', why: 'With exactly 4 left you can still buy one more ticket, so the answer is 5. Keep looping while money >= price, not money > price.' },
        { name: 'money 22', stdin: ['4', '22'], expectStdout: 'Qty 1: 4\nQty 2: 8\nQty 3: 12\nYou can buy 5 tickets', hidden: true, why: 'After 5 tickets there is 2 left, and 2 does not pay for a ticket that costs 4. Compare the money to the price, not to 0.' },
        { name: 'not enough for one', stdin: ['5', '3'], expectStdout: 'Qty 1: 5\nQty 2: 10\nQty 3: 15\nYou can buy 0 tickets', hidden: true, why: 'With 3 and a price of 5 the while condition is False the first time, so the count stays 0. Part 1 still prints its three lines.' },
        { name: 'price 3, money 10', stdin: ['3', '10'], expectStdout: 'Qty 1: 3\nQty 2: 6\nQty 3: 9\nYou can buy 3 tickets', hidden: true, why: 'Part 1 prints Qty 1, Qty 2 and Qty 3, so the range has to start at 1 and stop before 4.' },
      ],
      rubric: [],
      hints: [
        'Part 1: for qty in range(1, 4): then print the qty and qty * price.',
        'Part 2: start tickets = 0. While money >= price, take price off money and add 1 to tickets.',
      ],
      reference: py(
        'price = int(input())', 'money = int(input())',
        'for qty in range(1, 4):', '    print(f"Qty {qty}: {qty * price}")',
        'tickets = 0', 'while money >= price:', '    money -= price', '    tickets += 1',
        'print(f"You can buy {tickets} tickets")',
      ),
      wrong: [
        py(
          'price = int(input())', 'money = int(input())',
          'for qty in range(1, 4):', '    print(f"Qty {qty}: {qty * price}")',
          'tickets = 0', 'while money > price:', '    money -= price', '    tickets += 1',
          'print(f"You can buy {tickets} tickets")',
        ),
        py(
          'price = int(input())', 'money = int(input())',
          'for qty in range(1, 4):', '    print(f"Qty {qty}: {qty * price}")',
          'tickets = 0', 'while money > 0:', '    money -= price', '    tickets += 1',
          'print(f"You can buy {tickets} tickets")',
        ),
        py(
          'price = int(input())', 'money = int(input())',
          'for qty in range(3):', '    print(f"Qty {qty}: {qty * price}")',
          'tickets = 0', 'while money >= price:', '    money -= price', '    tickets += 1',
          'print(f"You can buy {tickets} tickets")',
        ),
        py(
          'price = int(input())', 'money = int(input())',
          'for qty in range(1, 3):', '    print(f"Qty {qty}: {qty * price}")',
          'tickets = 0', 'while money >= price:', '    money -= price', '    tickets += 1',
          'print(f"You can buy {tickets} tickets")',
        ),
      ],
    },
    {
      id: 'wl-wf-do-more-2',
      subskill: 'while-vs-for',
      prompt: 'Germs in a dish double every hour. Read two whole numbers: the starting number of germs (more than 0), then a limit. Part 1 has a known count, so use a for loop with range(): double the count 3 times and print it after each hour, like "Hour 1: 10". Part 2 has an unknown count, so use a while loop: starting again from the starting number, double it once per hour until it is at least the limit, then print "Limit reached in 5 hours". If the start is already at least the limit, that takes 0 hours.',
      starter: 'start = int(input())\nlimit = int(input())\n',
      tests: [
        { name: 'start 5, limit 100', stdin: ['5', '100'], expectStdout: 'Hour 1: 10\nHour 2: 20\nHour 3: 40\nLimit reached in 5 hours', why: 'From 5 the count goes 10, 20, 40, 80, 160, so 5 hours. Part 2 starts again from 5, not from the 40 that Part 1 ended on.' },
        { name: 'limit hit exactly', stdin: ['5', '40'], expectStdout: 'Hour 1: 10\nHour 2: 20\nHour 3: 40\nLimit reached in 3 hours', hidden: true, why: '"At least the limit" means a count equal to the limit is enough. Keep looping only while the count is less than the limit.' },
        { name: 'limit 41', stdin: ['5', '41'], expectStdout: 'Hour 1: 10\nHour 2: 20\nHour 3: 40\nLimit reached in 4 hours', hidden: true, why: 'After 3 hours the count is 40, still short of 41, so it takes a 4th hour. Part 1 prints Hour 1 to Hour 3, so its range starts at 1.' },
        { name: 'already there', stdin: ['8', '3'], expectStdout: 'Hour 1: 16\nHour 2: 32\nHour 3: 64\nLimit reached in 0 hours', hidden: true, why: '8 is already at least 3, so the while body never runs and the hours stay 0. Part 1 still prints its three lines.' },
      ],
      rubric: [],
      hints: [
        'Part 1: set count = start. Then for hour in range(1, 4): double count and print the hour and count.',
        'Part 2: set count = start again and hours = 0. While count < limit, double count and add 1 to hours.',
      ],
      reference: py(
        'start = int(input())', 'limit = int(input())',
        'count = start', 'for hour in range(1, 4):', '    count *= 2', '    print(f"Hour {hour}: {count}")',
        'count = start', 'hours = 0', 'while count < limit:', '    count *= 2', '    hours += 1',
        'print(f"Limit reached in {hours} hours")',
      ),
      wrong: [
        py(
          'start = int(input())', 'limit = int(input())',
          'count = start', 'for hour in range(1, 4):', '    count *= 2', '    print(f"Hour {hour}: {count}")',
          'hours = 0', 'while count < limit:', '    count *= 2', '    hours += 1',
          'print(f"Limit reached in {hours} hours")',
        ),
        py(
          'start = int(input())', 'limit = int(input())',
          'count = start', 'for hour in range(1, 4):', '    count *= 2', '    print(f"Hour {hour}: {count}")',
          'count = start', 'hours = 0', 'while count <= limit:', '    count *= 2', '    hours += 1',
          'print(f"Limit reached in {hours} hours")',
        ),
        py(
          'start = int(input())', 'limit = int(input())',
          'count = start', 'for hour in range(3):', '    count *= 2', '    print(f"Hour {hour}: {count}")',
          'count = start', 'hours = 0', 'while count < limit:', '    count *= 2', '    hours += 1',
          'print(f"Limit reached in {hours} hours")',
        ),
        py(
          'start = int(input())', 'limit = int(input())',
          'count = start', 'for hour in range(1, 4):', '    print(f"Hour {hour}: {count}")', '    count *= 2',
          'count = start', 'hours = 0', 'while count < limit:', '    count *= 2', '    hours += 1',
          'print(f"Limit reached in {hours} hours")',
        ),
      ],
    },
  ],

  'wl-nl-do': [
    {
      id: 'wl-nl-do-more-1',
      subskill: 'nested-loops',
      prompt: 'Read two whole numbers: the rows in a theater, then the seats in each row. Print a seating chart with one line per row and one S per seat. Use a nested loop: the outer loop goes through the rows, and the inner loop prints one S at a time with print("S", end=""). End each row with print(). For 2 and 3 the output is SSS, then SSS, on two lines. For 0 rows, print nothing.',
      starter: 'rows = int(input())\nseats = int(input())\n',
      tests: [
        { name: '2 rows of 3', stdin: ['2', '3'], expectStdout: 'SSS\nSSS', why: 'There are 2 lines with 3 seats each. The outer loop counts the rows and the inner loop counts the seats, and print() ends each row.' },
        { name: '3 rows of 1', stdin: ['3', '1'], expectStdout: 'S\nS\nS', hidden: true, why: 'The first number is the rows, so there are 3 lines. If you got one line of SSS, the two loops are swapped or the print() is missing.' },
        { name: '1 row of 4', stdin: ['1', '4'], expectStdout: 'SSSS', hidden: true, why: 'All 4 seats sit on one line. print() goes after the inner loop, not inside it.' },
        { name: 'no rows', stdin: ['0', '5'], expectStdout: '', hidden: true, why: 'With 0 rows the outer loop never runs, so nothing prints at all.' },
      ],
      rubric: [],
      hints: [
        'The outer loop is for row in range(rows):',
        'The inner loop runs seats times: for seat in range(seats): with print("S", end=""). Put print() after the inner loop, still inside the outer one.',
      ],
      reference: py('rows = int(input())', 'seats = int(input())', 'for row in range(rows):', '    for seat in range(seats):', '        print("S", end="")', '    print()'),
      wrong: [
        py('rows = int(input())', 'seats = int(input())', 'for row in range(seats):', '    for seat in range(rows):', '        print("S", end="")', '    print()'),
        py('rows = int(input())', 'seats = int(input())', 'for row in range(rows):', '    for seat in range(seats):', '        print("S", end="")'),
        py('rows = int(input())', 'seats = int(input())', 'for row in range(rows):', '    for seat in range(seats):', '        print("S", end="")', '        print()'),
        py('rows = int(input())', 'seats = int(input())', 'for row in range(rows):', '    for seat in range(row):', '        print("S", end="")', '    print()'),
      ],
    },
    {
      id: 'wl-nl-do-more-2',
      subskill: 'nested-loops',
      prompt: 'Read a whole number n. Print a slide of n rows that gets shorter: the first row has n stars, the next has one fewer, and so on down to one star. Use a nested loop: the outer loop goes through the rows, and the inner loop prints one * at a time with print("*", end=""). End each row with print(). For 3 the output is ***, then **, then *, on three lines. For 0, print nothing.',
      starter: 'n = int(input())\n',
      tests: [
        { name: 'three rows', stdin: ['3'], expectStdout: '***\n**\n*', why: 'The rows have 3, 2 and 1 stars. The inner loop count has to shrink by one on every row.' },
        { name: 'one row', stdin: ['1'], expectStdout: '*', hidden: true, why: 'With 1 there is a single row with one star. If nothing printed, the inner loop ran 0 times on that row.' },
        { name: 'four rows', stdin: ['4'], expectStdout: '****\n***\n**\n*', hidden: true, why: 'The first row is the longest, with 4 stars, and the last row has one. If yours grows instead, the inner count is going the wrong way.' },
        { name: 'zero rows', stdin: ['0'], expectStdout: '', hidden: true, why: 'With 0 the outer loop never runs, so nothing prints at all.' },
      ],
      rubric: [],
      hints: [
        'The outer loop is for row in range(n): so row goes 0, 1, 2 and so on.',
        'Row 0 needs n stars and each row after it one fewer, so the inner loop is for col in range(n - row): with print("*", end=""). Put print() after the inner loop, still inside the outer one.',
      ],
      reference: py('n = int(input())', 'for row in range(n):', '    for col in range(n - row):', '        print("*", end="")', '    print()'),
      wrong: [
        py('n = int(input())', 'for row in range(n):', '    for col in range(row):', '        print("*", end="")', '    print()'),
        py('n = int(input())', 'for row in range(n):', '    for col in range(n):', '        print("*", end="")', '    print()'),
        py('n = int(input())', 'for row in range(n):', '    for col in range(n - row):', '        print("*", end="")'),
        py('n = int(input())', 'for row in range(1, n + 1):', '    for col in range(n - row):', '        print("*", end="")', '    print()'),
      ],
    },
  ],

  'wl-bc-do': [
    {
      id: 'wl-bc-do-more-1',
      subskill: 'break-continue',
      prompt: 'Read game scores with int(input()) until the user types -1. A score of 0 means the player sat out, so skip it with continue and do not count it. If a score bigger than 50 shows up, print Cheater and stop the loop right away with break, without counting it. At the end, print how many scores you kept, like "Scores kept: 2".',
      starter: 'kept = 0\nwhile True:\n    score = int(input())\n    # your code\n',
      tests: [
        { name: 'skip a zero', stdin: ['10', '0', '25', '-1'], expectStdout: 'Scores kept: 2', why: 'The 0 must be skipped with continue before the counting line, so only the 10 and the 25 are counted.' },
        { name: 'cheater stops it', stdin: ['30', '80', '20', '-1'], expectStdout: 'Cheater\nScores kept: 1', why: 'After Cheater the loop must end with break, so the 20 after it is never read or counted.' },
        { name: 'just -1', stdin: ['-1'], expectStdout: 'Scores kept: 0', hidden: true, why: 'Check for -1 first and break. The -1 is the stop value, so it is not counted.' },
        { name: '50 is allowed', stdin: ['50', '-1'], expectStdout: 'Scores kept: 1', hidden: true, why: '50 is not bigger than 50. Use > 50, not >= 50.' },
        { name: 'cheater first', stdin: ['90', '-1'], expectStdout: 'Cheater\nScores kept: 0', hidden: true, why: 'The score over 50 must not be counted. Check for it before the line that adds 1.' },
      ],
      rubric: [],
      hints: [
        'Check for -1 first and break. Then check for 0 and continue.',
        'For score > 50: print("Cheater"), then break. Anything that makes it past all three checks gets counted with kept += 1.',
      ],
      reference: py(
        'kept = 0', 'while True:', '    score = int(input())',
        '    if score == -1:', '        break',
        '    if score == 0:', '        continue',
        '    if score > 50:', '        print("Cheater")', '        break',
        '    kept += 1',
        'print(f"Scores kept: {kept}")',
      ),
      wrong: [
        py(
          'kept = 0', 'while True:', '    score = int(input())',
          '    if score == -1:', '        break',
          '    if score == 0:', '        continue',
          '    if score > 50:', '        print("Cheater")', '        continue',
          '    kept += 1',
          'print(f"Scores kept: {kept}")',
        ),
        py(
          'kept = 0', 'while True:', '    score = int(input())',
          '    if score == -1:', '        break',
          '    if score > 50:', '        print("Cheater")', '        break',
          '    kept += 1',
          'print(f"Scores kept: {kept}")',
        ),
        py(
          'kept = 0', 'while True:', '    score = int(input())',
          '    if score == -1:', '        break',
          '    if score == 0:', '        continue',
          '    kept += 1',
          '    if score > 50:', '        print("Cheater")', '        break',
          'print(f"Scores kept: {kept}")',
        ),
        py(
          'kept = 0', 'while True:', '    score = int(input())',
          '    if score == -1:', '        break',
          '    if score == 0:', '        continue',
          '    if score >= 50:', '        print("Cheater")', '        break',
          '    kept += 1',
          'print(f"Scores kept: {kept}")',
        ),
      ],
    },
    {
      id: 'wl-bc-do-more-2',
      subskill: 'break-continue',
      prompt: 'Read one line of text with input(). Go through it one character at a time with a for loop and count the characters in its first sentence. Skip every space with continue, so spaces are not counted. When you reach a period, stop the loop right away with break, without counting it. At the end, print the count, like "Characters: 7". If the text has no period, the loop just runs to the end.',
      starter: 'text = input()\ncount = 0\nfor ch in text:\n    # your code\n',
      tests: [
        { name: 'two sentences', stdin: ['hi there. bye'], expectStdout: 'Characters: 7', why: 'hi there has 7 characters that are not spaces. The break at the period means bye is never counted.' },
        { name: 'spaces skipped', stdin: ['a b c.'], expectStdout: 'Characters: 3', why: 'Only a, b and c are counted. The spaces are skipped with continue and the period ends the loop.' },
        { name: 'period first', stdin: ['.start'], expectStdout: 'Characters: 0', hidden: true, why: 'The period is the first character, so the loop ends before anything is counted. Check for the period before the counting line.' },
        { name: 'no period', stdin: ['wait for me'], expectStdout: 'Characters: 9', hidden: true, why: 'With no period the break never happens. A space must only skip one character with continue, not end the loop.' },
      ],
      rubric: [],
      hints: [
        'Inside the loop, check for the period first: if ch == ".": then break.',
        'Then check for a space: if ch == " ": then continue. Anything that makes it past both checks gets counted with count += 1.',
      ],
      reference: py(
        'text = input()', 'count = 0', 'for ch in text:',
        '    if ch == ".":', '        break',
        '    if ch == " ":', '        continue',
        '    count += 1',
        'print(f"Characters: {count}")',
      ),
      wrong: [
        py(
          'text = input()', 'count = 0', 'for ch in text:',
          '    if ch == ".":', '        continue',
          '    if ch == " ":', '        continue',
          '    count += 1',
          'print(f"Characters: {count}")',
        ),
        py(
          'text = input()', 'count = 0', 'for ch in text:',
          '    if ch == ".":', '        break',
          '    count += 1',
          'print(f"Characters: {count}")',
        ),
        py(
          'text = input()', 'count = 0', 'for ch in text:',
          '    if ch == ".":', '        continue',
          '    if ch == " ":', '        break',
          '    count += 1',
          'print(f"Characters: {count}")',
        ),
        py(
          'text = input()', 'count = 0', 'for ch in text:',
          '    count += 1',
          '    if ch == ".":', '        break',
          '    if ch == " ":', '        continue',
          'print(f"Characters: {count}")',
        ),
      ],
    },
  ],

  'wl-lt-do': [
    {
      id: 'wl-lt-do-more-1',
      subskill: 'loop-traps',
      prompt: 'A rumor spreads through a school. Write a function days(crowd). Start with before = 1 and now = 1. Each day, update both at the same time: before becomes the old now, and now becomes the old before plus the old now. Keep going while now is less than crowd, and count the days. Return the count, do not print it. days(10) returns 5, because now goes 1, 2, 3, 5, 8, 13. Only write the function: the tests call it.',
      starter: 'def days(crowd):\n    before, now = 1, 1\n    count = 0\n',
      tests: [
        { name: 'days(10)', check: 'print(days(10))', expectStdout: '5', why: 'now goes 1, 2, 3, 5, 8, 13, so 5 days. Update both on one line, before, now = now, before + now, and return the count after the loop.' },
        { name: 'days(100)', check: 'print(days(100))', expectStdout: '10', hidden: true, why: 'Splitting the update over two lines changes the sum: now has to use the OLD before. Use before, now = now, before + now.' },
        { name: 'already there', check: 'print(days(1))', expectStdout: '0', hidden: true, why: 'now starts at 1, and 1 is not less than 1, so the loop never runs. Use < crowd, not <= crowd.' },
        { name: 'one day', check: 'print(days(2))', expectStdout: '1', hidden: true, why: 'After one day now is 2, which is not less than 2, so the loop stops with a count of 1. The count starts at 0.' },
      ],
      rubric: [],
      hints: [
        'The loop is while now < crowd:. Inside, update both names on one line, then add 1 to count.',
        'before, now = now, before + now works out the right side first, from the old values.',
        'return count goes after the loop, lined up with the while. Inside the loop it would return on the first pass.',
      ],
      reference: py('def days(crowd):', '    before, now = 1, 1', '    count = 0', '    while now < crowd:', '        before, now = now, before + now', '        count += 1', '    return count'),
      wrong: [
        py('def days(crowd):', '    before, now = 1, 1', '    count = 0', '    while now < crowd:', '        before, now = now, before + now', '        count += 1', '        return count', '    return count'),
        py('def days(crowd):', '    before, now = 1, 1', '    count = 0', '    while now < crowd:', '        before = now', '        now = before + now', '        count += 1', '    return count'),
        py('def days(crowd):', '    before, now = 1, 1', '    count = 0', '    while now <= crowd:', '        before, now = now, before + now', '        count += 1', '    return count'),
        py('def days(crowd):', '    before, now = 1, 1', '    count = 0', '    while now < crowd:', '        before, now = now, before + now', '        count += 1', '    print(count)'),
        py('def days(crowd):', '    before, now = 1, 1', '    count = 1', '    while now < crowd:', '        before, now = now, before + now', '        count += 1', '    return count'),
      ],
    },
    {
      id: 'wl-lt-do-more-2',
      subskill: 'loop-traps',
      prompt: 'A vine grows week by week. Write a function grow(goal). Start with last = 1 and height = 3. Each week, update both at the same time: last becomes the old height, and height becomes the old last plus the old height. Keep going while height is less than goal. Return the height the vine ends on, do not print it. grow(10) returns 11, because height goes 3, 4, 7, 11. Only write the function: the tests call it.',
      starter: 'def grow(goal):\n    last, height = 1, 3\n',
      tests: [
        { name: 'grow(10)', check: 'print(grow(10))', expectStdout: '11', why: 'height goes 3, 4, 7, 11, and 11 is the first one that is not less than 10. Update both on one line and return height after the loop.' },
        { name: 'grow(100)', check: 'print(grow(100))', expectStdout: '123', hidden: true, why: 'Splitting the update over two lines changes the sum: height has to use the OLD last. Use last, height = height, last + height.' },
        { name: 'already there', check: 'print(grow(3))', expectStdout: '3', hidden: true, why: 'height starts at 3, and 3 is not less than 3, so the loop never runs and the answer is 3.' },
        { name: 'goal hit exactly', check: 'print(grow(7))', expectStdout: '7', hidden: true, why: 'height goes 3, 4, 7, and 7 is not less than 7, so the loop stops there. Use < goal, not <= goal.' },
      ],
      rubric: [],
      hints: [
        'The loop is while height < goal:. Inside, update both names on one line.',
        'last, height = height, last + height works out the right side first, from the old values.',
        'return height goes after the loop, lined up with the while. Inside the loop it would return on the first pass.',
      ],
      reference: py('def grow(goal):', '    last, height = 1, 3', '    while height < goal:', '        last, height = height, last + height', '    return height'),
      wrong: [
        py('def grow(goal):', '    last, height = 1, 3', '    while height < goal:', '        last, height = height, last + height', '        return height', '    return height'),
        py('def grow(goal):', '    last, height = 1, 3', '    while height < goal:', '        last = height', '        height = last + height', '    return height'),
        py('def grow(goal):', '    last, height = 1, 3', '    while height <= goal:', '        last, height = height, last + height', '    return height'),
        py('def grow(goal):', '    last, height = 1, 3', '    while height < goal:', '        last, height = height, last + height', '    print(height)'),
        py('def grow(goal):', '    last, height = 1, 3', '    while height < goal:', '        last, height = height, last + height', '    return last'),
      ],
    },
  ],
};
