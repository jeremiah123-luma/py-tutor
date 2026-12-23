// One short exam-style question (what does this print / pick one / find the bug). Used by the practice exam and by
// Quick check. Answers lock in once given; the right answer and why show straight after.
import { capsOff, checkShort, LEVELS } from '../loop/drill';
import { useMarks } from './marks';
import { Check, Star, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { emojiSrc, KIND_EMOJI, type Cheer } from './cheer';
import type { DrillQuestion } from '../types';
import { CodeEditor } from './CodeEditor';
import { FilePreview } from './FilePreview';
import { rich } from './SlideDeck';
import { Button } from './primitives';


export type ShortAnswer = { given: string | number; correct: boolean; skipped?: boolean };

export function QuestionCard({
  q,
  answered,
  onAnswer,
  cheer,
}: {
  q: DrillQuestion;
  answered?: ShortAnswer;
  onAnswer: (a: string | number) => void;
  /** Quick check and topic practice: a hype line for a right answer (and emoji on the labels). The exam passes none. */
  cheer?: Cheer;
}) {
  const reduce = useReducedMotion();
  const fun = cheer !== undefined;
  const [text, setText] = useState('');
  const locked = !!answered;
  const marks = useMarks();
  const starred = !!marks?.starred(q.id);
  const verdictBox = useRef<HTMLDivElement>(null);
  // the choices switch off once one is picked: carry on from the result, not from the top of the page
  const wasOpen = useRef(!answered);
  useEffect(() => {
    if (answered && wasOpen.current && (!document.activeElement || document.activeElement === document.body || (document.activeElement as HTMLButtonElement).disabled)) verdictBox.current?.focus({ preventScroll: true });
    wasOpen.current = !answered;
  }, [answered]);
  const answer = useCallback(
    (given: string | number) => {
      marks?.answered(q.id, checkShort(q, given));
      onAnswer(given);
    },
    [marks, q, onAnswer],
  );
  // Enter always makes a new line, so he can type freely. The button locks the answer in, and so does Ctrl/⌘+Enter.
  const oneLine = q.kind === 'predict' && !String(q.answer).includes('\n');
  // Number keys pick a choice, so a question can be answered without reaching for the mouse.
  useEffect(() => {
    if (locked || q.kind === 'predict' || !q.choices) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) return;
      const k = Number(e.key) - 1;
      if (Number.isInteger(k) && k >= 0 && k < q.choices!.length) {
        e.preventDefault();
        answer(k);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, q, answer]);
  const kindLabel = useMemo(
    () => ({ predict: 'What does this print?', choice: 'Pick one', 'spot-bug': 'Find the bug' })[q.kind],
    [q.kind],
  );
  return (
    <div className="flex flex-col gap-5">
      <p className="flex flex-wrap items-center gap-2">
        {q.level && <LevelChip level={q.level} />}
        <span className="glass-dark inline-flex items-center rounded-full px-3 py-1 text-sm text-tag-violet">
          {kindLabel}
          {fun && <span className="ml-1.5" aria-hidden="true">{KIND_EMOJI[q.kind]}</span>}
        </span>
        {marks && (
          <button
            type="button"
            onClick={() => marks.toggle(q.id)}
            aria-pressed={starred}
            aria-label={starred ? 'Take the star off this question' : 'Star this question to review later'}
            title={starred ? 'Starred: it’s in Review on Home' : 'Star it to review later'}
            className={`press ml-auto grid size-9 place-items-center rounded-full border ${starred ? 'border-[#facc15]/50 text-[#facc15]' : 'border-line-strong text-ink-3 hover:text-ink'}`}
          >
            <Star className="size-4" strokeWidth={1.75} fill={starred ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </p>
      {q.prompt.trim() !== kindLabel ? <h2 className="font-voice text-lg leading-snug xl:text-xl">{q.prompt}</h2> : <h2 className="sr-only">{kindLabel}</h2>}
      <FilePreview files={q.files} caption="The file it reads:" ends />
      {q.code && (
        <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
          <CodeEditor value={q.code} readOnly label="Question code" minHeight="0" />
        </div>
      )}
      {q.kind === 'predict' ? (
        <div className="flex flex-col gap-3">
          <label htmlFor={`a-${q.id}`} className="text-sm text-ink-2">
            Type exactly what it prints
          </label>
          <textarea
            id={`a-${q.id}`}
            value={locked ? String(answered!.given) : text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || !text.trim()) return;
              if (e.metaKey || e.ctrlKey) {
                e.preventDefault();
                answer(text);
              }
            }}
            // straight to typing on a laptop; on a phone this would throw the keyboard up over the question
            autoFocus={typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches}
            disabled={locked}
            rows={oneLine ? 2 : 3}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="w-full rounded-lg border border-line-strong bg-surface p-3 font-code text-sm focus-visible:outline-2 focus-visible:outline-accent"
          />
          {!locked && (
            <div>
              <Button variant="primary" onClick={() => answer(text)} disabled={!text.trim()} title={typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? 'Lock in (⌘ Enter)' : 'Lock in (Ctrl Enter)'}>
                Lock in answer
              </Button>
            </div>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2" role="list">
          {q.choices!.map((c, k) => {
            const picked = answered?.given === k;
            const right = Number(q.answer) === k;
            const tone = !locked
              ? 'border-line-strong hover:border-ink-3'
              : right
                ? 'border-ok bg-nail-bg'
                : picked
                  ? 'border-err bg-err-bg'
                  : 'border-line opacity-70';
            return (
              <li key={k}>
                <button
                  disabled={locked}
                  onClick={() => answer(k)}
                  className={`press flex w-full items-center rounded-lg border px-4 py-3 text-left text-[0.9375rem] xl:px-5 xl:py-3.5 xl:text-base ${tone}`}
                >
                  <span className="tnum mr-3 inline-grid size-6 place-items-center rounded-md border border-line-strong text-xs text-ink-3 max-md:hidden" aria-hidden="true">
                    {k + 1}
                  </span>
                  <span className="min-w-0 flex-1">{c}</span>
                  {locked && right && <Check className="ml-3 size-4 shrink-0 text-ok" strokeWidth={2.5} aria-label={picked ? 'your answer, right' : 'the right answer'} />}
                  {locked && picked && !right && <X className="ml-3 size-4 shrink-0 text-err" strokeWidth={2.5} aria-label="your answer, not right" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {answered && (
        <div className={`relative rounded-lg px-4 py-3 outline-none ${answered.correct ? 'bg-nail-bg' : 'bg-fix-bg'} ${answered.correct && cheer ? 'pr-20' : ''}`} role="status" ref={verdictBox} tabIndex={-1} data-correct={answered.correct ? 'true' : 'false'}>
          {answered.correct && cheer ? (
            <>
              <p className="text-md font-semibold tracking-[-0.01em] text-ok">
                {cheer.text}
                {reduce && <span className="ml-1.5">{cheer.char}</span>}
              </p>
              {!reduce && (
                // the emoji pops in with a little spin, then keeps playing its own animation. The wrapper centres it:
                // motion writes its own transform on the img, which would drop a translate set there.
                <span className="pointer-events-none absolute inset-y-0 right-5 grid place-items-center" aria-hidden="true">
                  <motion.img
                    src={emojiSrc(cheer.emoji)}
                    alt=""
                    draggable={false}
                    className="size-14 select-none"
                    initial={{ scale: 0.4, rotate: -18, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', duration: 0.5, bounce: 0.45 }}
                  />
                </span>
              )}
            </>
          ) : (
            <p className="text-[0.9375rem] font-medium">
              {answered.correct
                ? 'Right.'
                : answered.skipped
                  ? q.kind === 'predict'
                    ? `Skipped${fun ? ' 👀' : '.'} It prints:`
                    : `Skipped${fun ? ' 👀' : '.'} The answer is marked above.`
                  : q.kind === 'predict'
                    ? `Not quite${fun ? ' 😅' : '.'} It prints:`
                    : `Not quite${fun ? ' 😅' : '.'}`}
              {!answered.correct && q.kind !== 'predict' && <span className="sr-only"> The answer is {q.choices?.[Number(q.answer)]}. </span>}
            </p>
          )}
          {!answered.correct && q.kind === 'predict' && (
            <pre className="mt-1.5 rounded-md bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed whitespace-pre-wrap">{String(q.answer)}</pre>
          )}
          {!answered.correct && !answered.skipped && q.kind === 'predict' && (() => {
            const off = whatDiffered(String(answered.given), String(q.answer));
            return off.length ? (
              <p className="mt-2 text-[0.9375rem]">
                Where yours was different:{' '}
                {off.map((d, k) => (
                  <span key={k}>
                    {k > 0 && ', '}
                    you typed <code className="rounded bg-code-bg px-1 py-0.5 font-code text-[13px] whitespace-pre-wrap">{d.got}</code>, it prints <code className="rounded bg-code-bg px-1 py-0.5 font-code text-[13px] whitespace-pre-wrap">{d.want}</code>
                    {d.spaces && ' (only the spaces are off)'}
                  </span>
                ))}
                .
              </p>
            ) : null;
          })()}
          {answered.correct && capsOff(q, answered.given) && (
            <p className="mt-1.5 text-[0.9375rem]">
              Watch the capital letters, though. It prints exactly <code className="rounded bg-code-bg px-1 py-0.5 font-code text-[13px] whitespace-pre-wrap">{String(q.answer)}</code>, and Python treats capitals and small letters as different.
            </p>
          )}
          <div className="mt-1 text-[0.9375rem] text-ink-2">{rich(q.explain)}</div>
        </div>
      )}
    </div>
  );
}

/**
 * For a wrong "what does this print" answer that is close: the words that differ, in order. Only when both have
 * the same lines and the same number of words on each (otherwise the full output above says it better).
 */
export function whatDiffered(given: string, answer: string): { got: string; want: string; spaces?: boolean }[] {
  const lines = (s: string) => s.replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '').split('\n');
  const a = lines(given), b = lines(answer);
  if (a.length !== b.length) return [];
  const out: { got: string; want: string; spaces?: boolean }[] = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i].trim().split(/\s+/), y = b[i].trim().split(/\s+/);
    // the same characters with different spaces: show the whole line, since that is all that is off
    const same = (s: string) => s.replace(/"/g, "'");
    if (same(a[i]) !== same(b[i]) && same(a[i]).replace(/\s/g, '') === same(b[i]).replace(/\s/g, '')) {
      out.push({ got: a[i], want: b[i], spaces: true });
      continue;
    }
    if (x.length !== y.length) return [];
    for (let k = 0; k < x.length; k++) if (x[k] !== y[k] && x[k].replace(/"/g, "'") !== y[k].replace(/"/g, "'")) out.push({ got: x[k], want: y[k] });
  }
  return out.length <= 4 ? out : [];
}

/** "Level 2 · Core": how hard a practice-exam question is. Steps fill in like a little staircase. */
export function LevelChip({ level, small = false }: { level: 1 | 2 | 3; small?: boolean }) {
  const name = LEVELS[level - 1].name;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface-2 text-ink-2 ${small ? 'h-6 px-2 text-xs' : 'px-3 py-1 text-sm'}`}
      role="img"
      aria-label={`Level ${level} of 3: ${name}`}
    >
      <span className="flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`w-[3px] rounded-[1px] ${n <= level ? 'bg-accent' : 'bg-line-strong'}`} style={{ height: 3 + n * 3 }} />
        ))}
      </span>
      <span aria-hidden="true">
        {small ? `Level ${level}` : `Level ${level} · ${name}`}
      </span>
    </span>
  );
}
