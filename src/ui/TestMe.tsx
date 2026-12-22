// The "Test me on ___" box and the list of mistakes that keep coming back, both on Home.
import { ArrowRight, X } from 'lucide-react';
import { useState } from 'react';
import type { ConceptId, Slip } from '../types';
import { Button } from './primitives';

export function TestMe({ topics, initial, onMake }: { topics: { id: ConceptId; title: string }[]; initial: ConceptId; onMake: (topic: string, concept: ConceptId) => Promise<string | void> }) {
  const [topic, setTopic] = useState('');
  const [concept, setConcept] = useState<ConceptId>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      aria-label="Test me"
      className="rounded-2xl border border-line bg-surface p-4 sm:p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!topic.trim() || busy) return;
        setBusy(true);
        setError('');
        const failed = await onMake(topic.trim(), concept);
        setBusy(false);
        if (failed) setError(failed);
      }}
    >
      <label htmlFor="test-me" className="text-md font-semibold tracking-[-0.02em]">
        Test me on…
      </label>
      <p className="mt-1 text-sm text-ink-2">The tutor writes a fresh problem, and it gets harder as you pass them.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          id="test-me"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="counting with a dictionary"
          autoComplete="off"
          maxLength={200}
          className="h-10 min-w-[12rem] flex-1 rounded-lg border border-line-strong bg-paper px-3 text-[0.9375rem] placeholder:text-ink-3"
        />
        <select aria-label="Topic of the course" value={concept} onChange={(e) => setConcept(e.target.value as ConceptId)} className="h-10 cursor-pointer rounded-lg border border-line-strong bg-paper px-2 text-sm">
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        <Button variant="primary" type="submit" loading={busy} disabled={!topic.trim()} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          {busy ? 'Writing it' : 'Test me'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-err">
          {error}
        </p>
      )}
    </form>
  );
}

export function MixUps({ slips, onTest, onDismiss }: { slips: (Slip & { key: string })[]; onTest: (s: Slip) => void; onDismiss: (key: string) => void }) {
  if (!slips.length) return null;
  return (
    <div className="rounded-2xl border border-line bg-surface">
      <h2 className="px-4 pt-4 text-md font-semibold tracking-[-0.02em] sm:px-5">Things you keep mixing up</h2>
      <ul className="mt-2 divide-y divide-line" aria-label="Things you keep mixing up">
        {slips.slice(0, 5).map((s) => (
          <li key={s.key} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
            <span className="min-w-0 flex-1 basis-56">
              <span className="block text-[0.9375rem] font-medium">
                {s.note} <span className="tnum text-sm font-normal text-ink-3">· {s.n} times</span>
              </span>
              <span className="block text-sm text-ink-2">{s.tip}</span>
            </span>
            <Button size="sm" variant="secondary" onClick={() => onTest(s)}>
              Test me on this
            </Button>
            <button type="button" onClick={() => onDismiss(s.key)} aria-label={`Got it, remove: ${s.note}`} title="Got it" className="press grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
