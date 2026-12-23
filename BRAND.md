# py-tutor brand identity

## What it is
py-tutor is a Python tutor for people learning to write code, with extra depth on dictionaries, file I/O, and classes. It puts the lesson, the editor, the tests, and the tutor on one screen, and the tutor coaches without ever writing your code.

**The line:** No more three tabs and two apps just to learn Python.

### The problem it solves
Learning Python usually means a textbook in one tab, videos in another, a chatbot in a third, and an editor on the side. Every switch costs you your place. The chatbot is the worst of it: it hands over the answer, you learn nothing, and the skill never becomes yours.

### Why it's better
| The usual way | py-tutor |
|---|---|
| Three tabs and two apps | One screen: read it, run it, write it |
| A chatbot writes the code | The tutor points at the line to fix and asks the right question. You write every line. |
| Paste into an IDE to see if it works | Check my code runs real tests in the browser, free, as often as you want |
| Guess what the program is doing | Visualize steps through any program and shows every variable and object |
| Read about it | Write it in every lesson, plus a timed 18-question practice test |

## Voice
Talk like a classmate who already gets it, not like a textbook or a startup.
- **Short and concrete.** Name the thing: "three tabs and two apps", "Check my code".
- **Plain words.** "Your code", "the line to fix", "free". No "leverage", "seamless", "empower", "unlock".
- **A little attitude is fine.** "Chatbots hand you the answer. That's the problem."
- **Honest about limits.** It never says it writes code, never promises a grade.
- **Every control names its action.** "Run", "Check my code", "Next line", "Ask the tutor about this". Errors say what went wrong and the way out.

Messaging, in order of weight:
1. No more three tabs and two apps just to learn Python.
2. It coaches. You code.
3. Check your code. Free, every time.
4. Watch your code think.
6. Learn it by writing it.

### From one student to another
py-tutor is made by a student for students, so it talks like one. Hype a win, keep a miss light, never lecture.

**Lines we use**
- What's new banner: "PY-TUTOR GOT UPDATES BABBYYYY 🤔". The What's new window title: "What's new 🤔".
- A right answer in Quick check or topic practice: "Perfect!", "Awesome sauce!!!", "First try, ur tuff", "Big brain move", "Too easy", "Locked in".
- A streak: "3 in a row, you're on fire", and from 5: "5 in a row. Unreal". Right on the second look: "There it is. Got it this time".
- A perfect score: "Perfect score! It shows as a check on Home 🎉". One miss: "So close 😮‍💨". More misses: "Worth another pass 💪".
- A miss: "Not quite 😅". A skip: "Skipped 👀".
- After feedback is sent: "Sent. Thank you. We're working on it as soon as possible."
- A near miss on Check my code says exactly what's off in plain words ("your output is just missing an apostrophe"), never a lecture about the wrong thing.

The practice test stays plain ("Right.", "Not quite."): it is a test.
Bug fixes are never listed one by one in What's new: one line says "we fixed bugs".

**Our emoji**

| Emoji | Where |
|---|---|
| 🤔 | What's new (title and banner) |
| 🫪 | Something broke (Feedback), and "Send this to us" when the tutor offers the form |
| 💡 💬 | Feedback: An idea, Something else |
| 🎯 🥳 💪 🧠 😎 🚀 | Right answers in Quick check (animated, from public/cheer) |
| 🔥 🤯 | Streaks of 3+ and 5+ (animated) |
| 🙌 | Right on the second look, perfect retry (animated) |
| 🏆 🎉 | Perfect score (trophy animated) |
| 😮‍💨 😅 👀 | So close, not quite, skipped |
| 👀 👆 🐛 | Quick check labels: What does this print?, Pick one, Find the bug |

Animated emoji are Noto Emoji animations by Google (CC BY 4.0), saved small in `public/cheer` (credit in `CREDITS.txt` there). With reduced motion they show as plain emoji. Emoji sit at the end of a line, one per line, never in the middle of a sentence.

## Name and mark
- The name is always lowercase with a hyphen: **py-tutor**.
- The mark is a `>_` prompt in Geist Mono Bold on a rounded square filled with the aurora (violet base, periwinkle top-left, pink bottom-right). Radius 8 at 28 px.
- Wordmark: Geist Bold, tracking -0.04em, next to the mark. Below 420 px only the mark shows.

## Colour
One theme: a dark studio. Near-black surfaces, white primary actions, a violet accent, and a pastel aurora wherever the product introduces itself.

| Token | Value | Use |
|---|---|---|
| `--paper` | #111111 | page |
| `--surface` / `--surface-2` | #1A1A1A / #222222 | panels, inputs |
| `--ink` / `--ink-2` / `--ink-3` | #F5F5F5 / #A8A8A8 / #8C8C8C | text, secondary, meta |
| `--line` / `--line-strong` | #262626 / #363636 | hairlines |
| `--accent` | #A78BFA | focus rings, current state, links on hover |
| `--ok` | #4ADE80 | passed tests, "what you nailed" |
| `--fix` | #FBBF24 | "what to fix" |
| `--err` | #F87171 | errors |

**Aurora** (heroes only): blobs of #A5B4FC, #C4B5FD, #F9A8D4, #A78BFA, #FBCFE8, #93C5FD that drift and shift hue on a #F4E8F7 to #F7DCEE base, with grain and a halftone ramp into the dark page. Dark text sits on it.

**Intro grounds** are that same aurora, night while the logo lands and pale once we're through the glass, drawn with the film.

## Type
Geist does everything. One family keeps it ours.

| Role | Face | Use |
|---|---|---|
| UI and display | Geist Variable | everything, including the intro's headlines (700, tracking -0.05em) |
| Code | Geist Mono Variable | code, program input and output, the `>_` mark, topic cards |

- UI scale (rem): 0.75 / 0.875 / 1 / 1.1875 / 1.4375 / 1.75 / 2.125 / 2.5. Headings tighten to -0.035em or more.
- Body measure stays under 68ch. Numbers use tabular figures.

## Motion
- Ease: `cubic-bezier(0.16, 1, 0.3, 1)` (exponential out). Never ease-in.
- 160 ms for control states, 240 ms for panels and steps, 450 ms for screen changes.
- Buttons press to `scale(0.97)`.
- `prefers-reduced-motion` removes every movement below; state is still clear from words and colour.

### Signature 1: the distortion wave
The "it worked" moment. Inspired by Jakub Antalik's Distortion Waves; built from scratch as a WebGL shader (`src/ui/wave.ts`).
- A ring of light leaves the exact point you tapped and grows to the far corner with an ease-out.
- Its edge wobbles with angular noise, splits into colour (red leads, blue trails), and carries small sparkles.
- When it reaches the panel's edges they light up, then everything fades by the end. About 1.1 s.
- The panel leans toward the tap (up to 3°, less on wide panels), blurs for a beat as the ring passes, and settles.
- Drawn on a canvas over the element with `mix-blend-mode: screen` on dark surfaces and normal blending on light ones. No WebGL means a CSS edge glow instead.

Tones:
| Tone | Colour | When |
|---|---|---|
| success | green | a passing Check my code |
| iridescent | violet → pink → lilac → sky | mastering a skill, handing in the practice test |

It plays only on a real success or a deliberate tap. Never on load, never on a timer, never on a failure.

**Page transitions.** Every screen change opens out of the point that was tapped: the new screen reveals in a circle (clip-path, 0.5 s ease-out) over the old one, which stays pinned exactly where it was until it's covered, so there's never a blank or doubled frame. The new page's main heading lands with a small pink and sky colour split that settles. No wave on everyday page changes; it's kept for real moments. Built light for phones (`src/ui/pageTransition.ts`, `src/ui/Reveal.tsx`). Reduced motion swaps instantly.

### Signature 2: the intro
About 14 seconds, with music. The picture is drawn live on a canvas at the screen's own size (`src/intro/film.ts`); only the computer is filmed (Blender, `scripts/intro/scene.py`, one wide shot and one tall one), and `src/intro/shot.ts` lays the live picture on its glass.

1. **The desk.** A beige computer on a desk on a salt flat at dusk. The tube wakes, `python` runs, and `import py_tutor` types itself, a key at a time.
2. **The logo.** Enter: the arrows close into one, the underscore jumps out of the name, and they land as the chrome mark beside "py-tutor". Pip's head pops up in the bottom corner of the screen and laughs. He is only ever inside the screen.
3. **Through the glass.** The wordmark becomes the title of the app's own window, and one tiny program goes through the whole loop: "Guess first." / "Then write it yourself." / "Pip gives hints, not answers." / "You make it pass."
4. **The path.** The finished lesson shrinks into a stone, the camera climbs, the chest opens: "74 short lessons, one path." A circle opens onto the real page underneath.

Every big moment lands on a beat (120 a minute): the times are `AT` in `film.ts`, and the sound is cut to the same list, so change them together. When the code breaks, the music goes under water until the fix.

Skip and Sound are there from the first moment. The first tap (or key) only starts the sound, which joins at the right place; after that a tap or Space pauses, and the arrow keys step between scenes. Where motion is turned down it doesn't play by itself, only from "Watch the short intro". If the filmed shot can't load, the terminal fills the screen instead. Plays on a first visit and once for accounts that haven't seen it.

### Interface sounds
One Sound setting (on by default; the intro's button or "Sounds" in the profile menu) covers everything. Synthesized with Web Audio (`src/ui/sfx.ts`), soft and short:
- Tutorial: a two-note chime when it opens, a light tick per step (lower going back), a rising chord on Done, a falling pair on Skip.
- The tutor: a soft rising blip when you send a question, a gentle pop when the answer lands.
They follow the iPhone silent switch, like the phone's own UI sounds (only the intro's music plays through it).

### Supporting motion
- The highlighter sweep: the active code line fills left to right (420 ms).
- Headlines rise in word by word with a blur clearing.
- The glow ring: a slow conic gradient around the sign-in card and the ask box, brighter on focus.

## Pip
Pip is the snake who coaches: plain purple, dark outline, pale belly, sitting in his coil. `scripts/art/pip.py` draws every pose into `public/pip`, and `src/ui/Pip.tsx` shows them.
- **One feeling, one pose.** The whole body changes, not only the face: hello, cheer, think, oops, love, music, proud, sad, sleep, code, win, look.
- **Always friendly.** Never angry eyes or slanted brows. A miss gets a sheepish peek over his coil, never a telling-off.
- **Both eyes blink together, the same way.** With reduced motion on, he holds still.
- **One Pip per screen, and only for a moment:** meeting someone, a first guess, a second look at a miss, a run of right answers, a finished part, an empty chat. On the path he stands once per unit, in grey until they get there.
- **Rewards happen because of code.** In a big moment (`src/moments`) one short line of Python is on the screen, the student runs it, and that is what lights the flame or opens the chest. At most one of these after a part, on the pastel background with black cards and buttons.
- **Outfits mean something.** Each is earned by a unit and fits what it teaches (a chef hat for functions, since a function is a recipe). Nothing is for sale.
- **From above on the path,** acting out the unit, with three stars under him: half, all, and every Quick check perfect.
- **Small places have their own picture** (`src/pip/spots.ts`, shown with `PipSpot`), and what he is doing says what the screen is for:
  | Picture | Where |
  |---|---|
  | A bulb comes on | Part 1 of a lesson is done |
  | Three stars over his head | A perfect Quick check |
  | Typing so fast it sparks | Your code passed in the whole lesson |
  | Name tag that fills in as you type | Pip asks your name |
  | Holding up a big key | Your recovery code |
  | Searching with a torch | Forgot your password |
  | Alarm clock on his head | Daily reminder |
  | High five with a friend | A friend's invitation |
  | Paper plane | Feedback sent |
  | Asleep by an empty battery | The day's AI help is used up |
  | Two plugs that don't meet | The server can't be reached when the app opens |
  | Magnifying glass | The visualizer, before it runs |
  | Diploma | Practice test, 80% or more |
  | Hopping on a big retry key | A score with something left to fix |
  | The last block on a tower | An extra set, all right |
- **Not** at the top of Home, in menus, on buttons, or on every question. In a chat it is only his face, small and still.

## Texture
- **Halftone:** dots cut out of the aurora gradient, drifting a few pixels with the cursor. Used as a ramp under heroes and a corner patch on topic cards.
- **Grain:** fractal noise at 16% soft-light over every gradient so it never bands.
- **Glass:** only for the small pills on the hero.

## Rules
1. Colour means something: green is passing, amber is "fix this", red is an error, violet is focus and current state. Decoration lives only in the aurora, the intro, and the wave.
2. Lists are rows split by hairlines, not boxes.
3. Lucide icons only, stroke 1.75 to 2. No emoji.
4. Every interactive element has hover, focus-visible (2 px accent ring, 2 px offset), active, and disabled states. Touch targets are at least 44 px.
5. Progress is always visible and always quiet: small text and a 2 px line.
6. Solutions are never shown. There is no "show answer" control anywhere.
