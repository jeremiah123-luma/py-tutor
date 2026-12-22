// The last seven days as dots: done, saved by the weekly pass, or still open.
import { Check } from 'lucide-react';

export function Week({ week }: { week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[] }) {
  return (
    <ol className="flex gap-2" aria-label="The last seven days">
      {week.map((d) => (
        <li key={d.day} className="flex flex-col items-center gap-1">
          <span
            className={`grid size-7 place-items-center rounded-full border text-xs ${d.state === 'done' ? 'border-accent bg-accent text-paper' : d.state === 'frozen' ? 'border-tag-blue/60 text-tag-blue' : 'border-line-strong text-ink-3'}`}
            title={d.state === 'done' ? 'Done' : d.state === 'frozen' ? 'Missed, forgiven' : 'Not done'}
          >
            {d.state === 'done' ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : d.state === 'frozen' ? '❄' : ''}
            <span className="sr-only">{d.state === 'done' ? 'Done' : d.state === 'frozen' ? 'Missed, forgiven' : 'Not done'}</span>
          </span>
          <span className="text-xs text-ink-3">{d.letter}</span>
        </li>
      ))}
    </ol>
  );
}
