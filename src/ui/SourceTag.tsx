// Admin only: a "Source" button on every question that shows where it lives in py-tutor and what it is based on.
// Students never see the button, and the tags themselves stay on the server (GET /api/admin/sources/:id).
import { useContext, useEffect, useState } from 'react';
import { Check, Copy, FileCode2, MapPin } from 'lucide-react';
import { ProfileContext } from './Profile';

type OriginKind = 'exact' | 'twin' | 'skill' | 'idea' | 'slides' | 'module' | 'written';
interface QuestionSource {
  id: string;
  type: string;
  place: string[];
  file: string;
  line: number;
  origins: { kind: OriginKind; text: string }[];
}

const LABEL: Record<OriginKind, string> = {
  exact: 'Her question, word for word',
  twin: 'Twin of her question',
  skill: 'Same skill as',
  idea: 'Trap idea from',
  slides: 'Her slides',
  module: 'Topic',
  written: 'Written for py-tutor',
};
const TONE: Record<OriginKind, string> = {
  exact: 'bg-accent/15 text-accent',
  twin: 'bg-accent/15 text-accent',
  skill: 'bg-surface-2 text-ink',
  idea: 'bg-surface-2 text-ink-2',
  slides: 'bg-accent/15 text-accent',
  module: 'bg-surface-2 text-ink-3',
  written: 'bg-surface-2 text-ink-3',
};

const REPO = 'https://github.com/jeremiah123-luma/py-tutor/blob';
const OPEN_KEY = 'pytutor:source-open';
const cache = new Map<string, Promise<QuestionSource | null>>();
let shaP: Promise<string> | undefined;

/** The commit this build came from, so the file link opens the code that is actually live. */
const buildSha = () =>
  (shaP ??= fetch('/version.json')
    .then((r) => r.json())
    .then((j: { sha?: string }) => (j.sha && /^[0-9a-f]{7,40}$/.test(j.sha) ? j.sha : 'main'))
    .catch(() => 'main'));

const load = (id: string) => {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/api/admin/sources/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? (r.json() as Promise<QuestionSource>) : null))
      .catch(() => null);
    p.then((v) => v || cache.delete(id)); // a failed load can be tried again
    cache.set(id, p);
  }
  return p;
};

export function SourceTag({ id, className = '' }: { id: string; className?: string }) {
  const admin = !!useContext(ProfileContext)?.admin;
  // stays open from question to question until he closes it
  const [open, setOpen] = useState(() => localStorage.getItem(OPEN_KEY) === '1');
  // the loaded source, kept with the id it is for, so moving to the next question shows Loading… until it arrives
  const [got, setGot] = useState<{ id: string; v: QuestionSource | null }>();
  const src = got?.id === id ? got.v : undefined;
  const [sha, setSha] = useState('main');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!admin || !open) return;
    let live = true;
    void load(id).then((v) => live && setGot({ id, v }));
    void buildSha().then((s) => live && setSha(s));
    return () => {
      live = false;
    };
  }, [admin, open, id]);

  if (!admin) return null;
  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem(OPEN_KEY, next ? '1' : '0');
  };
  const copy = () => {
    void navigator.clipboard?.writeText(id).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <div className={`flex flex-col items-start gap-2 ${className}`} data-testid="source-tag">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-2.5 py-0.5 font-mono text-xs text-ink-3 transition-colors hover:border-ink-3 hover:text-ink"
      >
        <MapPin className="size-3" strokeWidth={2} aria-hidden="true" />
        {open ? 'Hide source' : 'Source'}
        <span className="sr-only"> (admin only)</span>
      </button>
      {open && (
        <div role="region" aria-label="Where this question is from" className="w-full max-w-xl rounded-xl border border-line bg-surface p-3.5 text-sm shadow-sm">
          {src === undefined && <p className="text-ink-3">Loading…</p>}
          {src === null && <p className="text-ink-2">No source found for <code className="font-mono">{id}</code>.</p>}
          {src && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-ink-2">{src.type}</span>
                <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink hover:bg-line" aria-label={`Copy id ${src.id}`}>
                  {src.id}
                  {copied ? <Check className="size-3 text-ok" strokeWidth={2.25} aria-hidden="true" /> : <Copy className="size-3 text-ink-3" strokeWidth={2} aria-hidden="true" />}
                </button>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-3">Where it lives</p>
                <p className="text-ink">{src.place.join(' › ')}</p>
                <a href={`${REPO}/${sha}/${src.file}#L${src.line}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start font-mono text-xs text-accent underline-offset-2 hover:underline">
                  <FileCode2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  {src.file}:{src.line}
                </a>
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-3">Based on</p>
                <ul className="flex flex-col gap-1.5">
                  {src.origins.map((o, i) => (
                    <li key={i} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                      <span className={`shrink-0 self-start rounded px-1.5 py-0.5 text-xs ${TONE[o.kind]}`}>{LABEL[o.kind]}</span>
                      <span className="text-ink-2">{o.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
