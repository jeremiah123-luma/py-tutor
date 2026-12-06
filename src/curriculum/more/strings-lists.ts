// Extra Try it problems ("Try more?") for the strings-lists topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');

const BIDS = 'bids = [int(input()), int(input()), int(input()), int(input())]\nbidder = int(input())\nraised = int(input())\n';
const TOPPINGS = 'toppings = [input(), input(), input()]\nnew_topping = input()\n';
const JOBS = 'jobs = ["essay", "poster", "ticket"]\nnew_job = input()\ncancelled = input()\n';
const ROLLS =
  'rolls = []\nrolls.append(int(input()))\nrolls.append(int(input()))\nrolls.append(int(input()))\nrolls.append(int(input()))\nrolls.append(int(input()))\n';
const HEIGHT = 'feet = int(input())\ninches = int(input())\n';
const SCORES = 'first = int(input())\nsecond = int(input())\nthird = int(input())\n';
const STAFF = 'staff = ["lee@shop.com", "kim@shop.com", "raj@shop.com"]\nemail = input()\n';
const COMMON = 'common = ["password", "123456", "qwerty"]\npw = input()\n';

export const stringsListsMore: Record<string, Problem[]> = {
  // ---------- string-basics ----------
  'sl-sb-do': [
    {
      id: 'sl-sb-do-more-1',
      subskill: 'string-basics',
      prompt:
        'Read a team name with input(). Print a short tag made of the name’s last letter, then its first letter, then how many letters it has, with nothing in between. For tigers, print st6.',
      starter: 'team = input()\n',
      tests: [
        {
          name: 'tigers',
          stdin: ['tigers'],
          expectStdout: 'st6',
          why: 'The order is last letter, first letter, then the length, glued with + so there are no spaces. The length is a number, so it needs str() before + can join it.',
        },
        {
          name: 'Mets',
          stdin: ['Mets'],
          expectStdout: 'sM4',
          hidden: true,
          why: 'Mets has 4 letters, so the last index is 3, not 4. Index -1 always gives the last letter.',
        },
        {
          name: 'one letter',
          stdin: ['x'],
          expectStdout: 'xx1',
          hidden: true,
          why: 'A one-letter name is its own first and last letter. Use index -1 for the last and 0 for the first. team[1] goes past the end.',
        },
      ],
      rubric: [],
      hints: [
        'Which index always gives the last letter, however long the name is? The first letter is at index 0.',
        'len(team) is a number, and + can’t join a string and a number. Turn it into a string with str(len(team)) first.',
      ],
      reference: py('team = input()', 'print(team[-1] + team[0] + str(len(team)))'),
      wrong: [
        py('team = input()', 'print(team[len(team)] + team[0] + str(len(team)))'),
        py('team = input()', 'print(team[-1], team[0], len(team))'),
        py('team = input()', 'print(team[-1] + team[0] + len(team))'),
        py('team = input()', 'print(team[0] + team[-1] + str(len(team)))'),
      ],
    },
    {
      id: 'sl-sb-do-more-2',
      subskill: 'string-basics',
      prompt:
        'Read a sign title with input(). Print the title, then on the next line print a row of = signs that is exactly as long as the title. For Menu, print Menu and then ==== under it.',
      starter: 'title = input()\n',
      tests: [
        {
          name: 'Menu',
          stdin: ['Menu'],
          expectStdout: 'Menu\n====',
          why: 'Two lines: the title, then "=" repeated len(title) times. Menu has 4 characters, so the row is 4 signs long.',
        },
        {
          name: 'title with a space',
          stdin: ['Lunch specials'],
          expectStdout: 'Lunch specials\n==============',
          hidden: true,
          why: 'The row has to match this title, not a fixed number. Lunch specials has 14 characters (the space counts), so use len(title).',
        },
        {
          name: 'one letter',
          stdin: ['A'],
          expectStdout: 'A\n=',
          hidden: true,
          why: 'A one-letter title gets a row of exactly 1 sign. Repeat "=" len(title) times, not one more or one fewer.',
        },
      ],
      rubric: [],
      hints: [
        'How many = signs do you need? The same number as the characters in the title. Which function counts them?',
        'A star repeats a string: "=" * 5 is five signs. Put len(title) where the 5 is, and print it on its own line.',
      ],
      reference: py('title = input()', 'print(title)', 'print("=" * len(title))'),
      wrong: [
        py('title = input()', 'print(title)', 'print("=" * 4)'),
        py('title = input()', 'print(title)', 'print("=" * (len(title) - 1))'),
        py('title = input()', 'print(title + "=" * len(title))'),
        py('title = input()', 'print(title)', 'print("=" + len(title))'),
      ],
    },
  ],

  // ---------- slicing ----------
  'sl-sl-do': [
    {
      id: 'sl-sl-do-more-1',
      subskill: 'slicing',
      prompt:
        'Read a parcel code written as two letters, a four-digit year and a four-digit number, like NJ-2026-0457. Print the number, the letters, then the year with slashes, like 0457/NJ/2026.',
      starter: 'code = input()\n',
      tests: [
        {
          name: 'NJ-2026-0457',
          stdin: ['NJ-2026-0457'],
          expectStdout: '0457/NJ/2026',
          why: 'The letters are indexes 0 and 1, the year is 3 to 6, and the number starts at 8. The end of a slice is not included, so the letters are code[0:2] and the year is code[3:7].',
        },
        {
          name: 'NY-1999-0012',
          stdin: ['NY-1999-0012'],
          expectStdout: '0012/NY/1999',
          hidden: true,
          why: 'The number keeps its zeros because it is a slice of the text: 0012. Glue the three pieces with + and "/" so there are no spaces.',
        },
        {
          name: 'CA-2030-9981',
          stdin: ['CA-2030-9981'],
          expectStdout: '9981/CA/2030',
          hidden: true,
          why: 'The order is number, letters, year. The number comes first even though it is last in what was typed.',
        },
      ],
      rubric: [],
      hints: [
        'Write the indexes under NJ-2026-0457: the letters are 0 to 1, a dash is 2, the year is 3 to 6, a dash is 7, the number is 8 to 11.',
        'The end of a slice is not included, so the letters are code[0:2], not code[0:1]. Then glue number + "/" + letters + "/" + year.',
      ],
      reference: py('code = input()', 'print(code[8:] + "/" + code[0:2] + "/" + code[3:7])'),
      wrong: [
        py('code = input()', 'print(code[8:] + "/" + code[0:1] + "/" + code[3:6])'),
        py('code = input()', 'print(code[0:2] + "/" + code[3:7] + "/" + code[8:])'),
        py('code = input()', 'print(code[7:] + "/" + code[0:2] + "/" + code[3:7])'),
        py('code = input()', 'print(code[8:], "/", code[0:2], "/", code[3:7])'),
      ],
    },
    {
      id: 'sl-sl-do-more-2',
      subskill: 'slicing',
      prompt:
        'Read a membership number. It has 8 digits or more. Print its first four digits, three dots, then its last four digits, like 1234...9876 for 1234567812349876.',
      starter: 'number = input()\n',
      tests: [
        {
          name: '16 digits',
          stdin: ['1234567812349876'],
          expectStdout: '1234...9876',
          why: 'The first four are number[:4] and the last four are number[-4:]. Glue them with "..." in the middle using +, so there are no spaces.',
        },
        {
          name: '8 digits',
          stdin: ['12345678'],
          expectStdout: '1234...5678',
          why: 'This number has only 8 digits, so the last four can’t be found by counting from the front. A slice that starts at -4 gives the last four for any length.',
        },
        {
          name: '11 digits',
          stdin: ['40005556789'],
          expectStdout: '4000...6789',
          hidden: true,
          why: 'The last four of this 11-digit number are 6789. Start the slice at -4 and leave the end empty so it runs to the end.',
        },
      ],
      rubric: [],
      hints: [
        'Leave a number out of a slice and it runs all the way to that side. Which slice gives the first four characters?',
        'A minus sign counts from the end. number[-4:] starts four from the end and runs to the end. Glue the pieces with + and "...".',
      ],
      reference: py('number = input()', 'print(number[:4] + "..." + number[-4:])'),
      wrong: [
        py('number = input()', 'print(number[:4] + "..." + number[12:])'),
        py('number = input()', 'print(number[:4] + "..." + number[-4])'),
        py('number = input()', 'print(number[:3] + "..." + number[-3:])'),
        py('number = input()', 'print(number[:4], "...", number[-4:])'),
      ],
    },
  ],

  // ---------- formatting ----------
  'sl-fm-do': [
    {
      id: 'sl-fm-do-more-1',
      subskill: 'formatting',
      prompt:
        'Read a gym member’s name, then the monthly fee (a decimal number), then a number of months (a whole number), one per line. Print two lines, like this for Ana, 29.99 and 12:\nAna pays $29.99 a month\n12 months: $359.88\nShow both money amounts with exactly two decimals and a comma for thousands, like $1,255.00.',
      starter: 'name = input()\n# read the monthly fee and the number of months\n',
      tests: [
        {
          name: 'Ana',
          stdin: ['Ana', '29.99', '12'],
          expectStdout: 'Ana pays $29.99 a month\n12 months: $359.88',
          why: 'Turn the fee into a number with float() and the months with int(), then multiply them inside the braces for the second line.',
        },
        {
          name: 'fee that needs rounding',
          stdin: ['Ben', '9.999', '2'],
          expectStdout: 'Ben pays $10.00 a month\n2 months: $20.00',
          hidden: true,
          why: 'Both money amounts need .2f, or 9.999 times 2 prints as 19.998. The format rounds it to 20.00, and the fee to 10.00.',
        },
        {
          name: 'thousands',
          stdin: ['Cy', '125.5', '10'],
          expectStdout: 'Cy pays $125.50 a month\n10 months: $1,255.00',
          hidden: true,
          why: 'Amounts of 1,000 or more need the comma: use :,.2f, not just :.2f. The fee 125.5 also needs two decimals: 125.50.',
        },
      ],
      rubric: [],
      hints: [
        'input() always gives a string. Use float() for the fee and int() for the months.',
        'Put the math inside the braces: {fee * months:,.2f}. The colon and ,.2f go after the expression, inside the same braces.',
      ],
      reference: py(
        'name = input()',
        'fee = float(input())',
        'months = int(input())',
        'print(f"{name} pays ${fee:,.2f} a month")',
        'print(f"{months} months: ${fee * months:,.2f}")',
      ),
      wrong: [
        py('name = input()', 'fee = float(input())', 'months = int(input())', 'print(f"{name} pays ${fee:,.2f} a month")', 'print(f"{months} months: ${fee * months}")'),
        py('name = input()', 'fee = float(input())', 'months = int(input())', 'print(f"{name} pays ${fee:.2f} a month")', 'print(f"{months} months: ${fee * months:.2f}")'),
        py('name = input()', 'fee = input()', 'months = int(input())', 'print(f"{name} pays ${fee:,.2f} a month")', 'print(f"{months} months: ${fee * months:,.2f}")'),
        py('name = input()', 'fee = float(input())', 'months = int(input())', 'print(f"{name} pays ${fee} a month")', 'print(f"{months} months: ${fee * months:,.2f}")'),
      ],
    },
    {
      id: 'sl-fm-do-more-2',
      subskill: 'formatting',
      prompt:
        'Read a runner’s name, then a bib number (a whole number), then a step count (a whole number), one per line. Print two lines, like this for Sam, 7 and 12500:\nBib #007: Sam\nSteps: 12,500\nShow the bib number with three digits, with zeros in front if it is short. Show the steps with a comma for thousands.',
      starter: 'name = input()\n# read the bib number and the step count\n',
      tests: [
        {
          name: 'Sam',
          stdin: ['Sam', '7', '12500'],
          expectStdout: 'Bib #007: Sam\nSteps: 12,500',
          why: 'The bib needs :03d so 7 prints as 007, and the steps need :,d so 12500 prints as 12,500. Both must be read with int() first.',
        },
        {
          name: 'two-digit bib, under a thousand steps',
          stdin: ['Lee', '42', '950'],
          expectStdout: 'Bib #042: Lee\nSteps: 950',
          why: 'A two-digit bib gets one zero in front: 042. The 0 in :03d fills with zeros. Without it, :3d fills with a space.',
        },
        {
          name: 'a million steps',
          stdin: ['Kim', '123', '1000000'],
          expectStdout: 'Bib #123: Kim\nSteps: 1,000,000',
          hidden: true,
          why: 'A bib that already has three digits prints as it is, 123. The step count 1000000 needs :,d to show as 1,000,000.',
        },
      ],
      rubric: [],
      hints: [
        'input() always gives a string, and the number formats only work on numbers. Use int() for the bib and the steps.',
        'The format goes after a colon inside the braces. One format pads with zeros to a width, and one adds commas.',
        '{bib:03d} means at least 3 digits, filled with zeros. {steps:,d} adds the commas.',
      ],
      reference: py(
        'name = input()',
        'bib = int(input())',
        'steps = int(input())',
        'print(f"Bib #{bib:03d}: {name}")',
        'print(f"Steps: {steps:,d}")',
      ),
      wrong: [
        py('name = input()', 'bib = int(input())', 'steps = int(input())', 'print(f"Bib #{bib}: {name}")', 'print(f"Steps: {steps:,d}")'),
        py('name = input()', 'bib = int(input())', 'steps = int(input())', 'print(f"Bib #{bib:03d}: {name}")', 'print(f"Steps: {steps}")'),
        py('name = input()', 'bib = int(input())', 'steps = int(input())', 'print(f"Bib #{bib:3d}: {name}")', 'print(f"Steps: {steps:,d}")'),
        py('name = input()', 'bib = input()', 'steps = input()', 'print(f"Bib #{bib:03d}: {name}")', 'print(f"Steps: {steps:,d}")'),
      ],
    },
  ],

  // ---------- list-basics ----------
  'sl-lb-do': [
    {
      id: 'sl-lb-do-more-1',
      subskill: 'list-basics',
      prompt:
        'The starter reads four bids at a yard sale into bids, then a bidder number from 1 to 4, then that bidder’s raised bid. Bidder 1 made the first bid. Replace that bidder’s old bid with the raised one and print bids. Then print the highest bid, like Highest: 40.',
      starter: BIDS,
      tests: [
        {
          name: 'bidder 3 raises',
          stdin: ['20', '35', '10', '30', '3', '40'],
          expectStdout: '[20, 35, 40, 30]\nHighest: 40',
          why: 'Bidder numbers start at 1 but indexes start at 0, so bidder 3 is index 2. Use bids[bidder - 1].',
        },
        {
          name: 'bidder 4 raises',
          stdin: ['20', '35', '10', '30', '4', '32'],
          expectStdout: '[20, 35, 10, 32]\nHighest: 35',
          hidden: true,
          why: 'Bidder 4 is the last element, index 3. bids[4] is past the end of a list of four. The highest bid is still 35 here, so it has to come from the whole list.',
        },
        {
          name: 'the top bidder lowers the bid',
          stdin: ['20', '35', '10', '30', '2', '15'],
          expectStdout: '[20, 15, 10, 30]\nHighest: 30',
          hidden: true,
          why: 'Find the highest after you replace the bid. The old top bid, 35, is gone, so the highest is now 30.',
        },
      ],
      rubric: [],
      hints: [
        'Bidder numbers start at 1 and indexes start at 0. Which index matches the bidder?',
        'Assign to that spot: bids[bidder - 1] = raised. Do it before you look for the highest.',
        'max(bids) finds the biggest element. Print it after the word Highest and a colon.',
      ],
      reference: py(BIDS + 'bids[bidder - 1] = raised', 'print(bids)', 'print(f"Highest: {max(bids)}")'),
      wrong: [
        py(BIDS + 'bids[bidder] = raised', 'print(bids)', 'print(f"Highest: {max(bids)}")'),
        py(BIDS + 'highest = max(bids)', 'bids[bidder - 1] = raised', 'print(bids)', 'print(f"Highest: {highest}")'),
        py(BIDS + 'bids = bids + [raised]', 'print(bids)', 'print(f"Highest: {max(bids)}")'),
        py(BIDS + 'bids[bidder - 1] = raised', 'print(bids)', 'print(f"Highest: {raised}")'),
      ],
    },
    {
      id: 'sl-lb-do-more-2',
      subskill: 'list-basics',
      prompt:
        'The starter reads three pizza toppings into toppings, then a new topping. Put the new topping in the last spot, replacing the one that was there, and print toppings. Then add the topping you replaced to the front with +, and print toppings again.',
      starter: TOPPINGS,
      tests: [
        {
          name: 'corn replaces olives',
          stdin: ['cheese', 'ham', 'olives', 'corn'],
          expectStdout: "['cheese', 'ham', 'corn']\n['olives', 'cheese', 'ham', 'corn']",
          why: 'Save the old last topping in a variable before you replace it. Then the new list is [old topping] + toppings, so the old one lands at the front.',
        },
        {
          name: 'basil replaces onion',
          stdin: ['pepper', 'onion', 'onion', 'basil'],
          expectStdout: "['pepper', 'onion', 'basil']\n['onion', 'pepper', 'onion', 'basil']",
          hidden: true,
          why: 'Only the last spot changes, index -1. The onion at index 1 stays where it is, and the replaced onion goes to the front.',
        },
        {
          name: 'tuna replaces egg',
          stdin: ['bacon', 'mushroom', 'egg', 'tuna'],
          expectStdout: "['bacon', 'mushroom', 'tuna']\n['egg', 'bacon', 'mushroom', 'tuna']",
          hidden: true,
          why: 'The replaced topping goes at the front, not the end. With +, the order of the two sides is the order in the new list.',
        },
      ],
      rubric: [],
      hints: [
        'The last spot is index -1. What is in it right now? You will need that topping later.',
        'Save the old topping first: old_topping = toppings[-1]. Then replace it and print.',
        '+ needs a list on both sides, so put old_topping inside square brackets. The side you write first comes first in the new list.',
      ],
      reference: py(
        TOPPINGS + 'old_topping = toppings[-1]',
        'toppings[-1] = new_topping',
        'print(toppings)',
        'toppings = [old_topping] + toppings',
        'print(toppings)',
      ),
      wrong: [
        py(TOPPINGS + 'old_topping = toppings[-1]', 'toppings[-1] = new_topping', 'print(toppings)', 'toppings = toppings + [old_topping]', 'print(toppings)'),
        py(TOPPINGS + 'toppings[-1] = new_topping', 'old_topping = toppings[-1]', 'print(toppings)', 'toppings = [old_topping] + toppings', 'print(toppings)'),
        py(TOPPINGS + 'old_topping = toppings[-1]', 'toppings[-1] = new_topping', 'print(toppings)', 'toppings = old_topping + toppings', 'print(toppings)'),
        py(TOPPINGS + 'old_topping = toppings[3]', 'toppings[3] = new_topping', 'print(toppings)', 'toppings = [old_topping] + toppings', 'print(toppings)'),
      ],
    },
  ],

  // ---------- list-methods ----------
  'sl-lm-do': [
    {
      id: 'sl-lm-do-more-1',
      subskill: 'list-methods',
      prompt:
        'A printer has three jobs waiting in jobs. The starter reads a new job and a cancelled job. Add the new job to the end with append(), then take the cancelled job out with remove(). Then take the first job off with pop(0) and print two lines, like this for menu and poster:\nPrinting: essay\nWaiting: [\'ticket\', \'menu\']',
      starter: JOBS,
      tests: [
        {
          name: 'add menu, cancel poster',
          stdin: ['menu', 'poster'],
          expectStdout: "Printing: essay\nWaiting: ['ticket', 'menu']",
          why: 'The new job goes at the end with append(), and pop(0) takes the job at the front. pop() with nothing in the brackets takes the last one instead.',
        },
        {
          name: 'the first job is cancelled',
          stdin: ['flyer', 'essay'],
          expectStdout: "Printing: poster\nWaiting: ['ticket', 'flyer']",
          hidden: true,
          why: 'Remove the cancelled job before you pop. With essay gone, the job at the front is poster.',
        },
        {
          name: 'the new job is cancelled',
          stdin: ['map', 'map'],
          expectStdout: "Printing: essay\nWaiting: ['poster', 'ticket']",
          hidden: true,
          why: 'Append first, then remove. If you remove first, map is not in the list yet and remove() crashes with a ValueError.',
        },
      ],
      rubric: [],
      hints: [
        'Do the three steps in the order the problem gives them: add, take out, then take the first.',
        'Call the methods on their own lines. Don’t write jobs = jobs.append(new_job), because append gives back None.',
        'pop(0) hands back the job it took off. Save it in a variable, then print it and the list with f-strings.',
      ],
      reference: py(
        JOBS + 'jobs.append(new_job)',
        'jobs.remove(cancelled)',
        'first = jobs.pop(0)',
        'print(f"Printing: {first}")',
        'print(f"Waiting: {jobs}")',
      ),
      wrong: [
        py(JOBS + 'jobs.append(new_job)', 'jobs.remove(cancelled)', 'first = jobs.pop()', 'print(f"Printing: {first}")', 'print(f"Waiting: {jobs}")'),
        py(JOBS + 'jobs.remove(cancelled)', 'jobs.append(new_job)', 'first = jobs.pop(0)', 'print(f"Printing: {first}")', 'print(f"Waiting: {jobs}")'),
        py(JOBS + 'jobs.insert(0, new_job)', 'jobs.remove(cancelled)', 'first = jobs.pop(0)', 'print(f"Printing: {first}")', 'print(f"Waiting: {jobs}")'),
        py(JOBS + 'jobs = jobs.append(new_job)', 'jobs.remove(cancelled)', 'first = jobs.pop(0)', 'print(f"Printing: {first}")', 'print(f"Waiting: {jobs}")'),
      ],
    },
    {
      id: 'sl-lm-do-more-2',
      subskill: 'list-methods',
      prompt:
        'The starter reads five dice rolls into rolls. Put them in order from biggest to smallest: sort the list, then flip it with reverse(). Then print two lines, the list and how many sixes it has, like this for 3, 6, 1, 6, 4:\nRolls: [6, 6, 4, 3, 1]\nSixes: 2',
      starter: ROLLS,
      tests: [
        {
          name: '3 6 1 6 4',
          stdin: ['3', '6', '1', '6', '4'],
          expectStdout: 'Rolls: [6, 6, 4, 3, 1]\nSixes: 2',
          why: 'Sort first, then reverse. reverse() alone only flips the order the rolls came in. Count the number 6, not the string "6".',
        },
        {
          name: 'smallest first',
          stdin: ['1', '2', '3', '4', '5'],
          expectStdout: 'Rolls: [5, 4, 3, 2, 1]\nSixes: 0',
          hidden: true,
          why: 'sort() puts the smallest first, so the list still needs reverse() after it. There is no 6 here, so the count is 0.',
        },
        {
          name: 'biggest first already',
          stdin: ['6', '5', '4', '3', '2'],
          expectStdout: 'Rolls: [6, 5, 4, 3, 2]\nSixes: 1',
          hidden: true,
          why: 'These rolls came in biggest first. Reversing without sorting turns them around the wrong way, so sort before you reverse.',
        },
      ],
      rubric: [],
      hints: [
        'Call rolls.sort() on its own line. Don’t write rolls = rolls.sort(), because sort gives back None.',
        'After sorting, the smallest roll is first. Which method flips a list end to end?',
        'rolls.count(6) tells you how many elements equal 6. Print it and the list with f-strings.',
      ],
      reference: py(
        ROLLS + 'rolls.sort()',
        'rolls.reverse()',
        'print(f"Rolls: {rolls}")',
        'print(f"Sixes: {rolls.count(6)}")',
      ),
      wrong: [
        py(ROLLS + 'rolls.reverse()', 'print(f"Rolls: {rolls}")', 'print(f"Sixes: {rolls.count(6)}")'),
        py(ROLLS + 'rolls.sort()', 'print(f"Rolls: {rolls}")', 'print(f"Sixes: {rolls.count(6)}")'),
        py(ROLLS + 'rolls.sort()', 'rolls.reverse()', 'print(f"Rolls: {rolls}")', 'print(f"Sixes: {rolls.count("6")}")'),
        py(ROLLS + 'rolls = rolls.sort()', 'rolls.reverse()', 'print(f"Rolls: {rolls}")', 'print(f"Sixes: {rolls.count(6)}")'),
      ],
    },
  ],

  // ---------- tuples ----------
  'sl-tu-do': [
    {
      id: 'sl-tu-do-more-1',
      subskill: 'tuples',
      prompt:
        'The starter reads a child’s height as feet and inches. Store them in a tuple called height, feet first. Print height. Then print the height in inches, height[0] times 12 plus height[1], like Inches: 43. Last, make a new tuple called grown with one more inch, (height[0], height[1] + 1), and print it, like Grown: (3, 8). For 3 and 7 the output is:\n(3, 7)\nInches: 43\nGrown: (3, 8)',
      starter: HEIGHT,
      tests: [
        {
          name: '3 feet 7',
          stdin: ['3', '7'],
          expectStdout: '(3, 7)\nInches: 43\nGrown: (3, 8)',
          why: 'A foot is 12 inches, so 3 feet 7 is 3 times 12 plus 7, which is 43. Only the inches go up by 1 in grown.',
        },
        {
          name: '4 feet 0',
          stdin: ['4', '0'],
          expectStdout: '(4, 0)\nInches: 48\nGrown: (4, 1)',
          hidden: true,
          why: 'With 0 inches the total is 4 times 12, which is 48. The feet are height[0] and the inches are height[1].',
        },
        {
          name: 'height and grown are tuples',
          stdin: ['3', '7'],
          check: py(
            'assert type(height) == tuple, "height should be a tuple: use parentheses, (feet, inches), not square brackets."',
            'assert height == (3, 7), f"height should still be (3, 7) at the end, got {height}"',
            'assert type(grown) == tuple, "grown should be a new tuple: (height[0], height[1] + 1)."',
          ),
          hidden: true,
          why: 'height and grown must both be tuples, made with parentheses and not square brackets. height itself stays (3, 7), and grown is a second tuple.',
        },
      ],
      rubric: [],
      hints: [
        'height = (feet, inches) makes the tuple. height[0] is the feet and height[1] is the inches.',
        'You can’t add 1 to a value inside height, because it is a tuple. Build a new one instead: grown = (height[0], height[1] + 1).',
      ],
      reference: py(
        HEIGHT + 'height = (feet, inches)',
        'print(height)',
        'print(f"Inches: {height[0] * 12 + height[1]}")',
        'grown = (height[0], height[1] + 1)',
        'print(f"Grown: {grown}")',
      ),
      wrong: [
        py(HEIGHT + 'height = [feet, inches]', 'print(height)', 'print(f"Inches: {height[0] * 12 + height[1]}")', 'grown = [height[0], height[1] + 1]', 'print(f"Grown: {grown}")'),
        py(HEIGHT + 'height = (feet, inches)', 'print(height)', 'print(f"Inches: {height[0] * 12 + height[1]}")', 'height[1] = height[1] + 1', 'print(f"Grown: {height}")'),
        py(HEIGHT + 'height = (feet, inches)', 'print(height)', 'print(f"Inches: {height[0] + height[1]}")', 'grown = (height[0], height[1] + 1)', 'print(f"Grown: {grown}")'),
        py(HEIGHT + 'height = (feet, inches)', 'print(height)', 'print(f"Inches: {height[0] * 12 + height[1]}")', 'grown = (height[0] + 1, height[1])', 'print(f"Grown: {grown}")'),
      ],
    },
    {
      id: 'sl-tu-do-more-2',
      subskill: 'tuples',
      prompt:
        'The starter reads three quiz scores. Store them in a tuple called scores, in the order they were read. Print scores. Then print the best score with max(), like Best: 95. Last, make a new tuple called first_two with a slice that holds only the first two scores, and print it, like First two: (80, 95). For 80, 95 and 70 the output is:\n(80, 95, 70)\nBest: 95\nFirst two: (80, 95)',
      starter: SCORES,
      tests: [
        {
          name: '80 95 70',
          stdin: ['80', '95', '70'],
          expectStdout: '(80, 95, 70)\nBest: 95\nFirst two: (80, 95)',
          why: 'The end of a slice is not included, so the first two scores are scores[:2]. scores[:1] holds only one score.',
        },
        {
          name: 'best score is last',
          stdin: ['50', '60', '100'],
          expectStdout: '(50, 60, 100)\nBest: 100\nFirst two: (50, 60)',
          hidden: true,
          why: 'The best score is not always in the same spot. Here it is the last one, 100. max(scores) finds it wherever it is.',
        },
        {
          name: 'scores and first_two are tuples',
          stdin: ['80', '95', '70'],
          check: py(
            'assert type(scores) == tuple, "scores should be a tuple: use parentheses, (first, second, third), not square brackets."',
            'assert scores == (80, 95, 70), f"scores should still be (80, 95, 70) at the end, got {scores}"',
            'assert first_two == (80, 95), f"first_two should be the tuple (80, 95), got {first_two}"',
          ),
          hidden: true,
          why: 'scores must be a tuple, made with parentheses and not square brackets. A slice of a tuple is a new tuple, so first_two is (80, 95) and scores still has all three.',
        },
      ],
      rubric: [],
      hints: [
        'scores = (first, second, third) makes the tuple. max() works on a tuple the same way it works on a list.',
        'Slicing a tuple gives a new, shorter tuple and leaves the old one alone. Which slice stops right after index 1?',
        'first_two = scores[:2]. The end, 2, is not included, so it holds indexes 0 and 1.',
      ],
      reference: py(
        SCORES + 'scores = (first, second, third)',
        'print(scores)',
        'print(f"Best: {max(scores)}")',
        'first_two = scores[:2]',
        'print(f"First two: {first_two}")',
      ),
      wrong: [
        py(SCORES + 'scores = [first, second, third]', 'print(scores)', 'print(f"Best: {max(scores)}")', 'first_two = scores[:2]', 'print(f"First two: {first_two}")'),
        py(SCORES + 'scores = (first, second, third)', 'print(scores)', 'print(f"Best: {max(scores)}")', 'first_two = scores[:1]', 'print(f"First two: {first_two}")'),
        py(SCORES + 'scores = (first, second, third)', 'print(scores)', 'print(f"Best: {scores[1]}")', 'first_two = scores[:2]', 'print(f"First two: {first_two}")'),
        py(SCORES + 'scores = (first, second, third)', 'print(scores)', 'print(f"Best: {max(scores)}")', 'first_two = scores[1:]', 'print(f"First two: {first_two}")'),
      ],
    },
  ],

  // ---------- membership ----------
  'sl-me-do': [
    {
      id: 'sl-me-do-more-1',
      subskill: 'membership',
      prompt:
        'staff = ["lee@shop.com", "kim@shop.com", "raj@shop.com"] holds the email addresses of a shop’s staff. Read an email address. Print Staff: True or Staff: False, depending on whether it is in staff. Then print Has an @: True or Has an @: False, depending on whether the address contains an @ sign. For lee@shop.com:\nStaff: True\nHas an @: True',
      starter: STAFF,
      tests: [
        {
          name: 'lee@shop.com',
          stdin: ['lee@shop.com'],
          expectStdout: 'Staff: True\nHas an @: True',
          why: 'Two different checks. The first asks whether the address is an element of staff. The second asks whether "@" is somewhere inside the address that was typed.',
        },
        {
          name: 'sam@shop.com',
          stdin: ['sam@shop.com'],
          expectStdout: 'Staff: False\nHas an @: True',
          why: 'sam@shop.com is not one of the three elements, so Staff is False. It still contains an @ sign.',
        },
        {
          name: 'part of an address',
          stdin: ['lee'],
          expectStdout: 'Staff: False\nHas an @: False',
          hidden: true,
          why: 'Check email in staff, the whole list. A list only matches whole elements, so "lee" is not staff even though it is part of "lee@shop.com".',
        },
        {
          name: 'capital letter',
          stdin: ['Lee@shop.com'],
          expectStdout: 'Staff: False\nHas an @: True',
          hidden: true,
          why: 'in matches exactly, capital letters included, so "Lee@shop.com" is not the same as "lee@shop.com".',
        },
      ],
      rubric: [],
      hints: [
        'email in staff is already True or False. You can put it straight into an f-string: {email in staff}.',
        'For the @ sign, the container is the address and the thing you look for is a one-character string: "@" in email.',
      ],
      reference: py(STAFF + 'print(f"Staff: {email in staff}")', 'print(f"Has an @: {\'@\' in email}")'),
      wrong: [
        py(STAFF + 'print(f"Staff: {email not in staff}")', 'print(f"Has an @: {\'@\' in email}")'),
        py(STAFF + 'print(f"Staff: {email in staff}")', 'print(f"Has an @: {\'@\' in staff}")'),
        py(STAFF + 'print(f"Staff: {email in staff[0]}")', 'print(f"Has an @: {\'@\' in email}")'),
      ],
    },
    {
      id: 'sl-me-do-more-2',
      subskill: 'membership',
      prompt:
        'common = ["password", "123456", "qwerty"] holds passwords that are too easy to guess. Read a password. Print Allowed: True or Allowed: False. It is allowed when it is not in common, so use not in. Then print Has a dash: True or Has a dash: False, depending on whether the password contains a - sign. For qwerty:\nAllowed: False\nHas a dash: False',
      starter: COMMON,
      tests: [
        {
          name: 'qwerty',
          stdin: ['qwerty'],
          expectStdout: 'Allowed: False\nHas a dash: False',
          why: 'qwerty is in common, so it is not allowed. Allowed is the opposite of being in the list: use not in.',
        },
        {
          name: 'password with dashes',
          stdin: ['blue-sky-9'],
          expectStdout: 'Allowed: True\nHas a dash: True',
          why: 'This password is not in common, so Allowed is True. For the dash, look inside the password that was typed, not inside the list.',
        },
        {
          name: 'part of a common password',
          stdin: ['qwert'],
          expectStdout: 'Allowed: True\nHas a dash: False',
          hidden: true,
          why: 'Check pw not in common, the whole list. A list only matches whole elements, so "qwert" is allowed even though it is part of "qwerty".',
        },
        {
          name: 'capital letter',
          stdin: ['Password'],
          expectStdout: 'Allowed: True\nHas a dash: False',
          hidden: true,
          why: 'in and not in match exactly, capital letters included, so "Password" is not the same as "password".',
        },
      ],
      rubric: [],
      hints: [
        'pw not in common is already True or False. You can put it straight into an f-string: {pw not in common}.',
        'For the dash, the container is the password and the thing you look for is a one-character string: "-" in pw.',
      ],
      reference: py(COMMON + 'print(f"Allowed: {pw not in common}")', 'print(f"Has a dash: {\'-\' in pw}")'),
      wrong: [
        py(COMMON + 'print(f"Allowed: {pw in common}")', 'print(f"Has a dash: {\'-\' in pw}")'),
        py(COMMON + 'print(f"Allowed: {pw not in common}")', 'print(f"Has a dash: {\'-\' in common}")'),
        py(COMMON + 'print(f"Allowed: {pw not in common[2]}")', 'print(f"Has a dash: {\'-\' in pw}")'),
      ],
    },
  ],
};
