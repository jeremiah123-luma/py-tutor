// The admin's feedback inbox: everything students sent, newest first, with what they were doing when they sent it.
import { useCallback, useEffect, useState } from 'react';
import { Bug, Check, Eye, Lightbulb, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from './primitives';
import { adminFeedback, setFeedbackStatus, type FeedbackItem, type FeedbackStatus } from '../loop/api';

const KIND = { bug: { label: 'Something broke', icon: Bug }, idea: { label: 'An idea', icon: Lightbulb }, other: { label: 'Something else', icon: MessageSquare } } as const;
const SOURCE = { page: 'Feedback page', tutor: 'Told the tutor', error: 'Under a failed reply' } as const;
const when = (at: number) => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function FeedbackInbox({ onCount }: { onCount?: (fresh: number) => void }) {
  const [items, setItems] = useState<FeedbackItem[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const all = await adminFeedback();
      setItems(all);
      onCount?.(all.filter((f) => f.status === 'new').length);
      setError('');
    } catch {
      setError('Couldn’t load feedback. Check your connection and try again.');
    }
  }, [onCount]);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, status: FeedbackStatus | 'delete') => {
    if (status === 'delete' && !window.confirm('Delete this feedback for good?')) return;
    setBusy(id);
    try {
      await setFeedbackStatus(id, status);
      await load();
    } catch {
      setError('That didn’t save. Try again.');
    }
    setBusy('');
  };

  const open = items?.filter((f) => f.status !== 'done') ?? [];
  const done = items?.filter((f) => f.status === 'done') ?? [];
  const fresh = open.filter((f) => f.status === 'new').length;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="fb-inbox">
      <h2 id="fb-inbox" className="text-lg font-semibold">
        Feedback {fresh > 0 && <span className="text-accent">({fresh} new)</span>}
      </h2>
      {error && (
        <p role="alert" className="text-sm text-err">
          {error}
        </p>
      )}
      {items && open.length === 0 && <p className="text-[0.9375rem] text-ink-2">Nothing waiting. Feedback shows up here when someone sends it from their profile menu or from a card in a lesson.</p>}
      {open.map((f) => (
        <Item key={f.id} f={f} busy={busy === f.id} onAct={act} />
      ))}
      {done.length > 0 && (
        <>
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? 'Hide' : 'Show'} {done.length} taken care of
          </Button>
          {showDone && done.map((f) => <Item key={f.id} f={f} busy={busy === f.id} onAct={act} />)}
        </>
      )}
    </section>
  );
}

function Item({ f, busy, onAct }: { f: FeedbackItem; busy: boolean; onAct: (id: string, s: FeedbackStatus | 'delete') => void }) {
  const K = KIND[f.kind];
  const where = [f.where?.screen, f.where?.concept, f.where?.subskill, f.where?.step].filter(Boolean).join(' › ');
  return (
    <article className={`flex flex-col gap-3 rounded-xl border bg-surface p-4 ${f.status === 'new' ? 'border-accent/60' : 'border-line-strong'}`}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <K.icon className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
        <span className="font-medium">{K.label}</span>
        <span className="text-ink-3">
          · {f.name} @{f.username} · {when(f.at)}
        </span>
        {f.status === 'new' && <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-[#111]">New</span>}
      </header>
      <p className="text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap">{f.text}</p>
      {f.hasShot && (
        <a href={`/api/admin/feedback/${f.id}/shot`} target="_blank" rel="noreferrer" className="self-start">
          <img src={`/api/admin/feedback/${f.id}/shot`} alt={`Screenshot ${f.name} sent`} loading="lazy" className="max-h-56 rounded-lg border border-line-strong" />
        </a>
      )}
      <details className="text-sm text-ink-2">
        <summary className="cursor-pointer select-none hover:text-ink">What they were doing</summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-ink-3">Sent from</dt>
          <dd>{SOURCE[f.source]}</dd>
          {where && (
            <>
              <dt className="text-ink-3">Where</dt>
              <dd className="break-words">{where}</dd>
            </>
          )}
          {f.device?.lastError && (
            <>
              <dt className="text-ink-3">Last error</dt>
              <dd className="font-code text-[13px] break-words text-fix">{f.device.lastError}</dd>
            </>
          )}
          {f.device?.ua && (
            <>
              <dt className="text-ink-3">Device</dt>
              <dd className="break-words">
                {f.device.screen} · {f.device.ua}
              </dd>
            </>
          )}
        </dl>
        {f.details?.code && <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-code-bg p-3 font-code text-[13px] leading-relaxed whitespace-pre-wrap">{f.details.code}</pre>}
        {f.details?.turns && f.details.turns.length > 0 && (
          <ol className="mt-3 flex flex-col gap-1.5">
            {f.details.turns.map((t, i) => (
              <li key={i} className="break-words">
                <span className="text-ink-3">{t.role === 'tutor' ? 'Tutor' : f.name.split(' ')[0]}: </span>
                {t.text}
              </li>
            ))}
          </ol>
        )}
      </details>
      <div className="flex flex-wrap gap-2">
        {f.status === 'new' && (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAct(f.id, 'seen')} icon={<Eye className="size-4" strokeWidth={1.75} />}>
            Mark as read
          </Button>
        )}
        {f.status !== 'done' ? (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAct(f.id, 'done')} icon={<Check className="size-4" strokeWidth={2} />}>
            Taken care of
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAct(f.id, 'seen')}>
            Reopen
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAct(f.id, 'delete')} icon={<Trash2 className="size-4" strokeWidth={1.75} />}>
          Delete
        </Button>
      </div>
    </article>
  );
}
