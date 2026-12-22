// Every look Pip has, on one page (open the app at /#pip). For checking the animation, not part of the course.
import { useState } from 'react';
import { Pip, PipFace, type PipMood } from '../ui/Pip';

const MOODS: { mood: PipMood; when: string }[] = [
  { mood: 'idle', when: 'Resting: breathes, blinks, flicks his tongue' },
  { mood: 'wave', when: 'Hello: the first screen of a lesson' },
  { mood: 'talk', when: 'Explaining an idea' },
  { mood: 'think', when: 'A question is on screen' },
  { mood: 'cheer', when: 'Right answer, part finished' },
  { mood: 'oops', when: 'A miss: a wobble, never a frown' },
  { mood: 'sleep', when: 'You have been away' },
];
const GROUNDS = [
  { name: 'Dark violet', color: '#191033', ink: '#fff' },
  { name: 'Bright purple', color: '#6d28d9', ink: '#fff' },
  { name: 'Pale pink', color: '#fdf2f8', ink: '#2a0a52' },
];

/** One Pip that stays put while his mood changes, to see the change itself. */
function MoodChanger() {
  const [mood, setMood] = useState<PipMood>('idle');
  return (
    <section className="flex flex-wrap items-center gap-6 rounded-2xl p-6" style={{ background: '#191033', color: '#fff' }} data-changer>
      <Pip mood={mood} size={240} />
      <div className="flex flex-wrap gap-2">
        {MOODS.map((m) => (
          <button key={m.mood} type="button" onClick={() => setMood(m.mood)} aria-pressed={mood === m.mood} className="rounded-xl border border-white/30 px-4 py-2 font-semibold capitalize aria-pressed:bg-white aria-pressed:text-black">
            {m.mood}
          </button>
        ))}
      </div>
    </section>
  );
}

export function PipSheet() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-10 px-6 py-10">
      <div>
        <h1 className="font-voice text-3xl font-semibold tracking-[-0.02em]">Pip</h1>
        <p className="mt-1 text-ink-2">Five poses, seven moods. The face is drawn in code, and both eyes always move together.</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4" role="list">
        {MOODS.map((m) => (
          <li key={m.mood} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-4 text-center" data-mood={m.mood}>
            <Pip mood={m.mood} size={168} />
            <p className="text-md font-semibold capitalize">{m.mood}</p>
            <p className="text-sm text-ink-2">{m.when}</p>
          </li>
        ))}
        <li className="bite-done flex flex-col items-center gap-2 rounded-2xl p-4 text-center">
          <Pip mood="cheer" size={168} />
          <p className="text-md font-semibold text-white">On the bright screen</p>
        </li>
      </ul>
      <MoodChanger />
      {/* the sizes the app really uses, on every ground he stands on */}
      {GROUNDS.map((g) => (
        <section key={g.name} className="flex flex-col gap-4 rounded-2xl p-6" style={{ background: g.color, color: g.ink }} data-ground={g.name}>
          <p className="text-sm font-semibold">{g.name}</p>
          {[190, 112, 76, 40].map((s) => (
            <div key={s} className="flex flex-wrap items-end gap-3">
              {MOODS.map((m) => (
                <Pip key={m.mood} mood={m.mood} size={s} />
              ))}
              <span className="text-xs">{s}px</span>
            </div>
          ))}
          <div className="flex items-center gap-4">
            {[22, 28, 40].map((s) => (
              <PipFace key={s} size={s} />
            ))}
            <span className="text-xs">chat face: 22, 28, 40px</span>
          </div>
        </section>
      ))}
      <section className="flex flex-wrap justify-center gap-4 rounded-2xl p-6" style={{ background: '#191033' }} data-ground="large">
        {MOODS.map((m) => (
          <Pip key={m.mood} mood={m.mood} size={400} />
        ))}
      </section>
    </main>
  );
}
