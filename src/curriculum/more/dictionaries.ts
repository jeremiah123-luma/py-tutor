// Extra Try it problems ("Try more?") for the dictionaries topic, keyed by the lesson's Try it id. See ./index.ts.
import type { Problem } from '../../types';

const py = (...lines: string[]) => lines.join('\n');

const SOUNDS = 'sounds = {"dog": "woof", "cat": "meow", "cow": "moo"}';
const OPENS = 'opens = {"Saturday": 10, "Sunday": 12, "Monday": 8}';
const FEES = py('fees = {"Mia": 2, "Sam": 6}', 'name = input()', 'amount = int(input())');
const PLAYS = py('plays = {"Sunrise": 8, "Rain": 2}', 'song = input()', 'remove = input()');
const AISLES = py('aisles = {"milk": 12, "bread": 4}', 'item = input()');
const NICK = py('nicknames = {"Robert": "Bob", "Katherine": "Kate"}', 'name = input()');
const TEAM = py('team = {"Ava": 7, "Ben": 10, "Cal": 3}', 'player = input()');
const COUPONS = py('coupons = {"SAVE5": 5, "WELCOME": 10, "VIP": 20}', 'code = input()');
const AGES = py('ages = {"Lily": 8, "Omar": 13, "Jo": 16}', 'minimum = int(input())');
const BATTERY = py('battery = {"phone": 15, "laptop": 60, "watch": 20}', 'level = int(input())');
const SIZES = 'sizes = input().split()';
const ROLLS = 'rolls = input().split()';
const CHORES_TOP = py('chores = {}', 'line = input()', 'while line != "done":');
const PRICES_TOP = py('prices = {}', 'line = input()', 'while line != "done":');

export const dictionariesMore: Record<string, Problem[]> = {
  'dict-cr-do': [
    {
      id: 'dict-cr-do-more-1',
      subskill: 'create-read',
      prompt:
        'Make a dictionary called sounds with "dog" mapped to "woof", "cat" mapped to "meow" and "cow" mapped to "moo". Read an animal with input(), then print the sound that animal makes. The user will always type dog, cat or cow.',
      starter: '# make sounds here\n\nanimal = input()\n# print the sound\n',
      tests: [
        { name: 'dog', stdin: ['dog'], expectStdout: 'woof', why: 'dog maps to woof. Print the value the dictionary gives for the animal, not the animal itself.' },
        { name: 'cat', stdin: ['cat'], expectStdout: 'meow', hidden: true, why: 'cat maps to meow. Look up the animal the user typed, not one fixed key.' },
        { name: 'cow', stdin: ['cow'], expectStdout: 'moo', hidden: true, why: 'cow maps to moo. Check that all three entries are in the dictionary, with the animal on the left of each colon.' },
      ],
      rubric: [],
      hints: ['Start with sounds = { ... } and three key: value pairs. The animal is the key.', 'The animal the user typed is a key. Put it inside the square brackets: sounds[animal].'],
      reference: py(SOUNDS, 'animal = input()', 'print(sounds[animal])'),
      wrong: [
        py(SOUNDS, 'animal = input()', 'print(sounds["dog"])'),
        py(SOUNDS, 'animal = input()', 'print(animal)'),
        py('sounds = {"woof": "dog", "meow": "cat", "moo": "cow"}', 'animal = input()', 'print(sounds[animal])'),
        py(SOUNDS, 'animal = input()', 'print(sounds)'),
      ],
    },
    {
      id: 'dict-cr-do-more-2',
      subskill: 'create-read',
      prompt:
        'A shop opens at a different hour each day. Make a dictionary called opens with "Saturday" mapped to 10, "Sunday" mapped to 12 and "Monday" mapped to 8. The hours are numbers, so they have no quotes. Read a day with input(), then print the hour the shop opens that day. The user will always type Saturday, Sunday or Monday.',
      starter: '# make opens here\n\nday = input()\n# print the hour\n',
      tests: [
        { name: 'Saturday', stdin: ['Saturday'], expectStdout: '10', why: 'Saturday maps to 10. Print only the hour the dictionary gives for the day.' },
        { name: 'Sunday', stdin: ['Sunday'], expectStdout: '12', hidden: true, why: 'Sunday maps to 12. Look up the day the user typed, not one fixed key.' },
        { name: 'Monday', stdin: ['Monday'], expectStdout: '8', hidden: true, why: 'Monday maps to 8. Check that all three entries are in the dictionary, with the day on the left of each colon.' },
      ],
      rubric: [],
      hints: ['Start with opens = { ... } and three key: value pairs. The day is the key and the hour is the value.', 'The day the user typed is a key. Put it inside the square brackets: opens[day].'],
      reference: py(OPENS, 'day = input()', 'print(opens[day])'),
      wrong: [
        py(OPENS, 'day = input()', 'print(opens["Saturday"])'),
        py(OPENS, 'day = input()', 'print(day)'),
        py('opens = {10: "Saturday", 12: "Sunday", 8: "Monday"}', 'day = input()', 'print(opens[day])'),
        py(OPENS, 'day = input()', 'print(len(opens))'),
      ],
    },
  ],

  'dict-aud-do': [
    {
      id: 'dict-aud-do-more-1',
      subskill: 'add-update-delete',
      prompt:
        'A library keeps late fees in fees, which starts as {"Mia": 2, "Sam": 6}. The starter code already reads a name and a number. If the name is already a key in fees, add the number to that person\'s fee. If not, add the name with that number as the fee. Then Sam pays in full, so remove "Sam" with del and print the dictionary with print(fees).',
      starter: FEES + '\n',
      tests: [
        { name: 'name already there', stdin: ['Mia', '3'], expectStdout: "{'Mia': 5}", why: 'Mia already owed 2, so adding 3 makes 5. Assigning the amount would replace the 2 instead of adding to it.' },
        { name: 'new name', stdin: ['Zoe', '4'], expectStdout: "{'Mia': 2, 'Zoe': 4}", hidden: true, why: 'Zoe is not a key yet, so += has no old fee to add to (KeyError). Check with in first, and give a new name its amount.' },
        { name: 'Sam then removed', stdin: ['Sam', '1'], expectStdout: "{'Mia': 2}", hidden: true, why: 'Update first, then del fees["Sam"]. If you delete Sam before the update, the update puts Sam back.' },
      ],
      rubric: [],
      hints: [
        'Two cases: the name is already a key, or it is not. Which keyword tells you which case you are in?',
        'If it is a key, add amount to the fee. If not, make a new entry with amount. Assigning alone would wipe out the old fee.',
        'Do the del fees["Sam"] after the if/else, then print.',
      ],
      reference: py(FEES, 'if name in fees:', '    fees[name] += amount', 'else:', '    fees[name] = amount', 'del fees["Sam"]', 'print(fees)'),
      wrong: [
        py(FEES, 'fees[name] = amount', 'del fees["Sam"]', 'print(fees)'),
        py(FEES, 'if name in fees:', '    fees[name] += amount', 'else:', '    fees[name] = amount', 'print(fees)'),
        py(FEES, 'fees[name] += amount', 'del fees["Sam"]', 'print(fees)'),
        py(FEES, 'del fees["Sam"]', 'if name in fees:', '    fees[name] += amount', 'else:', '    fees[name] = amount', 'print(fees)'),
      ],
    },
    {
      id: 'dict-aud-do-more-2',
      subskill: 'add-update-delete',
      prompt:
        'plays counts how many times each song was played. It starts as {"Sunrise": 8, "Rain": 2}. The starter code already reads two song names: song was just played, and remove is a song to take off the list. If song is already a key in plays, add 1 to its count. If not, add it with a count of 1. Then delete the entry for remove with del (it will always be a key) and print the dictionary with print(plays).',
      starter: PLAYS + '\n',
      tests: [
        { name: 'song already there', stdin: ['Sunrise', 'Rain'], expectStdout: "{'Sunrise': 9}", why: 'Sunrise had 8 plays, so one more makes 9. Assigning 1 would replace the 8 instead of adding to it.' },
        { name: 'new song', stdin: ['Ocean', 'Rain'], expectStdout: "{'Sunrise': 8, 'Ocean': 1}", why: 'Ocean is not a key yet, so += has no old count to add to (KeyError). Check with in first, and start a new song at 1.' },
        { name: 'remove a different song', stdin: ['Ocean', 'Sunrise'], expectStdout: "{'Rain': 2, 'Ocean': 1}", hidden: true, why: 'This time the song to remove is Sunrise. Delete the key held in remove, not one fixed song name.' },
        { name: 'played then removed', stdin: ['Rain', 'Rain'], expectStdout: "{'Sunrise': 8}", hidden: true, why: 'Update first, then delete. If you delete Rain before the update, the update puts Rain back.' },
      ],
      rubric: [],
      hints: [
        'Two cases: the song is already a key, or it is not. Which keyword tells you which case you are in?',
        'If it is a key, add 1 to its count. If not, make a new entry with 1.',
        'After the if/else, del needs a key in square brackets. The key to delete is in the variable remove. Then print.',
      ],
      reference: py(PLAYS, 'if song in plays:', '    plays[song] += 1', 'else:', '    plays[song] = 1', 'del plays[remove]', 'print(plays)'),
      wrong: [
        py(PLAYS, 'plays[song] = 1', 'del plays[remove]', 'print(plays)'),
        py(PLAYS, 'plays[song] += 1', 'del plays[remove]', 'print(plays)'),
        py(PLAYS, 'if song in plays:', '    plays[song] += 1', 'else:', '    plays[song] = 1', 'del plays["Rain"]', 'print(plays)'),
        py(PLAYS, 'del plays[remove]', 'if song in plays:', '    plays[song] += 1', 'else:', '    plays[song] = 1', 'print(plays)'),
        py(PLAYS, 'if song in plays:', '    plays[song] += 1', 'else:', '    plays[song] = 1', 'print(plays)'),
      ],
    },
  ],

  'dict-ig-do': [
    {
      id: 'dict-ig-do-more-1',
      subskill: 'in-get',
      prompt:
        'aisles = {"milk": 12, "bread": 4} tells shoppers which aisle an item is in. Read an item name. If it is a key in aisles, print just its aisle number (for milk, print 12). Otherwise print "Ask at the desk".',
      starter: AISLES + '\n',
      tests: [
        { name: 'item is listed', stdin: ['milk'], expectStdout: '12', why: 'milk maps to 12. Print only the aisle number, with no other words.' },
        { name: 'item is not listed', stdin: ['soap'], expectStdout: 'Ask at the desk', why: 'soap is not a key. aisles[item] alone stops with a KeyError, and aisles.get(item) with no default prints None. Check with in first.' },
        { name: 'other item', stdin: ['bread'], expectStdout: '4', hidden: true, why: 'bread maps to 4. Look up the item the user typed, not one fixed key.' },
      ],
      rubric: [],
      hints: [
        'What happens with aisles[item] when item is not a key? Find a way to ask first.',
        'Use if item in aisles: ... else: ... (in checks the keys, which are the item names).',
      ],
      reference: py(AISLES, 'if item in aisles:', '    print(aisles[item])', 'else:', '    print("Ask at the desk")'),
      wrong: [
        py(AISLES, 'print(aisles[item])'),
        py(AISLES, 'print(aisles.get(item))'),
        py(AISLES, 'if item in aisles.values():', '    print(aisles[item])', 'else:', '    print("Ask at the desk")'),
        py(AISLES, 'if item in aisles:', '    print(f"{item}: {aisles[item]}")', 'else:', '    print("Ask at the desk")'),
      ],
    },
    {
      id: 'dict-ig-do-more-2',
      subskill: 'in-get',
      prompt:
        'nicknames = {"Robert": "Bob", "Katherine": "Kate"}. Read a name. If the name is a key in nicknames, print its nickname (for Robert, print Bob). Otherwise print the name just as it was typed (for Maria, print Maria).',
      starter: NICK + '\n',
      tests: [
        { name: 'has a nickname', stdin: ['Robert'], expectStdout: 'Bob', why: 'Robert maps to Bob. Print the value from the dictionary, not the name that was typed.' },
        { name: 'no nickname', stdin: ['Maria'], expectStdout: 'Maria', why: 'Maria is not a key. nicknames[name] alone stops with a KeyError, and nicknames.get(name) with no default prints None. The backup here is the name itself.' },
        { name: 'other nickname', stdin: ['Katherine'], expectStdout: 'Kate', hidden: true, why: 'Katherine maps to Kate. Look up the name the user typed, not one fixed key.' },
        { name: 'a nickname is not a key', stdin: ['Bob'], expectStdout: 'Bob', hidden: true, why: 'Bob is a value in the dictionary, not a key. in and get look at keys only, so Bob has no entry and prints as it was typed.' },
      ],
      rubric: [],
      hints: [
        'What happens with nicknames[name] when name is not a key? Find a way to ask safely.',
        'One safe way: if name in nicknames: ... else: ... and print the name itself in the else part.',
        'The other safe way is get with a default. The default can be a variable, like the name the user typed.',
      ],
      reference: py(NICK, 'print(nicknames.get(name, name))'),
      wrong: [
        py(NICK, 'print(nicknames[name])'),
        py(NICK, 'print(nicknames.get(name))'),
        py(NICK, 'print(nicknames.get(name, "name"))'),
        py(NICK, 'if name in nicknames.values():', '    print(nicknames[name])', 'else:', '    print(name)'),
        py(NICK, 'if name in nicknames:', '    print(name)', 'else:', '    print(name)'),
      ],
    },
  ],

  'dict-me-do': [
    {
      id: 'dict-me-do-more-1',
      subskill: 'methods',
      prompt:
        'team = {"Ava": 7, "Ben": 10, "Cal": 3} maps each player to a shirt number. Read a player name. If it is a key in team, remove it with pop. Then print the name, the word left, and the number pop gave back in parentheses. For Ava that is "Ava left (7)". For Cal it is "Cal left (3)". If it is not in team, print "No such player". After that, either way, merge {"Dee": 21} into team with update and print the dictionary with print(team).',
      starter: TEAM + '\n',
      tests: [
        { name: 'Ava leaves', stdin: ['Ava'], expectStdout: "Ava left (7)\n{'Ben': 10, 'Cal': 3, 'Dee': 21}", why: 'pop takes Ava out and hands back her number, 7. Looking her up with square brackets would leave her in the dictionary.' },
        { name: 'not on the team', stdin: ['Zed'], expectStdout: "No such player\n{'Ava': 7, 'Ben': 10, 'Cal': 3, 'Dee': 21}", why: 'Zed is not a key, so pop alone stops with a KeyError. Check with in first. Dee is still added, and the other three players stay.' },
        { name: 'Cal leaves', stdin: ['Cal'], expectStdout: "Cal left (3)\n{'Ava': 7, 'Ben': 10, 'Dee': 21}", hidden: true, why: 'Save what pop hands back in a variable before printing. After the pop, Cal is no longer a key to look up.' },
      ],
      rubric: [],
      hints: [
        'Check with if player in team: first.',
        'One method removes an entry and hands back its value at the same time. Which one? Save what it hands back.',
        'update() merges a whole dictionary in without wiping out the other entries. What small dictionary would you pass it?',
      ],
      reference: py(TEAM, 'if player in team:', '    number = team.pop(player)', '    print(f"{player} left ({number})")', 'else:', '    print("No such player")', 'team.update({"Dee": 21})', 'print(team)'),
      wrong: [
        py(TEAM, 'if player in team:', '    number = team.pop(player)', '    print(f"{player} left ({number})")', 'else:', '    print("No such player")', 'team = {"Dee": 21}', 'print(team)'),
        py(TEAM, 'if player in team:', '    number = team[player]', '    print(f"{player} left ({number})")', 'else:', '    print("No such player")', 'team.update({"Dee": 21})', 'print(team)'),
        py(TEAM, 'number = team.pop(player)', 'print(f"{player} left ({number})")', 'team.update({"Dee": 21})', 'print(team)'),
        py(TEAM, 'if player in team:', '    team.pop(player)', '    print(f"{player} left ({team[player]})")', 'else:', '    print("No such player")', 'team.update({"Dee": 21})', 'print(team)'),
        py(TEAM, 'if player in team:', '    number = team.pop(player)', '    print(f"{player} left ({number})")', 'else:', '    print("No such player")', 'team = team.update({"Dee": 21})', 'print(team)'),
      ],
    },
    {
      id: 'dict-me-do-more-2',
      subskill: 'methods',
      prompt:
        'coupons = {"SAVE5": 5, "WELCOME": 10, "VIP": 20} maps each coupon code to the dollars it saves. A code works only once. Read a code. Remove it with pop, and give pop a backup of 0 so a code that is not there does not crash. Print the words You save and the number pop gave back. For SAVE5 that is "You save 5". For a code that is not there it is "You save 0". Then merge {"NEW": 15} into coupons with update and print the dictionary with print(coupons).',
      starter: COUPONS + '\n',
      tests: [
        { name: 'use SAVE5', stdin: ['SAVE5'], expectStdout: "You save 5\n{'WELCOME': 10, 'VIP': 20, 'NEW': 15}", why: 'pop takes SAVE5 out and hands back 5. get or square brackets would read the 5 but leave the code in the dictionary.' },
        { name: 'code that is not there', stdin: ['FREE'], expectStdout: "You save 0\n{'SAVE5': 5, 'WELCOME': 10, 'VIP': 20, 'NEW': 15}", why: 'FREE is not a key. pop with only the key stops with a KeyError. Give it a second value, 0, to hand back instead.' },
        { name: 'use VIP', stdin: ['VIP'], expectStdout: "You save 20\n{'SAVE5': 5, 'WELCOME': 10, 'NEW': 15}", hidden: true, why: 'VIP saves 20 and is then gone. NEW is added at the end, and the other two codes stay.' },
      ],
      rubric: [],
      hints: [
        'One method removes an entry and hands back its value at the same time. Save what it hands back in a variable.',
        'That method can take a second value inside its parentheses: what to hand back when the key is not there.',
        'update() merges a whole dictionary in without wiping out the other entries. Pass it {"NEW": 15}, then print.',
      ],
      reference: py(COUPONS, 'amount = coupons.pop(code, 0)', 'print(f"You save {amount}")', 'coupons.update({"NEW": 15})', 'print(coupons)'),
      wrong: [
        py(COUPONS, 'amount = coupons.pop(code)', 'print(f"You save {amount}")', 'coupons.update({"NEW": 15})', 'print(coupons)'),
        py(COUPONS, 'amount = coupons.get(code, 0)', 'print(f"You save {amount}")', 'coupons.update({"NEW": 15})', 'print(coupons)'),
        py(COUPONS, 'amount = coupons.pop(code, 0)', 'print(f"You save {amount}")', 'coupons = {"NEW": 15}', 'print(coupons)'),
        py(COUPONS, 'amount = coupons.pop(code, 0)', 'print(f"You save {amount}")', 'coupons = coupons.update({"NEW": 15})', 'print(coupons)'),
      ],
    },
  ],

  'dict-li-do': [
    {
      id: 'dict-li-do-more-1',
      subskill: 'loop-items',
      prompt:
        'ages = {"Lily": 8, "Omar": 13, "Jo": 16}. A ride has a minimum age. Read the minimum age as a number. Print the name of everyone who is that age or older, one name per line, in the dictionary\'s order. If nobody is old enough, print nothing.',
      starter: AGES + '\n',
      tests: [
        { name: 'minimum 13', stdin: ['13'], expectStdout: 'Omar\nJo', why: 'Omar is exactly 13, and "that age or older" includes equal. Use >=, and print the name, not the age.' },
        { name: 'minimum 17', stdin: ['17'], expectStdout: '', hidden: true, why: 'Nobody is 17 or older, so nothing should print. Don\'t print anything for the people who are too young.' },
        { name: 'minimum 5', stdin: ['5'], expectStdout: 'Lily\nOmar\nJo', hidden: true, why: 'All three are 5 or older, so all three names print, in the order they are in the dictionary.' },
      ],
      rubric: [],
      hints: ['Loop with for name, age in ages.items():', '"That age or older" means greater than or equal: >=.'],
      reference: py(AGES, 'for name, age in ages.items():', '    if age >= minimum:', '        print(name)'),
      wrong: [
        py(AGES, 'for name, age in ages.items():', '    if age > minimum:', '        print(name)'),
        py(AGES, 'for name, age in ages.items():', '    if age >= minimum:', '        print(age)'),
        py(AGES, 'for name, age in ages:', '    if age >= minimum:', '        print(name)'),
        py(AGES, 'for name in ages:', '    if ages[name] >= minimum:', '        print(name)', '    else:', '        print("too young")'),
      ],
    },
    {
      id: 'dict-li-do-more-2',
      subskill: 'loop-items',
      prompt:
        'battery = {"phone": 15, "laptop": 60, "watch": 20} holds how full each device is. Read a level as a number. For every device that is below that level, print its name, a colon, a space, and how full it is, like "phone: 15". One device per line, in the dictionary\'s order. A device that is exactly at the level does not count. If no device is below the level, print nothing.',
      starter: BATTERY + '\n',
      tests: [
        { name: 'level 20', stdin: ['20'], expectStdout: 'phone: 15', why: 'The watch is exactly 20, and "below" does not include equal. Use <, and print both the name and the number.' },
        { name: 'level 10', stdin: ['10'], expectStdout: '', hidden: true, why: 'Nothing is below 10, so nothing should print. Don\'t print anything for the devices that are full enough.' },
        { name: 'level 100', stdin: ['100'], expectStdout: 'phone: 15\nlaptop: 60\nwatch: 20', hidden: true, why: 'All three are below 100, so all three lines print, in the order they are in the dictionary.' },
      ],
      rubric: [],
      hints: ['Loop with for device, charge in battery.items(): so you have both the name and the number.', '"Below" means less than: <. Equal does not count.', 'An f-string can print both: the name, then a colon and a space, then the number.'],
      reference: py(BATTERY, 'for device, charge in battery.items():', '    if charge < level:', '        print(f"{device}: {charge}")'),
      wrong: [
        py(BATTERY, 'for device, charge in battery.items():', '    if charge <= level:', '        print(f"{device}: {charge}")'),
        py(BATTERY, 'for device, charge in battery.items():', '    if charge < level:', '        print(device)'),
        py(BATTERY, 'for device, charge in battery:', '    if charge < level:', '        print(f"{device}: {charge}")'),
        py(BATTERY, 'for device, charge in battery.items():', '    if charge < level:', '        print(f"{device}: {level}")'),
      ],
    },
  ],

  'dict-co-do': [
    {
      id: 'dict-co-do-more-1',
      subskill: 'counting',
      prompt:
        'A club is ordering shirts. Read one line of shirt sizes separated by spaces. The starter code already splits it into a list called sizes. Make a dictionary that counts how many times each size appears, then print it with print(). For "M L M S" it prints {\'M\': 2, \'L\': 1, \'S\': 1}.',
      starter: SIZES + '\n',
      tests: [
        { name: 'one size repeats', stdin: ['M L M S'], expectStdout: "{'M': 2, 'L': 1, 'S': 1}", why: 'M appears twice, so it ends at 2. A new size starts at 1, and each repeat adds 1 to what is there.' },
        { name: 'one shirt', stdin: ['XL'], expectStdout: "{'XL': 1}", hidden: true, why: 'One size seen once has a count of 1, not 0.' },
        { name: 'all the same', stdin: ['S S S S'], expectStdout: "{'S': 4}", hidden: true, why: 'The same size four times should end at 4. Make the dictionary once, before the loop, so the count is not wiped each time.' },
        { name: 'empty line', stdin: [''], expectStdout: '{}', hidden: true, why: 'With no sizes, the loop never runs, so print the empty dictionary {}.' },
      ],
      rubric: [],
      hints: [
        'You need one dictionary that lives through the whole loop. Where should counts = {} go?',
        'For each size there are two cases: seen before, or new. in tells you which.',
        'Seen before: add 1 to its count. New: set its count to 1 (you just saw one). Print after the loop.',
      ],
      reference: py(SIZES, 'counts = {}', 'for s in sizes:', '    if s in counts:', '        counts[s] += 1', '    else:', '        counts[s] = 1', 'print(counts)'),
      wrong: [
        py(SIZES, 'counts = {}', 'for s in sizes:', '    counts[s] = 1', 'print(counts)'),
        py(SIZES, 'counts = {}', 'for s in sizes:', '    if s in counts:', '        counts[s] += 1', '    else:', '        counts[s] = 0', 'print(counts)'),
        py(SIZES, 'counts = {}', 'for s in sizes:', '    counts[s] += 1', 'print(counts)'),
        py(SIZES, 'for s in sizes:', '    counts = {}', '    if s in counts:', '        counts[s] += 1', '    else:', '        counts[s] = 1', 'print(counts)'),
      ],
    },
    {
      id: 'dict-co-do-more-2',
      subskill: 'counting',
      prompt:
        'Someone rolled a die many times and typed the rolls on one line, separated by spaces. The starter code already splits the line into a list called rolls. Each roll stays a string, like "3". Make a dictionary that counts how many times each roll came up, then print it with print(). For "3 6 3 3" it prints {\'3\': 3, \'6\': 1}.',
      starter: ROLLS + '\n',
      tests: [
        { name: 'one roll repeats', stdin: ['3 6 3 3'], expectStdout: "{'3': 3, '6': 1}", why: '3 came up three times, so it ends at 3. A new roll starts at 1, and each repeat adds 1 to what is there.' },
        { name: 'one roll', stdin: ['5'], expectStdout: "{'5': 1}", hidden: true, why: 'One roll seen once has a count of 1. The count is how many times it came up, not the number on the die.' },
        { name: 'two rolls take turns', stdin: ['2 4 2 4'], expectStdout: "{'2': 2, '4': 2}", hidden: true, why: 'Each of the two rolls came up twice. Make the dictionary once, before the loop, so earlier counts are kept.' },
        { name: 'empty line', stdin: [''], expectStdout: '{}', hidden: true, why: 'With no rolls, the loop never runs, so print the empty dictionary {}.' },
      ],
      rubric: [],
      hints: [
        'You need one dictionary that lives through the whole loop. Make it before the loop starts.',
        'For each roll there are two cases: it is already a key, or it is new.',
        'One line can handle both cases: get the count so far with a default of 0, add 1, and store it back. Print after the loop.',
      ],
      reference: py(ROLLS, 'counts = {}', 'for r in rolls:', '    counts[r] = counts.get(r, 0) + 1', 'print(counts)'),
      wrong: [
        py(ROLLS, 'counts = {}', 'for r in rolls:', '    counts[r] = 1', 'print(counts)'),
        py(ROLLS, 'counts = {}', 'for r in rolls:', '    counts[r] = counts.get(r, 0)', 'print(counts)'),
        py(ROLLS, 'counts = {}', 'for r in rolls:', '    counts[r] = counts[r] + 1', 'print(counts)'),
        py(ROLLS, 'counts = {}', 'for r in rolls:', '    if r in counts:', '        counts[r] += int(r)', '    else:', '        counts[r] = int(r)', 'print(counts)'),
      ],
    },
  ],

  'dict-ne-do': [
    {
      id: 'dict-ne-do-more-1',
      subskill: 'nested',
      prompt:
        'Read lines like "Maya dishes" (a name, a space, then a chore) until the line "done". Keep a list of chores for each name in the chores dictionary. Then, for each name, print the name, a space, and that name\'s list, like "Maya [\'dishes\', \'trash\']". Print the names in the order they first appeared. If the first line is "done", print nothing.',
      starter: 'chores = {}\nline = input()\nwhile line != "done":\n    # your code\n    line = input()\n',
      tests: [
        { name: 'two people', stdin: ['Maya dishes', 'Eli laundry', 'Maya trash', 'done'], expectStdout: "Maya ['dishes', 'trash']\nEli ['laundry']", why: 'Maya has two chores, so her list holds both. Append each chore to her list. Assigning a new list throws the old chores away.' },
        { name: 'one person, one chore', stdin: ['Kim sweep', 'done'], expectStdout: "Kim ['sweep']", hidden: true, why: 'Even one chore is kept in a list, so it prints with square brackets. A new name needs an empty list before you can append.' },
        { name: 'names out of alphabetical order', stdin: ['Zoe mop', 'Abe dust', 'Zoe cook', 'done'], expectStdout: "Zoe ['mop', 'cook']\nAbe ['dust']", hidden: true, why: 'Print the names in the order they first appeared (here Zoe, then Abe), not sorted.' },
        { name: 'no one', stdin: ['done'], expectStdout: '', hidden: true, why: 'When the first line is "done" the dictionary stays empty, so nothing prints.' },
      ],
      rubric: [],
      hints: [
        'Each value in chores should be a list of that person\'s chores, not one chore.',
        'Split each line into the name and the chore.',
        'If the name is new, give it an empty list first. Then append the chore. After the loop, go through chores.items() and print each name with its list.',
      ],
      reference: py(CHORES_TOP, '    name, chore = line.split()', '    if name not in chores:', '        chores[name] = []', '    chores[name].append(chore)', '    line = input()', 'for name, jobs in chores.items():', '    print(name, jobs)'),
      wrong: [
        py(CHORES_TOP, '    name, chore = line.split()', '    chores[name] = [chore]', '    line = input()', 'for name, jobs in chores.items():', '    print(name, jobs)'),
        py(CHORES_TOP, '    name, chore = line.split()', '    chores[name].append(chore)', '    line = input()', 'for name, jobs in chores.items():', '    print(name, jobs)'),
        py(CHORES_TOP, '    name, chore = line.split()', '    chores[name] = chore', '    line = input()', 'for name, jobs in chores.items():', '    print(name, jobs)'),
        py(CHORES_TOP, '    name, chore = line.split()', '    if name not in chores:', '        chores[name] = []', '    chores[name].append(chore)', '    line = input()', 'for name in sorted(chores):', '    print(name, chores[name])'),
      ],
    },
    {
      id: 'dict-ne-do-more-2',
      subskill: 'nested',
      prompt:
        'You are checking prices at a few shops. Read lines like "milk 4" (an item, a space, then a price in whole dollars) until the line "done". Keep a list of prices for each item in the prices dictionary. Then, for each item, print the item, a space, and that item\'s lowest price, like "milk 3". Print the items in the order they first appeared. If the first line is "done", print nothing.',
      starter: 'prices = {}\nline = input()\nwhile line != "done":\n    # your code\n    line = input()\n',
      tests: [
        { name: 'two items', stdin: ['milk 4', 'rice 7', 'milk 3', 'done'], expectStdout: 'milk 3\nrice 7', why: 'Milk costs 4 at one shop and 3 at another, so its lowest price is 3. Keep every price in its list (append, don\'t replace).' },
        {
          name: 'lowest comes first',
          stdin: ['cake 9', 'rice 7', 'cake 10', 'done'],
          expectStdout: 'cake 9\nrice 7',
          hidden: true,
          why: 'Cake costs 9 then 10, so its lowest is 9. Keep both prices, and turn each price into an int, or "10" counts as lower than "9".',
        },
        { name: 'one item', stdin: ['soap 2', 'done'], expectStdout: 'soap 2', hidden: true, why: 'One item with one price prints that price. A new item needs an empty list before you can append.' },
        { name: 'items out of alphabetical order', stdin: ['tea 5', 'jam 6', 'tea 8', 'done'], expectStdout: 'tea 5\njam 6', hidden: true, why: 'Print the items in the order they first appeared (here tea, then jam), not sorted.' },
        { name: 'nothing', stdin: ['done'], expectStdout: '', hidden: true, why: 'When the first line is "done" the dictionary stays empty, so nothing prints.' },
      ],
      rubric: [],
      hints: [
        'Each value in prices should be a list of that item\'s prices, not one number.',
        'Split each line into the item and the price, and turn the price into an int, or "10" will count as lower than "9".',
        'If the item is new, give it an empty list first. Then append the price. After the loop, min() of a list gives its lowest number.',
      ],
      reference: py(PRICES_TOP, '    item, p = line.split()', '    if item not in prices:', '        prices[item] = []', '    prices[item].append(int(p))', '    line = input()', 'for item, nums in prices.items():', '    print(item, min(nums))'),
      wrong: [
        py(PRICES_TOP, '    item, p = line.split()', '    prices[item] = [int(p)]', '    line = input()', 'for item, nums in prices.items():', '    print(item, min(nums))'),
        py(PRICES_TOP, '    item, p = line.split()', '    if item not in prices:', '        prices[item] = []', '    prices[item].append(p)', '    line = input()', 'for item, nums in prices.items():', '    print(item, min(nums))'),
        py(PRICES_TOP, '    item, p = line.split()', '    if item not in prices:', '        prices[item] = []', '    prices[item].append(int(p))', '    line = input()', 'for item, nums in prices.items():', '    print(item, nums[0])'),
        py(PRICES_TOP, '    item, p = line.split()', '    prices[item].append(int(p))', '    line = input()', 'for item, nums in prices.items():', '    print(item, min(nums))'),
        py(PRICES_TOP, '    item, p = line.split()', '    if item not in prices:', '        prices[item] = []', '    prices[item].append(int(p))', '    line = input()', 'for item in sorted(prices):', '    print(item, min(prices[item]))'),
      ],
    },
  ],
};
