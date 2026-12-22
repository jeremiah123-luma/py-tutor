// One guessing game that grows with the course. Each whole version number adds what the last units taught, and uses
// nothing that hasn't been taught yet. tests/game.test.ts plays every version in real Python.
import type { ConceptId } from '../types';

export interface Version {
  n: number;
  units: ConceptId[];
  /** what the student can now do, in their words */
  name: string;
  /** what this version adds to the game */
  adds: string;
  code: string;
  files?: Record<string, string>;
}

export const VERSIONS: Version[] = [
  {
    n: 1,
    units: ['basics', 'strings-lists'],
    name: 'It asks, you answer',
    adds: 'One guess, and it knows your name.',
    code: `secret = 7
name = input("Your name: ")
guess = int(input("Guess from 1 to 10: "))
print(f"{name}, you said {guess}.")
print("Right?", guess == secret)
print("It was", secret)`,
  },
  {
    n: 2,
    units: ['branching', 'for-loops'],
    name: 'It thinks',
    adds: 'Five tries, a new number each game, and “higher” or “lower”.',
    code: `import random

secret = random.randint(1, 20)
name = input("Your name: ")
won = False
for turn in range(1, 6):
    if not won:
        guess = int(input(f"Guess {turn} of 5, 1 to 20: "))
        if guess == secret:
            won = True
            print(f"Got it in {turn}, {name}!")
        elif guess < secret:
            print("Higher.")
        else:
            print("Lower.")
if not won:
    print("Out of tries. It was", secret)`,
  },
  {
    n: 3,
    units: ['functions', 'str-methods'],
    name: 'It’s built from parts',
    adds: 'Tells you when you’re close, and typing a word doesn’t break it.',
    code: `import random

def hint(guess, secret):
    word = "Lower"
    if guess < secret:
        word = "Higher"
    if abs(guess - secret) <= 3:
        return word + ", and you're close!"
    return word + "."

def ask(turn):
    answer = input(f"Guess {turn} of 6, 1 to 50: ").strip()
    if answer.isdigit():
        return int(answer)
    print("That's not a number, so it counts as 0.")
    return 0

secret = random.randint(1, 50)
name = input("Your name: ").strip().title()
won = False
for turn in range(1, 7):
    if not won:
        guess = ask(turn)
        if guess == secret:
            won = True
            print(f"Got it in {turn}, {name}!")
        else:
            print(hint(guess, secret))
if not won:
    print("Out of tries. It was", secret)`,
  },
  {
    n: 4,
    units: ['while-loops', 'files'],
    name: 'It remembers',
    adds: 'Play until you get it. Your best score is saved in a file.',
    files: { 'best.txt': '99' },
    code: `import random

def hint(guess, secret):
    word = "Lower"
    if guess < secret:
        word = "Higher"
    if abs(guess - secret) <= 5:
        return word + ", and you're close!"
    return word + "."

def ask():
    answer = input("Guess from 1 to 100: ").strip()
    while not answer.isdigit():
        answer = input("A number, please: ").strip()
    return int(answer)

secret = random.randint(1, 100)
name = input("Your name: ").strip().title()
tries = 1
guess = ask()
while guess != secret:
    print(hint(guess, secret))
    guess = ask()
    tries += 1
print(f"Got it in {tries}, {name}!")

file = open("best.txt")
best = int(file.read())
file.close()
if tries < best:
    file = open("best.txt", "w")
    file.write(str(tries))
    file.close()
    print("That's a new best!")
else:
    print("Your best is still", best)`,
  },
  {
    n: 5,
    units: ['dictionaries', 'classes', 'exceptions'],
    name: 'It’s a real program',
    adds: 'A scoreboard for everyone who plays, and nothing you type can crash it.',
    code: `import random

class Game:
    """One round, and who is playing it."""
    def __init__(self, player, top=100):
        self.player = player
        self.secret = random.randint(1, top)
        self.tries = 0

    def check(self, guess):
        self.tries += 1
        if guess == self.secret:
            return "Got it!"
        if guess < self.secret:
            return "Higher."
        return "Lower."

def load_scores():
    scores = {}
    try:
        file = open("scores.txt")
        for line in file:
            name, tries = line.strip().split(",")
            scores[name] = int(tries)
        file.close()
    except FileNotFoundError:
        print("First game ever!")
    return scores

def save_scores(scores):
    file = open("scores.txt", "w")
    for name in scores:
        file.write(f"{name},{scores[name]}\\n")
    file.close()

scores = load_scores()
name = input("Your name: ").strip().title().replace(",", "")
game = Game(name)
answer = ""
while answer != "Got it!":
    try:
        answer = game.check(int(input("Guess from 1 to 100: ")))
        print(answer)
    except ValueError:
        print("Numbers only, that one's free.")

if name not in scores or game.tries < scores[name]:
    scores[name] = game.tries
save_scores(scores)
print("--- Fewest tries ---")
for player in scores:
    print(player, scores[player])`,
  },
];

/** The same secret every time a round is run again with one more answer: the line numbers don't move. */
export const seeded = (code: string, seed: number) => code.replace('import random\n', `import random; random.seed(${seed})\n`);
