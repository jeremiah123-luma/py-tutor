// Extra Try it problems ("Try more?") for the functions topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');

export const functionsMore: Record<string, Problem[]> = {
  'fn-dc-do': [
    {
      id: 'fn-dc-do-more-1',
      subskill: 'def-call',
      prompt: 'A taxi ride costs 3 dollars plus 1.50 dollars per mile. Write a function taxi_fare(miles) that returns 3 + 1.5 * miles. Then read the miles with float(input()), call your function, and print the fare with two decimals, like "Fare: $9.00" for 4 miles.',
      starter: '# define taxi_fare here\n\nmiles = float(input())\n# call taxi_fare and print the result\n',
      tests: [
        { name: '4 miles', stdin: ['4'], expectStdout: 'Fare: $9.00', why: 'Put the def above the line that calls it, and show two decimals with :.2f, like $9.00.' },
        { name: '0.5 miles', stdin: ['0.5'], expectStdout: 'Fare: $3.75', hidden: true, why: 'The rule is 3 dollars plus 1.50 per mile: 3 + 1.5 * miles, not 1.5 + 3 * miles.' },
        {
          name: 'taxi_fare returns the fare',
          stdin: ['1'],
          check: 'assert taxi_fare(10) == 18, f"taxi_fare(10) should return 18, got {taxi_fare(10)!r}"',
          hidden: true,
          why: 'The math has to live in a function named taxi_fare that returns the fare. Printing inside the function is not the same as returning.',
        },
      ],
      rubric: [],
      hints: [
        'The def line is def taxi_fare(miles): and the body is one return line.',
        'In the main program, call taxi_fare(miles) inside the f-string, with :.2f after it.',
        'The dollar sign is just text. Write Fare: $ and then the curly braces with the call and :.2f inside.',
      ],
      reference: py('def taxi_fare(miles):', '    return 3 + 1.5 * miles', '', 'miles = float(input())', 'print(f"Fare: ${taxi_fare(miles):.2f}")'),
      wrong: [
        py('def taxi_fare(miles):', '    return 1.5 + 3 * miles', '', 'miles = float(input())', 'print(f"Fare: ${taxi_fare(miles):.2f}")'),
        py('miles = float(input())', 'print(f"Fare: ${3 + 1.5 * miles:.2f}")'),
        py('def taxi_fare(miles):', '    print(3 + 1.5 * miles)', '', 'miles = float(input())', 'taxi_fare(miles)'),
        py('def taxi_fare(miles):', '    return 3 + 1.5 * miles', '', 'miles = float(input())', 'print(f"Fare: ${taxi_fare(miles)}")'),
      ],
    },
    {
      id: 'fn-dc-do-more-2',
      subskill: 'def-call',
      prompt: 'To turn a Celsius temperature into Fahrenheit, multiply it by 9, divide by 5, then add 32. Write a function to_fahrenheit(celsius) that returns celsius * 9 / 5 + 32. Then read the Celsius temperature with float(input()), call your function, and print the answer with two decimals, like "Fahrenheit: 98.60" for 37.',
      starter: '# define to_fahrenheit here\n\ncelsius = float(input())\n# call to_fahrenheit and print the result\n',
      tests: [
        { name: '37 degrees', stdin: ['37'], expectStdout: 'Fahrenheit: 98.60', why: 'Put the def above the line that calls it, and show two decimals with :.2f, like 98.60.' },
        { name: '100 degrees', stdin: ['100'], expectStdout: 'Fahrenheit: 212.00', hidden: true, why: 'Multiply by 9 and divide by 5 first, then add 32. Adding 32 before multiplying gives a different number.' },
        {
          name: 'to_fahrenheit returns the answer',
          stdin: ['1'],
          check: 'assert to_fahrenheit(10) == 50, f"to_fahrenheit(10) should return 50, got {to_fahrenheit(10)!r}"',
          hidden: true,
          why: 'The math has to live in a function named to_fahrenheit that returns the answer. Printing inside the function is not the same as returning.',
        },
      ],
      rubric: [],
      hints: [
        'The def line is def to_fahrenheit(celsius): and the body is one return line with the formula.',
        'In the main program, call to_fahrenheit(celsius) inside the f-string.',
        'Put :.2f right after the call, inside the curly braces, to get two decimals.',
      ],
      reference: py('def to_fahrenheit(celsius):', '    return celsius * 9 / 5 + 32', '', 'celsius = float(input())', 'print(f"Fahrenheit: {to_fahrenheit(celsius):.2f}")'),
      wrong: [
        py('def to_fahrenheit(celsius):', '    return (celsius + 32) * 9 / 5', '', 'celsius = float(input())', 'print(f"Fahrenheit: {to_fahrenheit(celsius):.2f}")'),
        py('celsius = float(input())', 'print(f"Fahrenheit: {celsius * 9 / 5 + 32:.2f}")'),
        py('def to_fahrenheit(celsius):', '    print(f"Fahrenheit: {celsius * 9 / 5 + 32:.2f}")', '', 'celsius = float(input())', 'to_fahrenheit(celsius)'),
        py('def to_fahrenheit(celsius):', '    return celsius * 9 / 5 + 32', '', 'celsius = float(input())', 'print(f"Fahrenheit: {to_fahrenheit(celsius)}")'),
      ],
    },
  ],

  'fn-rv-do': [
    {
      id: 'fn-rv-do-more-1',
      subskill: 'return-values',
      prompt: 'Finish two functions. to_inches(feet) returns the height in inches (feet * 12). show_height(name, inches) prints the name, then " is ", the inches, and " inches tall", like "Maya is 60 inches tall", and returns nothing. The main program at the bottom is already written: it reads a name and a height in feet and calls both. Don\'t change it.',
      starter: 'def to_inches(feet):\n    pass\n\ndef show_height(name, inches):\n    pass\n\nname = input()\nfeet = int(input())\nshow_height(name, to_inches(feet))\n',
      tests: [
        { name: 'Maya', stdin: ['Maya', '5'], expectStdout: 'Maya is 60 inches tall', why: 'show_height has to print the line itself. A return there hands the text back, but nobody prints it.' },
        { name: 'Omar', stdin: ['Omar', '6'], expectStdout: 'Omar is 72 inches tall', hidden: true, why: 'A foot is 12 inches, so the inches are feet * 12, not feet + 12.' },
        {
          name: 'to_inches returns a number',
          stdin: ['x', '1'],
          check: 'assert to_inches(3) == 36, f"to_inches(3) should return 36, got {to_inches(3)!r}. Return the number, do not print it."',
          hidden: true,
          why: 'to_inches has to return the number so show_height can use it. If it prints, the other function is handed None.',
        },
      ],
      rubric: [],
      hints: [
        'to_inches is a math function: one return line.',
        'show_height is a print function: one print line with an f-string, and no return.',
        'In the f-string, name and inches each go in their own curly braces, with the words is and inches tall around them.',
      ],
      reference: py('def to_inches(feet):', '    return feet * 12', '', 'def show_height(name, inches):', '    print(f"{name} is {inches} inches tall")', '', 'name = input()', 'feet = int(input())', 'show_height(name, to_inches(feet))'),
      wrong: [
        py('def to_inches(feet):', '    print(feet * 12)', '', 'def show_height(name, inches):', '    print(f"{name} is {inches} inches tall")', '', 'name = input()', 'feet = int(input())', 'show_height(name, to_inches(feet))'),
        py('def to_inches(feet):', '    return feet * 12', '', 'def show_height(name, inches):', '    return f"{name} is {inches} inches tall"', '', 'name = input()', 'feet = int(input())', 'show_height(name, to_inches(feet))'),
        py('def to_inches(feet):', '    return feet + 12', '', 'def show_height(name, inches):', '    print(f"{name} is {inches} inches tall")', '', 'name = input()', 'feet = int(input())', 'show_height(name, to_inches(feet))'),
      ],
    },
    {
      id: 'fn-rv-do-more-2',
      subskill: 'return-values',
      prompt: 'Finish two functions. average(a, b) returns the average of two scores: add them, then divide the sum by 2. print_report(subject, score) prints the subject, a colon, a space, and the score with two decimals, like "math: 85.50", and returns nothing. The main program at the bottom is already written: it reads a subject and two scores and calls both. Don\'t change it.',
      starter: 'def average(a, b):\n    pass\n\ndef print_report(subject, score):\n    pass\n\nsubject = input()\nfirst = float(input())\nsecond = float(input())\nprint_report(subject, average(first, second))\n',
      tests: [
        { name: 'math', stdin: ['math', '80', '91'], expectStdout: 'math: 85.50', why: 'print_report has to print the line itself. A return there hands the text back, but nobody prints it.' },
        { name: 'art', stdin: ['art', '70', '70'], expectStdout: 'art: 70.00', hidden: true, why: 'Add first, then divide: (a + b) / 2. Without the parentheses, only b is divided by 2.' },
        {
          name: 'average returns a number',
          stdin: ['x', '1', '1'],
          check: 'assert abs(average(10, 20) - 15.0) < 0.001, f"average(10, 20) should return 15.0, got {average(10, 20)!r}. Return the number, do not print it."',
          hidden: true,
          why: 'average has to return the number so print_report can use it. If it prints, the other function is handed None.',
        },
      ],
      rubric: [],
      hints: [
        'average is a math function: one return line. Mind the order of operations.',
        'print_report is a print function: one print line with an f-string, and no return.',
        'Parentheses around a + b make the adding happen first. In the f-string, score gets :.2f.',
      ],
      reference: py('def average(a, b):', '    return (a + b) / 2', '', 'def print_report(subject, score):', '    print(f"{subject}: {score:.2f}")', '', 'subject = input()', 'first = float(input())', 'second = float(input())', 'print_report(subject, average(first, second))'),
      wrong: [
        py('def average(a, b):', '    return a + b / 2', '', 'def print_report(subject, score):', '    print(f"{subject}: {score:.2f}")', '', 'subject = input()', 'first = float(input())', 'second = float(input())', 'print_report(subject, average(first, second))'),
        py('def average(a, b):', '    print((a + b) / 2)', '', 'def print_report(subject, score):', '    print(f"{subject}: {score:.2f}")', '', 'subject = input()', 'first = float(input())', 'second = float(input())', 'print_report(subject, average(first, second))'),
        py('def average(a, b):', '    return (a + b) / 2', '', 'def print_report(subject, score):', '    return f"{subject}: {score:.2f}"', '', 'subject = input()', 'first = float(input())', 'second = float(input())', 'print_report(subject, average(first, second))'),
      ],
    },
  ],

  'fn-mf-do': [
    {
      id: 'fn-mf-do-more-1',
      subskill: 'math-functions',
      prompt: 'Finish the two stubs. wall_area(width, height) returns width times height. paint_cost(width, height) returns the area times 0.25, and it must get the area by calling wall_area. Then read the width and the height with int(input()) and print "Area: " with the area, then "Paint: $" with the cost to two decimals. For 8 and 5 that is "Area: 40" and "Paint: $10.00".',
      starter: 'def wall_area(width, height):\n    pass\n\ndef paint_cost(width, height):\n    pass\n\nwidth = int(input())\nheight = int(input())\n# print the area and the paint cost\n',
      tests: [
        { name: '8 by 5', stdin: ['8', '5'], expectStdout: 'Area: 40\nPaint: $10.00', why: 'Both functions need a return line. Print the area as it is, and the cost with :.2f.' },
        { name: '3 by 3', stdin: ['3', '3'], expectStdout: 'Area: 9\nPaint: $2.25', hidden: true, why: 'The cost is the area times 0.25, shown with two decimals.' },
        {
          name: 'wall_area returns the area',
          stdin: ['1', '1'],
          check: 'assert wall_area(6, 7) == 42, f"wall_area(6, 7) should return 42, got {wall_area(6, 7)!r}"',
          hidden: true,
          why: 'wall_area has to return width times height. Storing it in a variable without a return hands back None.',
        },
        {
          name: 'paint_cost calls wall_area',
          stdin: ['1', '1'],
          check: 'def wall_area(width, height):\n    return 100\nassert abs(paint_cost(1, 2) - 25.0) < 0.001, "paint_cost should get the area by calling wall_area, then multiply it by 0.25."',
          hidden: true,
          why: 'paint_cost should call wall_area(width, height) instead of multiplying the sides again.',
        },
      ],
      rubric: [],
      hints: [
        'wall_area is one return line that multiplies the two parameters.',
        'In paint_cost, call wall_area with the same two parameters and multiply what it returns by 0.25.',
        'Print two lines with f-strings: one with the call to wall_area, one with the call to paint_cost and :.2f.',
      ],
      reference: py('def wall_area(width, height):', '    return width * height', '', 'def paint_cost(width, height):', '    return wall_area(width, height) * 0.25', '', 'width = int(input())', 'height = int(input())', 'print(f"Area: {wall_area(width, height)}")', 'print(f"Paint: ${paint_cost(width, height):.2f}")'),
      wrong: [
        py('def wall_area(width, height):', '    return width * height', '', 'def paint_cost(width, height):', '    return width * height * 0.25', '', 'width = int(input())', 'height = int(input())', 'print(f"Area: {wall_area(width, height)}")', 'print(f"Paint: ${paint_cost(width, height):.2f}")'),
        py('def wall_area(width, height):', '    area = width * height', '', 'def paint_cost(width, height):', '    return wall_area(width, height) * 0.25', '', 'width = int(input())', 'height = int(input())', 'print(f"Area: {wall_area(width, height)}")', 'print(f"Paint: ${paint_cost(width, height):.2f}")'),
        py('def wall_area(width, height):', '    return width * height', '', 'def paint_cost(width, height):', '    return wall_area(width, height) * 25', '', 'width = int(input())', 'height = int(input())', 'print(f"Area: {wall_area(width, height)}")', 'print(f"Paint: ${paint_cost(width, height):.2f}")'),
      ],
    },
    {
      id: 'fn-mf-do-more-2',
      subskill: 'math-functions',
      prompt: 'Finish the two stubs. total_minutes(hours, minutes) returns hours times 60, plus minutes. parking_fee(hours, minutes) returns the total minutes times 0.05, and it must get the total by calling total_minutes. Then read the hours and the minutes with int(input()) and print "Minutes: " with the total, then "Fee: $" with the fee to two decimals. For 1 and 30 that is "Minutes: 90" and "Fee: $4.50".',
      starter: 'def total_minutes(hours, minutes):\n    pass\n\ndef parking_fee(hours, minutes):\n    pass\n\nhours = int(input())\nminutes = int(input())\n# print the total minutes and the fee\n',
      tests: [
        { name: '1 hour 30 minutes', stdin: ['1', '30'], expectStdout: 'Minutes: 90\nFee: $4.50', why: 'Only the hours are multiplied by 60. The minutes are added as they are: hours * 60 + minutes.' },
        { name: '2 hours 0 minutes', stdin: ['2', '0'], expectStdout: 'Minutes: 120\nFee: $6.00', hidden: true, why: 'The fee is the total minutes times 0.05, shown with two decimals.' },
        {
          name: 'total_minutes returns the total',
          stdin: ['1', '1'],
          check: 'assert total_minutes(3, 15) == 195, f"total_minutes(3, 15) should return 195, got {total_minutes(3, 15)!r}"',
          hidden: true,
          why: 'total_minutes has to return hours * 60 + minutes. Without a return it hands back None.',
        },
        {
          name: 'parking_fee calls total_minutes',
          stdin: ['1', '1'],
          check: 'def total_minutes(hours, minutes):\n    return 100\nassert abs(parking_fee(1, 2) - 5.0) < 0.001, "parking_fee should get the total by calling total_minutes, then multiply it by 0.05."',
          hidden: true,
          why: 'parking_fee should call total_minutes(hours, minutes) instead of doing the hours and minutes math again.',
        },
      ],
      rubric: [],
      hints: [
        'total_minutes is one return line: the hours times 60, plus the minutes.',
        'In parking_fee, call total_minutes with the same two parameters and multiply what it returns by 0.05.',
        'Print two lines with f-strings: one with the call to total_minutes, one with the call to parking_fee and :.2f.',
      ],
      reference: py('def total_minutes(hours, minutes):', '    return hours * 60 + minutes', '', 'def parking_fee(hours, minutes):', '    return total_minutes(hours, minutes) * 0.05', '', 'hours = int(input())', 'minutes = int(input())', 'print(f"Minutes: {total_minutes(hours, minutes)}")', 'print(f"Fee: ${parking_fee(hours, minutes):.2f}")'),
      wrong: [
        py('def total_minutes(hours, minutes):', '    return hours * 60 + minutes', '', 'def parking_fee(hours, minutes):', '    return (hours * 60 + minutes) * 0.05', '', 'hours = int(input())', 'minutes = int(input())', 'print(f"Minutes: {total_minutes(hours, minutes)}")', 'print(f"Fee: ${parking_fee(hours, minutes):.2f}")'),
        py('def total_minutes(hours, minutes):', '    return hours + minutes * 60', '', 'def parking_fee(hours, minutes):', '    return total_minutes(hours, minutes) * 0.05', '', 'hours = int(input())', 'minutes = int(input())', 'print(f"Minutes: {total_minutes(hours, minutes)}")', 'print(f"Fee: ${parking_fee(hours, minutes):.2f}")'),
        py('def total_minutes(hours, minutes):', '    total = hours * 60 + minutes', '', 'def parking_fee(hours, minutes):', '    return total_minutes(hours, minutes) * 0.05', '', 'hours = int(input())', 'minutes = int(input())', 'print(f"Minutes: {total_minutes(hours, minutes)}")', 'print(f"Fee: ${parking_fee(hours, minutes):.2f}")'),
      ],
    },
  ],

  'fn-bl-do': [
    {
      id: 'fn-bl-do-more-1',
      subskill: 'branches-loops',
      prompt: 'Write a function first_long_word(words, size) that returns the first word in the list words that has more than size letters. If no word is that long, return "none". For example, first_long_word(["cat", "horse", "elephant"], 4) returns "horse".',
      starter: 'def first_long_word(words, size):\n    pass\n\nprint(first_long_word(["cat", "horse", "elephant"], 4))\n',
      tests: [
        {
          name: 'first word over 4 letters',
          check: 'assert first_long_word(["cat", "horse", "elephant"], 4) == "horse", f"first_long_word([\'cat\', \'horse\', \'elephant\'], 4) should return \'horse\', got {first_long_word([\'cat\', \'horse\', \'elephant\'], 4)!r}"',
          why: 'Loop over the words and return a word as soon as its length is more than size.',
        },
        {
          name: 'no word is long enough',
          check: 'assert first_long_word(["a", "to"], 3) == "none", f"first_long_word([\'a\', \'to\'], 3) should return \'none\', got {first_long_word([\'a\', \'to\'], 3)!r}"',
          why: 'When the loop ends without finding a word, the function still has to return the text "none".',
        },
        {
          name: 'the first, not the last',
          check: 'assert first_long_word(["hi", "tiger", "crocodile"], 3) == "tiger", f"first_long_word([\'hi\', \'tiger\', \'crocodile\'], 3) should return \'tiger\', got {first_long_word([\'hi\', \'tiger\', \'crocodile\'], 3)!r}"',
          hidden: true,
          why: 'Return the first long word as soon as you find it. Do not keep looping to a later or longer one.',
        },
        {
          name: 'equal is not more',
          check: 'assert first_long_word(["four", "seven"], 4) == "seven", f"first_long_word([\'four\', \'seven\'], 4) should return \'seven\', got {first_long_word([\'four\', \'seven\'], 4)!r}"',
          hidden: true,
          why: 'More than means >, so a 4 letter word is not longer than a size of 4.',
        },
        {
          name: 'answer at the very end',
          check: 'assert first_long_word(["a", "b", "lemon"], 2) == "lemon", f"first_long_word([\'a\', \'b\', \'lemon\'], 2) should return \'lemon\', got {first_long_word([\'a\', \'b\', \'lemon\'], 2)!r}"',
          hidden: true,
          why: 'Only return "none" after the loop has checked every word. A return "none" inside the loop stops at the first short word.',
        },
      ],
      rubric: [],
      hints: [
        'Loop with for w in words: and check the length of each word with len(w).',
        'Return w inside the if. That ends the function the moment you find one.',
        'return "none" goes after the loop, lined up with for, so it only runs when nothing was found.',
      ],
      reference: py('def first_long_word(words, size):', '    for w in words:', '        if len(w) > size:', '            return w', '    return "none"', '', 'print(first_long_word(["cat", "horse", "elephant"], 4))'),
      wrong: [
        py('def first_long_word(words, size):', '    for w in words:', '        if len(w) > size:', '            return w', '        else:', '            return "none"', '', 'print(first_long_word(["cat", "horse", "elephant"], 4))'),
        py('def first_long_word(words, size):', '    for w in words:', '        if len(w) >= size:', '            return w', '    return "none"', '', 'print(first_long_word(["cat", "horse", "elephant"], 4))'),
        py('def first_long_word(words, size):', '    found = "none"', '    for w in words:', '        if len(w) > size:', '            found = w', '    return found', '', 'print(first_long_word(["cat", "horse", "elephant"], 4))'),
        py('def first_long_word(words, size):', '    for w in words:', '        if len(w) > size:', '            return w', '', 'print(first_long_word(["cat", "horse", "elephant"], 4))'),
      ],
    },
    {
      id: 'fn-bl-do-more-2',
      subskill: 'branches-loops',
      prompt: 'A store keeps a list of how many of each item it has left. Write a function all_in_stock(counts) that returns False as soon as it finds a count equal to 0. If no count is 0, it returns True. For example, all_in_stock([4, 0, 7]) returns False and all_in_stock([3, 5, 2]) returns True.',
      starter: 'def all_in_stock(counts):\n    pass\n\nprint(all_in_stock([4, 0, 7]))\n',
      tests: [
        {
          name: 'one item ran out',
          check: 'assert all_in_stock([4, 0, 7]) == False, f"all_in_stock([4, 0, 7]) should return False, got {all_in_stock([4, 0, 7])!r}"',
          why: 'Keep looking past the first count. A return True inside the loop answers after the 4 and never sees the 0.',
        },
        {
          name: 'nothing ran out',
          check: 'assert all_in_stock([3, 5, 2]) == True, f"all_in_stock([3, 5, 2]) should return True, got {all_in_stock([3, 5, 2])!r}"',
          why: 'When the loop ends without finding a 0, the function still has to return True.',
        },
        {
          name: 'the 0 is at the very end',
          check: 'assert all_in_stock([1, 2, 0]) == False, f"all_in_stock([1, 2, 0]) should return False, got {all_in_stock([1, 2, 0])!r}"',
          hidden: true,
          why: 'Only return True after the loop has checked every count, the last one too.',
        },
        {
          name: 'the 0 is at the start',
          check: 'assert all_in_stock([0, 5]) == False, f"all_in_stock([0, 5]) should return False, got {all_in_stock([0, 5])!r}"',
          hidden: true,
          why: 'Return False the moment you see a 0. If you keep going, the 5 after it can change your answer back.',
        },
      ],
      rubric: [],
      hints: [
        'Loop with for c in counts: and check if c == 0.',
        'Return False inside the if. That ends the function the moment a 0 turns up.',
        'return True goes after the loop, lined up with for, so it only runs when no 0 was found.',
      ],
      reference: py('def all_in_stock(counts):', '    for c in counts:', '        if c == 0:', '            return False', '    return True', '', 'print(all_in_stock([4, 0, 7]))'),
      wrong: [
        py('def all_in_stock(counts):', '    for c in counts:', '        if c == 0:', '            return False', '        else:', '            return True', '', 'print(all_in_stock([4, 0, 7]))'),
        py('def all_in_stock(counts):', '    for c in counts:', '        if c == 0:', '            return False', '', 'print(all_in_stock([4, 0, 7]))'),
        py('def all_in_stock(counts):', '    answer = True', '    for c in counts:', '        if c == 0:', '            answer = False', '        else:', '            answer = True', '    return answer', '', 'print(all_in_stock([4, 0, 7]))'),
        py('def all_in_stock(counts):', '    for c in counts:', '        if c < 0:', '            return False', '    return True', '', 'print(all_in_stock([4, 0, 7]))'),
      ],
    },
  ],

  'fn-sc-do': [
    {
      id: 'fn-sc-do-more-1',
      subskill: 'scope',
      prompt: 'A reader needs a set number of minutes for every page. MINUTES_PER_PAGE is a global variable. Finish reading_time(pages) so it makes a local variable minutes, equal to pages times MINUTES_PER_PAGE, and returns it. Then read the number of pages with int(input()), call the function, store what it returns, and print "It takes 60 minutes" (with the right number).',
      starter: 'MINUTES_PER_PAGE = 2\n\ndef reading_time(pages):\n    pass\n\npages = int(input())\n# call reading_time, store what it returns, then print the message\n',
      tests: [
        { name: '30 pages', stdin: ['30'], expectStdout: 'It takes 60 minutes', why: 'minutes is local to the function, so the main program cannot see it. Return it and store the result in a variable of your own.' },
        { name: '1 page', stdin: ['1'], expectStdout: 'It takes 2 minutes', hidden: true, why: 'The message is It takes, the number the function returned, then minutes.' },
        {
          name: 'uses the global rate',
          stdin: ['1'],
          check: 'MINUTES_PER_PAGE = 5\nassert reading_time(4) == 20, f"When MINUTES_PER_PAGE is 5, reading_time(4) should return 20, got {reading_time(4)!r}"',
          hidden: true,
          why: 'Read the global MINUTES_PER_PAGE inside the function instead of typing 2, and return the minutes instead of printing them.',
        },
      ],
      rubric: [],
      hints: [
        'Inside the function, make minutes from pages and MINUTES_PER_PAGE, then return minutes.',
        'minutes is local, so the main program can\'t see it. Store the returned value in a variable of your own, like needed = reading_time(pages).',
      ],
      reference: py('MINUTES_PER_PAGE = 2', '', 'def reading_time(pages):', '    minutes = pages * MINUTES_PER_PAGE', '    return minutes', '', 'pages = int(input())', 'needed = reading_time(pages)', 'print(f"It takes {needed} minutes")'),
      wrong: [
        py('MINUTES_PER_PAGE = 2', '', 'def reading_time(pages):', '    minutes = pages * MINUTES_PER_PAGE', '', 'pages = int(input())', 'reading_time(pages)', 'print(f"It takes {minutes} minutes")'),
        py('MINUTES_PER_PAGE = 2', '', 'def reading_time(pages):', '    minutes = pages * 2', '    return minutes', '', 'pages = int(input())', 'needed = reading_time(pages)', 'print(f"It takes {needed} minutes")'),
        py('MINUTES_PER_PAGE = 2', '', 'def reading_time(pages):', '    minutes = pages * MINUTES_PER_PAGE', '    print(f"It takes {minutes} minutes")', '', 'pages = int(input())', 'reading_time(pages)'),
      ],
    },
    {
      id: 'fn-sc-do-more-2',
      subskill: 'scope',
      prompt: 'A restaurant adds the same delivery fee to every order. DELIVERY_FEE is a global variable. Finish order_total(food) so it makes a local variable total, equal to food plus DELIVERY_FEE, and returns it. Then read the food cost with int(input()), call the function, store what it returns, and print "Your order costs 19 dollars" (with the right number).',
      starter: 'DELIVERY_FEE = 4\n\ndef order_total(food):\n    pass\n\nfood = int(input())\n# call order_total, store what it returns, then print the message\n',
      tests: [
        { name: 'food costs 15', stdin: ['15'], expectStdout: 'Your order costs 19 dollars', why: 'total is local to the function, so the main program cannot see it. Return it and store the result in a variable of your own.' },
        { name: 'food costs 0', stdin: ['0'], expectStdout: 'Your order costs 4 dollars', hidden: true, why: 'The fee is added to the food cost, so an order with 0 dollars of food still costs the 4 dollar fee.' },
        {
          name: 'uses the global fee',
          stdin: ['1'],
          check: 'DELIVERY_FEE = 10\nassert order_total(5) == 15, f"When DELIVERY_FEE is 10, order_total(5) should return 15, got {order_total(5)!r}"',
          hidden: true,
          why: 'Read the global DELIVERY_FEE inside the function instead of typing 4, and return the total instead of printing it.',
        },
      ],
      rubric: [],
      hints: [
        'Inside the function, make total from food and DELIVERY_FEE, then return total.',
        'total is local, so the main program can\'t see it. Store the returned value in a variable of your own, like cost = order_total(food).',
      ],
      reference: py('DELIVERY_FEE = 4', '', 'def order_total(food):', '    total = food + DELIVERY_FEE', '    return total', '', 'food = int(input())', 'cost = order_total(food)', 'print(f"Your order costs {cost} dollars")'),
      wrong: [
        py('DELIVERY_FEE = 4', '', 'def order_total(food):', '    total = food + DELIVERY_FEE', '', 'food = int(input())', 'order_total(food)', 'print(f"Your order costs {total} dollars")'),
        py('DELIVERY_FEE = 4', '', 'def order_total(food):', '    total = food + 4', '    return total', '', 'food = int(input())', 'cost = order_total(food)', 'print(f"Your order costs {cost} dollars")'),
        py('DELIVERY_FEE = 4', '', 'def order_total(food):', '    total = food * DELIVERY_FEE', '    return total', '', 'food = int(input())', 'cost = order_total(food)', 'print(f"Your order costs {cost} dollars")'),
        py('DELIVERY_FEE = 4', '', 'def order_total(food):', '    total = food + DELIVERY_FEE', '    print(f"Your order costs {total} dollars")', '', 'food = int(input())', 'order_total(food)'),
      ],
    },
  ],

  'fn-ar-do': [
    {
      id: 'fn-ar-do-more-1',
      subskill: 'arguments',
      prompt: 'Finish scale_recipe(amounts, times) so it multiplies every number in the list amounts by times, changing the list in place. It returns nothing. The main program at the bottom is already written: it reads the number of times, calls your function on the cups list, and prints the list. For 3 it prints [3, 6, 12].',
      starter: 'def scale_recipe(amounts, times):\n    pass\n\ncups = [1, 2, 4]\ntimes = int(input())\nscale_recipe(cups, times)\nprint(cups)\n',
      tests: [
        { name: '3 times', stdin: ['3'], expectStdout: '[3, 6, 12]', why: 'The main program prints cups, so the function must change that same list in place with amounts[i] = .... Building a new list leaves cups as it was.' },
        { name: '2 times', stdin: ['2'], expectStdout: '[2, 4, 8]', hidden: true, why: 'Every number in the list is multiplied by times, so 1, 2, 4 becomes 2, 4, 8.' },
        {
          name: 'changes the list it is given',
          stdin: ['1'],
          check: 'a = [5, 6]\nscale_recipe(a, 2)\nassert a == [10, 12], f"After scale_recipe(a, 2) with a = [5, 6], a should be [10, 12], got {a!r}. Change the list that was passed in, not cups."',
          hidden: true,
          why: 'Work on the parameter amounts, not the global cups, and change its elements in place.',
        },
        {
          name: 'a copy protects the original',
          stdin: ['1'],
          check: 'orig = [3, 4]\nc = orig[:]\nscale_recipe(c, 10)\nassert c == [30, 40], f"scale_recipe on a copy should change the copy to [30, 40], got {c!r}"\nassert orig == [3, 4], f"Passing orig[:] should leave orig as [3, 4], got {orig!r}"',
          hidden: true,
          why: 'The function should change only the list it was handed. A copy made with [:] is a different list, so the original stays the same.',
        },
      ],
      rubric: [],
      hints: [
        'for a in amounts: a = a * times only changes the loop variable, not the list. You need the positions.',
        'Loop with for i in range(len(amounts)): and assign amounts[i] = amounts[i] * times.',
      ],
      reference: py('def scale_recipe(amounts, times):', '    for i in range(len(amounts)):', '        amounts[i] = amounts[i] * times', '', 'cups = [1, 2, 4]', 'times = int(input())', 'scale_recipe(cups, times)', 'print(cups)'),
      wrong: [
        py('def scale_recipe(amounts, times):', '    for a in amounts:', '        a = a * times', '', 'cups = [1, 2, 4]', 'times = int(input())', 'scale_recipe(cups, times)', 'print(cups)'),
        py('def scale_recipe(amounts, times):', '    bigger = []', '    for a in amounts:', '        bigger.append(a * times)', '    amounts = bigger', '', 'cups = [1, 2, 4]', 'times = int(input())', 'scale_recipe(cups, times)', 'print(cups)'),
        py('def scale_recipe(amounts, times):', '    for i in range(len(cups)):', '        cups[i] = cups[i] * times', '', 'cups = [1, 2, 4]', 'times = int(input())', 'scale_recipe(cups, times)', 'print(cups)'),
        py('def scale_recipe(amounts, times):', '    bigger = []', '    for a in amounts:', '        bigger.append(a * times)', '    return bigger', '', 'cups = [1, 2, 4]', 'times = int(input())', 'scale_recipe(cups, times)', 'print(cups)'),
      ],
    },
    {
      id: 'fn-ar-do-more-2',
      subskill: 'arguments',
      prompt: 'A bank takes the same fee out of every account. Finish charge_fee(balances, fee) so it subtracts fee from every number in the list balances, changing the list in place. It returns nothing. The main program at the bottom is already written: it reads the fee, calls your function on the accounts list, and prints the list. For a fee of 5 it prints [15, 45, 95].',
      starter: 'def charge_fee(balances, fee):\n    pass\n\naccounts = [20, 50, 100]\nfee = int(input())\ncharge_fee(accounts, fee)\nprint(accounts)\n',
      tests: [
        { name: 'fee of 5', stdin: ['5'], expectStdout: '[15, 45, 95]', why: 'The main program prints accounts, so the function must change that same list in place with balances[i] = .... Building a new list leaves accounts as it was.' },
        { name: 'fee of 20', stdin: ['20'], expectStdout: '[0, 30, 80]', hidden: true, why: 'The fee is subtracted from every balance, the first one too, so 20 becomes 0.' },
        {
          name: 'changes the list it is given',
          stdin: ['1'],
          check: 'b = [10, 9]\ncharge_fee(b, 4)\nassert b == [6, 5], f"After charge_fee(b, 4) with b = [10, 9], b should be [6, 5], got {b!r}. Change the list that was passed in, not accounts."',
          hidden: true,
          why: 'Work on the parameter balances, not the global accounts, and change its elements in place.',
        },
        {
          name: 'a copy protects the original',
          stdin: ['1'],
          check: 'orig = [8, 3]\nc = orig[:]\ncharge_fee(c, 2)\nassert c == [6, 1], f"charge_fee on a copy should change the copy to [6, 1], got {c!r}"\nassert orig == [8, 3], f"Passing orig[:] should leave orig as [8, 3], got {orig!r}"',
          hidden: true,
          why: 'The function should change only the list it was handed. A copy made with [:] is a different list, so the original stays the same.',
        },
      ],
      rubric: [],
      hints: [
        'for b in balances: b = b - fee only changes the loop variable, not the list. You need the positions.',
        'Loop with for i in range(len(balances)): and assign balances[i] = balances[i] - fee.',
      ],
      reference: py('def charge_fee(balances, fee):', '    for i in range(len(balances)):', '        balances[i] = balances[i] - fee', '', 'accounts = [20, 50, 100]', 'fee = int(input())', 'charge_fee(accounts, fee)', 'print(accounts)'),
      wrong: [
        py('def charge_fee(balances, fee):', '    for b in balances:', '        b = b - fee', '', 'accounts = [20, 50, 100]', 'fee = int(input())', 'charge_fee(accounts, fee)', 'print(accounts)'),
        py('def charge_fee(balances, fee):', '    left = []', '    for b in balances:', '        left.append(b - fee)', '    balances = left', '', 'accounts = [20, 50, 100]', 'fee = int(input())', 'charge_fee(accounts, fee)', 'print(accounts)'),
        py('def charge_fee(balances, fee):', '    for i in range(len(accounts)):', '        accounts[i] = accounts[i] - fee', '', 'accounts = [20, 50, 100]', 'fee = int(input())', 'charge_fee(accounts, fee)', 'print(accounts)'),
        py('def charge_fee(balances, fee):', '    left = []', '    for b in balances:', '        left.append(b - fee)', '    return left', '', 'accounts = [20, 50, 100]', 'fee = int(input())', 'charge_fee(accounts, fee)', 'print(accounts)'),
      ],
    },
  ],

  'fn-mo-do': [
    {
      id: 'fn-mo-do-more-1',
      subskill: 'multiple-outputs',
      prompt: 'Write count_temps(temps) that returns three counts, in this order: how many temperatures are cold (below 50), how many are mild (50 to 80), and how many are hot (above 80). The starter already reads 4 temperatures into a list. Call your function, unpack the three counts, and print them as "Cold: 1", "Mild: 2", "Hot: 1", one per line.',
      starter: 'def count_temps(temps):\n    pass\n\ntemps = []\nfor i in range(4):\n    temps.append(int(input()))\n# unpack the three counts and print them\n',
      tests: [
        { name: 'mixed', stdin: ['40', '65', '90', '72'], expectStdout: 'Cold: 1\nMild: 2\nHot: 1', why: 'Return the counts after the loop (lined up with for), so every temperature gets counted first. And unpack them in the same order you returned them.' },
        { name: 'right on the edges', stdin: ['50', '80', '30', '20'], expectStdout: 'Cold: 2\nMild: 2\nHot: 0', hidden: true, why: 'Cold is below 50 and hot is above 80, so 50 and 80 themselves both count as mild.' },
        {
          name: 'returns cold, mild, hot',
          stdin: ['1', '1', '1', '1'],
          check: 'assert tuple(count_temps([95, 85, 60])) == (0, 1, 2), f"count_temps([95, 85, 60]) should return 0, 1, 2 (cold, mild, hot), got {count_temps([95, 85, 60])!r}"',
          hidden: true,
          why: 'Return the three counts, in the order cold, mild, hot. Printing them inside the function is not the same as returning.',
        },
      ],
      rubric: [],
      hints: [
        'Start three counters at 0 inside the function, then loop and use if/elif/else to add 1 to the right one.',
        'End with return cold, mild, hot. In the main program: cold, mild, hot = count_temps(temps).',
      ],
      reference: py(
        'def count_temps(temps):', '    cold = 0', '    mild = 0', '    hot = 0', '    for t in temps:', '        if t < 50:', '            cold += 1', '        elif t > 80:', '            hot += 1', '        else:', '            mild += 1', '    return cold, mild, hot', '',
        'temps = []', 'for i in range(4):', '    temps.append(int(input()))', 'cold, mild, hot = count_temps(temps)', 'print(f"Cold: {cold}")', 'print(f"Mild: {mild}")', 'print(f"Hot: {hot}")',
      ),
      wrong: [
        py(
          'def count_temps(temps):', '    cold = 0', '    mild = 0', '    hot = 0', '    for t in temps:', '        if t <= 50:', '            cold += 1', '        elif t >= 80:', '            hot += 1', '        else:', '            mild += 1', '    return cold, mild, hot', '',
          'temps = []', 'for i in range(4):', '    temps.append(int(input()))', 'cold, mild, hot = count_temps(temps)', 'print(f"Cold: {cold}")', 'print(f"Mild: {mild}")', 'print(f"Hot: {hot}")',
        ),
        py(
          'def count_temps(temps):', '    cold = 0', '    mild = 0', '    hot = 0', '    for t in temps:', '        if t < 50:', '            cold += 1', '        elif t > 80:', '            hot += 1', '        else:', '            mild += 1', '        return cold, mild, hot', '',
          'temps = []', 'for i in range(4):', '    temps.append(int(input()))', 'cold, mild, hot = count_temps(temps)', 'print(f"Cold: {cold}")', 'print(f"Mild: {mild}")', 'print(f"Hot: {hot}")',
        ),
        py(
          'def count_temps(temps):', '    cold = 0', '    mild = 0', '    hot = 0', '    for t in temps:', '        if t < 50:', '            cold += 1', '        elif t > 80:', '            hot += 1', '        else:', '            mild += 1', '    return cold, hot, mild', '',
          'temps = []', 'for i in range(4):', '    temps.append(int(input()))', 'cold, mild, hot = count_temps(temps)', 'print(f"Cold: {cold}")', 'print(f"Mild: {mild}")', 'print(f"Hot: {hot}")',
        ),
        py(
          'def count_temps(temps):', '    cold = 0', '    mild = 0', '    hot = 0', '    for t in temps:', '        if t < 50:', '            cold += 1', '        elif t > 80:', '            hot += 1', '        else:', '            mild += 1', '    print(cold, mild, hot)', '',
          'temps = []', 'for i in range(4):', '    temps.append(int(input()))', 'cold, mild, hot = count_temps(temps)', 'print(f"Cold: {cold}")', 'print(f"Mild: {mild}")', 'print(f"Hot: {hot}")',
        ),
      ],
    },
    {
      id: 'fn-mo-do-more-2',
      subskill: 'multiple-outputs',
      prompt: 'Write total_and_average(prices) that returns two values, in this order: the total of the numbers in the list, and their average (the total divided by how many numbers there are). The starter already reads 4 prices into a list. Call your function, unpack the two values, and print "Total: 20", then "Average: 5.00" with two decimals, one per line.',
      starter: 'def total_and_average(prices):\n    pass\n\nprices = []\nfor i in range(4):\n    prices.append(int(input()))\n# unpack the two values and print them\n',
      tests: [
        { name: '2, 4, 6, 8', stdin: ['2', '4', '6', '8'], expectStdout: 'Total: 20\nAverage: 5.00', why: 'Return both values after the loop (lined up with for), so every price gets added first. And unpack them in the same order you returned them.' },
        { name: '1, 2, 2, 2', stdin: ['1', '2', '2', '2'], expectStdout: 'Total: 7\nAverage: 1.75', hidden: true, why: 'The average comes from / (not //), and it is printed with :.2f. The total is printed as it is.' },
        {
          name: 'returns total, then average',
          stdin: ['1', '1', '1', '1'],
          check: 'r = tuple(total_and_average([10, 20]))\nassert r[0] == 30 and abs(r[1] - 15.0) < 0.001, f"total_and_average([10, 20]) should return 30 and 15.0 (total, average), got {r!r}"',
          hidden: true,
          why: 'Return the total first and the average second. Divide by len(prices), not by 4, so the function works for a list of any size.',
        },
      ],
      rubric: [],
      hints: [
        'Start a total at 0 inside the function, then loop and add each price to it.',
        'After the loop, the average is the total divided by len(prices).',
        'End with return total, average. In the main program: total, average = total_and_average(prices).',
      ],
      reference: py(
        'def total_and_average(prices):', '    total = 0', '    for p in prices:', '        total += p', '    average = total / len(prices)', '    return total, average', '',
        'prices = []', 'for i in range(4):', '    prices.append(int(input()))', 'total, average = total_and_average(prices)', 'print(f"Total: {total}")', 'print(f"Average: {average:.2f}")',
      ),
      wrong: [
        py(
          'def total_and_average(prices):', '    total = 0', '    for p in prices:', '        total += p', '    average = total / len(prices)', '    return average, total', '',
          'prices = []', 'for i in range(4):', '    prices.append(int(input()))', 'total, average = total_and_average(prices)', 'print(f"Total: {total}")', 'print(f"Average: {average:.2f}")',
        ),
        py(
          'def total_and_average(prices):', '    total = 0', '    for p in prices:', '        total += p', '    average = total / 4', '    return total, average', '',
          'prices = []', 'for i in range(4):', '    prices.append(int(input()))', 'total, average = total_and_average(prices)', 'print(f"Total: {total}")', 'print(f"Average: {average:.2f}")',
        ),
        py(
          'def total_and_average(prices):', '    total = 0', '    for p in prices:', '        total += p', '        average = total / len(prices)', '        return total, average', '',
          'prices = []', 'for i in range(4):', '    prices.append(int(input()))', 'total, average = total_and_average(prices)', 'print(f"Total: {total}")', 'print(f"Average: {average:.2f}")',
        ),
        py(
          'def total_and_average(prices):', '    total = 0', '    for p in prices:', '        total += p', '    average = total // len(prices)', '    return total, average', '',
          'prices = []', 'for i in range(4):', '    prices.append(int(input()))', 'total, average = total_and_average(prices)', 'print(f"Total: {total}")', 'print(f"Average: {average:.2f}")',
        ),
      ],
    },
  ],
};
