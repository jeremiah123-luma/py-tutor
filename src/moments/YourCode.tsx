// What the student wrote in this lesson, on its last screen: their code, and what it really prints.
import { useMemo, useState } from 'react';
import { ChevronRight, Play } from 'lucide-react';
import type { RunResult } from '../types';
import { snowMini } from './draw';
import { Stage, tint } from './parts';
import { SNOW } from './rules';
import './moments.css';

const SHOWN = 5;
export function YourCode({ code, run, label = 'You wrote this', all }: { code: string; run: () => Promise<RunResult>; label?: string; /** every line, not just the first few */ all?: boolean }) {
  const [out, setOut] = useState<string>();
  const [busy, setBusy] = useState(false);
  const lines = code.replace(/\s+$/, '').split('\n').filter((l, i, a) => l.trim() || (i && a[i - 1]!.trim()));
  const more = all ? 0 : lines.length - SHOWN;
  return (
    <div className="mo-yours">
      <div>
        <span>{label}</span>
        <button
          type="button"
          disabled={busy}
          aria-label={label === 'You wrote this' ? undefined : `Run: ${label}`}
          onClick={() => {
            setBusy(true);
            void run().then((r) => {
              setOut(r.stdout.trimEnd().split('\n').slice(0, 4).join('\n') || (r.error ? 'It’s waiting for something. Open the lesson to run it there.' : 'It ran, and it passed every test.'));
              setBusy(false);
            });
          }}
          className="press"
        >
          <Play className="size-3.5" fill="currentColor" strokeWidth={2} aria-hidden="true" />
          Run
        </button>
      </div>
      <pre>
        {lines.slice(0, more > 1 ? SHOWN : undefined).map((l, i) => (
          <span key={i}>
            {tint(l)}
            {'\n'}
          </span>
        ))}
        {more > 1 && <em>and {more} more lines</em>}
      </pre>
      <p role="status" className={out === undefined ? '' : 'on'}>
        {out}
      </p>
    </div>
  );
}

/** Snow days on the done screen: the piece this part added. Tapped, it opens the whole snow Pip. */
export function SnowRow({ n, added, onOpen }: { n: number; added: boolean; onOpen: () => void }) {
  const draw = useMemo(() => snowMini(n), [n]);
  return (
    <button type="button" onClick={onOpen} className="mo-snowrow press">
      <Stage draw={draw} w={64} h={64} />
      <span>
        <b>{n >= SNOW.length ? 'Your snow Pip is finished' : added ? `You added ${SNOW[n - 1]}` : 'Your snow Pip'}</b>
        {n} of {SNOW.length} pieces
      </span>
      <ChevronRight className="size-5" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
