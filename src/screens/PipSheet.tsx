// Every look Pip has, on one page (open the app at /#pip). For checking the animation, not part of the course.
import { Pip, PipFace, type PipMood } from '../ui/Pip';

const MOODS: { mood: PipMood; when: string }[] = [
  { mood: 'idle', when: 'Resting: breathes, blinks' },
  { mood: 'wave', when: 'Hello: the first screen of a lesson' },
  { mood: 'talk', when: 'Explaining an idea' },
  { mood: 'think', when: 'A question is on screen' },
  { mood: 'cheer', when: 'Right answer, part finished' },
  { mood: 'oops', when: 'A miss: a wobble, never a frown' },
  { mood: 'sleep', when: 'You have been away' },
];

export function PipSheet() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-10 px-6 py-10">
      <div>
        <h1 className="font-voice text-3xl font-semibold tracking-[-0.02em]">Pip</h1>
        <p className="mt-1 text-ink-2">Five poses, seven moods. The face is drawn in code, so both eyes blink together.</p>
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
      <div className="flex flex-wrap items-end gap-6">
        {[40, 56, 76, 96].map((s) => (
          <div key={s} className="flex flex-col items-center gap-1">
            <Pip mood="idle" size={s} />
            <span className="text-xs text-ink-3">{s}px</span>
          </div>
        ))}
        <div className="flex flex-col items-center gap-1">
          <PipFace size={40} />
          <span className="text-xs text-ink-3">chat face</span>
        </div>
      </div>
    </main>
  );
}
