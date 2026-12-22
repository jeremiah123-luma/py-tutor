// The student's guessing game, at the version they have earned. It runs in real Python: every answer runs the program
// again from the top with the same secret, so what is on screen is always what Python printed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Code2 } from 'lucide-react';
import type { RunResult } from '../types';
import { seeded, VERSIONS } from './game';
import { Go, Moment, tint } from './parts';

export type RunCode = (code: string, answers: string[], files?: Record<string, string>) => Promise<RunResult>;

export function GameScreen({ n, run, files, onFiles, onBack }: { n: number; run: RunCode; /** what earlier games saved */ files?: Record<string, string>; onFiles?: (f: Record<string, string>) => void; onBack: () => void }) {
  const v = VERSIONS[n - 1]!;
  const [seed, setSeed] = useState(() => 1 + Math.floor(Math.random() * 9999));
  const [answers, setAnswers] = useState<string[]>([]);
  /** outs[k]: everything printed when it stopped to wait for answer k */
  const [outs, setOuts] = useState<string[]>([]);
  const [over, setOver] = useState<null | 'done' | string>(null);
  const [text, setText] = useState('');
  const [code, setCode] = useState(false);
  const from = useRef(files ?? v.files);
  const box = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const live = useRef({ run, onFiles });
  live.current = { run, onFiles };

  useEffect(() => {
    let on = true;
    void live.current.run(seeded(v.code, seed), answers, from.current).then((r) => {
      if (!on) return;
      setOuts((o) => [...o.slice(0, answers.length), r.stdout]);
      if (r.needsInput) return;
      setOver(r.error ? (r.error.friendly ?? `${r.error.type}: ${r.error.message}`) : 'done');
      if (!r.error && v.files === undefined ? Object.keys(r.files).length : !r.error) {
        from.current = { ...from.current, ...r.files };
        live.current.onFiles?.(from.current!);
      }
    });
    return () => void (on = false);
  }, [answers, seed, v]);

  const waiting = !over && outs.length > answers.length;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
    if (waiting) box.current?.focus({ preventScroll: true });
  }, [outs, waiting]);
  const again = useCallback(() => {
    setSeed((s) => s + 1), setAnswers([]), setOuts([]), setOver(null), setText('');
  }, []);
  const send = () => {
    if (!waiting) return;
    setAnswers((a) => [...a, text]);
    setText('');
  };
  return (
    <Moment label={`Your guessing game, version ${n}.0`}>
      <div className="mo-top">
        <button type="button" onClick={onBack} aria-label="Back" className="press">
          <ArrowLeft className="size-5" strokeWidth={2} aria-hidden="true" />
        </button>
        <span>Your game {n}.0</span>
        <button type="button" aria-pressed={code} onClick={() => setCode((c) => !c)} className="press">
          <Code2 className="size-5" strokeWidth={2} aria-hidden="true" />
          {code ? 'Hide code' : 'See code'}
        </button>
      </div>
      <div className="mo-card mo-term">
        {code ? (
          <pre className="mo-src" tabIndex={0} aria-label="The game’s code">
            {v.code.split('\n').map((l, i) => (
              <span key={i}>
                {tint(l)}
                {'\n'}
              </span>
            ))}
          </pre>
        ) : (
          <div ref={log} className="mo-log" role="log">
            <p className="mo-dim" aria-hidden="true">
              <b>›</b> python game.py
            </p>
            {outs.map((o, i) => (
              <span key={i}>
                {o.slice(i ? outs[i - 1]!.length : 0)}
                {i < answers.length && <b className="mo-typed">{`${answers[i]}\n`}</b>}
              </span>
            ))}
            {waiting && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <input ref={box} value={text} onChange={(e) => setText(e.target.value)} inputMode={answers.length ? 'numeric' : 'text'} aria-label="Type your answer" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={24} />
              </form>
            )}
            {over && over !== 'done' && <p className="mo-dim">{over}</p>}
          </div>
        )}
      </div>
      {over ? <Go key="again" label="Play again" run onClick={again} /> : <button type="button" onClick={send} disabled={!waiting || code} className="sun-go mo-go">Enter</button>}
    </Moment>
  );
}
