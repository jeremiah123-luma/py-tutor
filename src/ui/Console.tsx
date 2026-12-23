import { FilePreview } from './FilePreview';
import { whatDiffered } from './QuestionCard';
import { useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import type { GradeResult, RunResult } from '../types';

/** Makes spaces and newlines visible so "expected vs got" differences are obvious. */
function Visible({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let i = 0;
  const lines = text.split('\n');
  for (const line of lines) {
    // only a blank line needs a mark: every other line break can be seen
    if (i > 0) parts.push(lines[i - 1] === '' ? <span key={`n${i}`} className="text-ink-3" aria-label="blank line">↵{'\n'}</span> : '\n');
    line.split(/( )/).forEach((seg, j) =>
      parts.push(
        seg === ' ' ? (
          <span key={`${i}-${j}`} className="text-ink-3" aria-label="space">·</span>
        ) : (
          <span key={`${i}-${j}`}>{seg}</span>
        ),
      ),
    );
    i++;
  }
  return <>{parts}</>;
}

export function TestResults({ grade, outdated }: { grade: GradeResult; /** the code changed since this check */ outdated?: boolean }) {
  const passed = grade.results.filter((r) => r.passed).length;
  // code that can't run stops every test the same way: say it once
  const failing = grade.results.filter((r) => !r.passed);
  const stopped = failing.length > 1 && failing[0].error && !failing[0].checkFailed && failing.every((r) => r.error === failing[0].error) ? failing[0] : null;
  return (
    <div className="flex flex-col gap-3">
      {outdated && (
        <p role="status" className="rounded-lg border border-line-strong bg-surface-2 px-3 py-2 text-sm text-ink-2">
          You changed your code since this check, so these results are for the old version. Press <span className="font-medium text-ink">Check my code</span> to test what’s there now.
        </p>
      )}
      <div className={`flex flex-col gap-3 transition-opacity duration-200 ${outdated ? 'opacity-45' : ''}`}>
      <p className="text-sm text-ink-2">
        <span className={`font-medium ${grade.passed ? 'text-ok' : 'text-ink'}`}>
          {passed} of {grade.results.length} tests pass
        </span>
        {grade.passed ? ' · nice work' : ''}
      </p>
      {grade.bannedUsed.length > 0 && (
        <p className="rounded-lg bg-fix-bg px-3 py-2 text-sm text-fix">
          This uses {grade.bannedUsed.join(', ')}, which this lesson hasn’t taught yet, so let’s
          solve it without that.
        </p>
      )}
      {stopped && (
        <div className="rounded-lg bg-surface-2 px-3 py-2.5">
          {stopped.friendly && <p className="mb-2 text-[0.9375rem] leading-relaxed text-ink">{stopped.friendly}</p>}
          <p className="font-code text-[13px] break-words text-err">{stopped.error}</p>
          <p className="mt-1 text-sm text-ink-2">Python stopped here, so {failing.length === grade.results.length ? 'no test could finish' : 'these tests couldn’t finish'}. Fix this one thing first.</p>
        </div>
      )}
      <ul className="flex flex-col divide-y divide-line">
        {grade.results.map((r) => (
          <li key={r.name} className="py-2.5 first:pt-0">
            <div className="flex items-center gap-2 text-sm">
              {r.passed ? (
                <CircleCheck className="size-4 shrink-0 text-ok" strokeWidth={1.75} aria-label="passed" />
              ) : (
                <CircleX className="size-4 shrink-0 text-err" strokeWidth={1.75} aria-label="failed" />
              )}
              <span className={r.passed ? 'text-ink-2' : 'font-medium text-ink'}>{r.name}</span>
            </div>
            {!r.passed && !stopped && (r.expected != null || r.got != null) && (
              <div className="mt-2 grid gap-2 pl-6 @lg:grid-cols-2">
                {(
                  [
                    [r.file ? `${r.file} should contain` : 'Expected', r.expected ?? ''],
                    [r.file ? `${r.file} contains` : 'Your output', r.got ?? ''],
                  ] as const
                ).map(([label, text]) => (
                  <div key={label} className="min-w-0">
                    <p className="mb-1 text-xs text-ink-3">{label}</p>
                    <pre className="rounded-md bg-surface-2 px-2.5 py-2 font-code text-[13px] leading-relaxed break-words whitespace-pre-wrap">
                      {text ? <Visible text={text} /> : <span className="font-ui text-ink-3">{label === 'Your output' ? 'Nothing printed' : r.file && label.endsWith('contains') ? 'Empty' : '—'}</span>}
                    </pre>
                  </div>
                ))}
              </div>
            )}
            {!r.passed && !stopped && r.expected && r.got && (() => {
              // point at the exact words that differ, so "it prints the same thing" is easy to check
              const off = whatDiffered(r.got, r.expected);
              return off.length ? (
                <p className="mt-2 pl-6 text-sm text-ink-2">
                  Where yours is different:{' '}
                  {off.map((d, k) => (
                    <span key={k}>
                      {k > 0 && ', '}
                      yours has <code className="rounded bg-code-bg px-1 py-0.5 font-code text-[13px] text-ink">{d.got}</code>, the test wants{' '}
                      <code className="rounded bg-code-bg px-1 py-0.5 font-code text-[13px] text-ink">{d.want}</code>
                    </span>
                  ))}
                </p>
              ) : null;
            })()}
            {r.friendly && !stopped && <p className="mt-1.5 pl-6 text-sm text-ink">{r.friendly}</p>}
            {r.error && !stopped && (
              <p className={`mt-1.5 pl-6 text-[13px] break-words ${r.checkFailed ? 'font-ui text-fix' : 'font-code text-err'}`}>{r.error}</p>
            )}
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}

export interface ConsoleProps {
  run?: RunResult;
  grade?: GradeResult;
  /** The code was edited after `grade` was made. */
  gradeOutdated?: boolean;
  programInput: string;
  onProgramInputChange: (v: string) => void;
  running?: boolean;
  /** The program input box only matters when he is writing code that calls input(). */
  showInput?: boolean;
  /** The program stopped at an input(): he typed the value here, so run again with it. */
  onAnswerInput?: (line: string) => void;
}

/** What the program printed, one line at a time, the way a terminal fills. The text itself is unchanged. */
const HEAD = 300, TAIL = 100;
function Printed({ text }: { text: string }) {
  let lines = text.split(/(?<=\n)/);
  // tens of thousands of lines would freeze the page: the start and the end are what anyone reads
  if (lines.length > HEAD + TAIL + 50) lines = [...lines.slice(0, HEAD), `… ${(lines.length - HEAD - TAIL).toLocaleString('en-US')} more lines …\n`, ...lines.slice(-TAIL)];
  lines = lines.map((l) => (l.length > 5000 ? `${l.slice(0, 5000)}… (${(l.length - 5000).toLocaleString('en-US')} more characters)${l.endsWith('\n') ? '\n' : ''}` : l));
  return (
    <>
      {lines.map((l, i) => (
        // only the first dozen are staggered, so a long loop never makes anyone wait
        <span key={i} className="console-line" style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}>{l}</span>
      ))}
    </>
  );
}

/** Where a waiting input() reads from: a line to type on, right after whatever the program printed. */
function InputLine({ onAnswer }: { onAnswer: (line: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form
      className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"
      onSubmit={(e) => {
        e.preventDefault();
        onAnswer(v);
      }}
    >
      <span className="font-code text-accent" aria-hidden="true">›</span>
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        aria-label="Type what the program should read"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="min-w-[8rem] flex-1 rounded-md border border-accent/60 bg-code-bg px-2 py-1 font-code text-[13.5px] focus-visible:border-accent"
      />
      <button type="submit" className="press rounded-md border border-line bg-surface-2 px-2.5 py-1 font-ui text-sm font-medium text-ink hover:border-accent">
        Enter
      </button>
      <span className="basis-full font-ui text-sm text-ink-2">Your program is waiting at input(). Type a value and press Enter.</span>
    </form>
  );
}

export function Console({ run, grade, gradeOutdated, programInput, onProgramInputChange, running, showInput = true, onAnswerInput }: ConsoleProps) {
  const [tab, setTab] = useState<'output' | 'tests'>(grade ? 'tests' : 'output');
  const activeTab = grade ? tab : 'output';
  // Run shows what it printed, Check shows the tests, whichever tab was open before
  const was = useRef({ run, grade });
  useEffect(() => {
    if (grade && grade !== was.current.grade) setTab('tests');
    else if (run && run !== was.current.run) setTab('output');
    was.current = { run, grade };
  }, [run, grade]);
  const waiting = !!run?.needsInput && !!onAnswerInput;
  return (
    <section aria-label="Console" className="@container flex min-h-0 flex-1 flex-col">
      <p role="status" className="sr-only">
        {running ? '' : run ? [run.stdout.trim() ? `It printed: ${run.stdout.trim().slice(0, 600)}` : run.error || run.timedOut ? '' : 'It ran and printed nothing.', run.timedOut ? 'It ran for over 3 seconds, so it was stopped.' : waiting ? 'Your program is waiting for you to type something.' : run.error ? `It stopped${run.error.line ? ` on line ${run.error.line}` : ''}. ${run.error.friendly ?? run.error.message}` : ''].filter(Boolean).join(' ') : ''}
      </p>
      <div role="tablist" className="flex items-center gap-1 border-b border-line px-3">
        {(
          [
            ['output', 'Output'],
            ['tests', 'Tests'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={activeTab === id}
            disabled={id === 'tests' && !grade}
            onClick={() => setTab(id)}
            className={`press -mb-px border-b-2 px-2.5 py-2.5 text-sm font-medium ${
              activeTab === id ? 'border-ink text-ink' : 'border-transparent text-ink-3 hover:text-ink-2 disabled:hover:text-ink-3'
            }`}
          >
            {label}
          </button>
        ))}
        {run && !running && activeTab === 'output' && (
          <span
            key={`${run.ms}-${run.stdout.length}`}
            className={`console-chip tnum ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              run.error && !waiting ? 'bg-fix-bg text-err' : waiting ? 'bg-surface-2 text-accent' : 'bg-nail-bg text-ok'
            }`}
          >
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {waiting ? 'waiting for you' : run.error || run.timedOut ? 'stopped' : `ran in ${run.ms} ms`}
          </span>
        )}
      </div>
      <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0 ${showInput ? 'auto-rows-max overflow-y-auto @2xl:auto-rows-auto @2xl:grid-cols-[minmax(0,1fr)_14rem] @2xl:overflow-visible' : ''}`}>
        <div className="min-h-[7rem] min-w-0 overflow-auto p-3" role="tabpanel">
          {activeTab === 'tests' && grade ? (
            <TestResults grade={grade} outdated={gradeOutdated} />
          ) : running ? (
            <p className="flex items-center gap-2 font-code text-sm text-ink-2">
              <span className="console-dots" aria-hidden="true"><i /><i /><i /></span>
              Running…
            </p>
          ) : run ? (
            <pre className="font-code text-[13.5px] leading-relaxed whitespace-pre-wrap">
              <span className="block pb-1.5 text-ink-3 select-none" aria-hidden="true"><span className="text-accent">›</span> python main.py</span>
              <Printed text={run.stdout} />
              {run.stderr && <span className="text-err">{run.stderr}</span>}
              {run.timedOut && (
                <span className="font-ui text-sm text-fix">
                  {'\n'}This kept running for over 3 seconds, so it was stopped. Look for a loop that never ends.
                </span>
              )}
              {waiting && <InputLine key={programInput} onAnswer={onAnswerInput!} />}
              {run.error && !run.timedOut && !waiting && (
                <span className="block pt-1 text-err">
                  {run.error.type}: {run.error.message}
                  {run.error.line ? ` (line ${run.error.line})` : ''}
                </span>
              )}
              {run.error?.friendly && !run.timedOut && !waiting && <span className="block pt-2 font-ui text-sm text-ink">{run.error.friendly}</span>}
              {!run.stdout && !run.error && !run.timedOut && !run.changedFiles && <span className="font-ui text-sm text-ink-3">The program ran but printed nothing.</span>}
            </pre>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="font-code text-sm text-ink-3" aria-hidden="true">
                <span className="text-accent">›</span> <span className="console-cursor" />
              </p>
              <p className="max-w-[40ch] text-sm text-ink-3">
                Press Run to see what your program prints. Anything it prints shows up here.
              </p>
            </div>
          )}
          {activeTab !== 'tests' && run && !running && run.changedFiles && (
            <div className="mt-3">
              <FilePreview files={run.changedFiles} caption="Files your program wrote:" />
            </div>
          )}
        </div>
        {showInput && (
        <label data-tour="lesson-input" className="flex flex-col gap-1.5 border-t border-line p-3 @2xl:border-t-0 @2xl:border-l">
          <span className="text-xs font-medium text-ink-2">Program input</span>
          <textarea
            value={programInput}
            onChange={(e) => onProgramInputChange(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder="One value per line"
            className="min-h-[4.5rem] flex-1 resize-none rounded-md border border-line bg-code-bg px-2.5 py-2 font-code text-[13.5px] leading-relaxed placeholder:font-ui placeholder:text-ink-3 focus-visible:border-accent"
          />
        </label>
        )}
      </div>
    </section>
  );
}
