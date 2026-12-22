// The Cheat sheet: every rule and trap from the course on one page, for the night before. Every row with code was run
// in real Python by the tests, so what it says it prints is what it prints. Topic chips jump to a section and follow
// along as you scroll.
import { ArrowLeft, ArrowRight, TriangleAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cheatsheet, type CheatRow } from '../curriculum/cheatsheet';
import { CONCEPT_IDS } from '../curriculum/ids';
import { topicArt } from '../curriculum/art';
import type { Concept, ConceptId } from '../types';
import { Button } from '../ui/primitives';
import { FilePreview } from '../ui/FilePreview';
import { TopBar } from '../ui/TopBar';

const short = (c: Concept) => c.title.replace(' and objects', '');

// The section a topic's practice was opened from, so coming back lands on it again.
let lastAt: ConceptId | null = null;

export function CheatSheetScreen({ concepts, onBack, onPractice, restore = false }: { concepts: Concept[]; onBack: () => void; onPractice: (id: ConceptId) => void; restore?: boolean }) {
  const reduce = useReducedMotion();
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const sections = cheatsheet.filter((s) => byId.has(s.concept)).sort((a, b) => CONCEPT_IDS.indexOf(a.concept) - CONCEPT_IDS.indexOf(b.concept));
  const [active, setActive] = useState<ConceptId | undefined>(sections[0]?.concept);
  const chips = useRef<HTMLDivElement>(null);
  const jumping = useRef(false);

  useEffect(() => {
    if (!restore || !lastAt) {
      lastAt = null;
      return;
    }
    // back from that topic's practice: return to its section. While the screen opens, the page above it can still
    // grow, so check again a few times and correct.
    const id = lastAt;
    const place = () => {
      const el = document.getElementById(`cheat-${id}`);
      const header = document.querySelector<HTMLElement>('[data-cheat-header]');
      if (!el) return;
      const off = el.getBoundingClientRect().top - (header?.offsetHeight ?? 0) - 16;
      if (Math.abs(off) > 4) window.scrollTo(0, window.scrollY + off);
    };
    setActive(id);
    const timers = [0, 120, 300, 600, 1000, 1500].map((ms) => window.setTimeout(place, ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the chip for the section on screen lights up (a band across the upper part of the page decides which one)
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(`cheat-${s.concept}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        if (jumping.current) return;
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id.replace('cheat-', '') as ConceptId);
      },
      { rootMargin: '-180px 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep the lit chip in view in the chip row (phones scroll it sideways)
  useEffect(() => {
    // scroll only the chip row (scrollIntoView would also move the page and cancel a jump in progress)
    const row = chips.current;
    const el = row?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (row && el && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - 12, behavior: reduce ? 'auto' : 'smooth' });
  }, [active, reduce]);

  const jump = (id: ConceptId) => {
    setActive(id);
    jumping.current = true;
    // land the heading just under the sticky header, whatever its height (one chip row on a phone, two on a laptop)
    const el = document.getElementById(`cheat-${id}`);
    const header = document.querySelector<HTMLElement>('[data-cheat-header]');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0) - 16, behavior: reduce ? 'auto' : 'smooth' });
    window.setTimeout(() => (jumping.current = false), 900);
  };

  return (
    <div className="min-h-dvh">
      <header data-cheat-header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={['Cheat sheet']}
          onHome={onBack}
          right={
            <Button variant="ghost" size="sm" onClick={onBack} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label="Back to home">
              <span className="hidden sm:inline">Home</span>
            </Button>
          }
        />
        <nav aria-label="Topics on this page" className="border-b border-line">
          <div ref={chips} className="mx-auto flex max-w-4xl gap-1 overflow-x-auto overscroll-x-contain px-3 py-2 [scrollbar-width:none] md:flex-wrap md:justify-center md:px-6">
            {sections.map((s) => {
              const on = s.concept === active;
              return (
                <button
                  key={s.concept}
                  data-chip={s.concept}
                  onClick={() => jump(s.concept)}
                  aria-current={on ? 'true' : undefined}
                  className={`press relative h-9 shrink-0 rounded-full px-3.5 text-sm transition-colors duration-150 ${on ? 'text-paper' : 'text-ink-2 hover:text-ink'}`}
                >
                  {on && (
                    <motion.span
                      layoutId="cheat-chip"
                      className="absolute inset-0 rounded-full bg-ink"
                      transition={reduce ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">{short(byId.get(s.concept)!)}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-5 pt-8 pb-24 md:px-6 md:pt-12">
        <h1 className="font-voice text-2xl font-medium tracking-[-0.02em] md:text-3xl">Cheat sheet</h1>
        <p className="mt-2 max-w-[56ch] text-[0.9375rem] text-ink-2">
          Every rule and trap, on one page. Each example was run in real Python, so the output is exactly
          what you’d see. Read it the night before.
        </p>
        <p className="mt-2 max-w-[56ch] text-sm text-ink-3">
          It’s for studying: try each line yourself until you don’t need the page.
        </p>

        {sections.map((s) => {
          const c = byId.get(s.concept)!;
          const rules = s.rows.filter((r) => !r.trap);
          const traps = s.rows.filter((r) => r.trap);
          return (
            <section key={s.concept} id={`cheat-${s.concept}`} aria-labelledby={`cheat-h-${s.concept}`} className="mt-14 scroll-mt-40">
              <div className="flex items-center gap-3 border-b border-line pb-3">
                {topicArt(s.concept) && <img src={topicArt(s.concept)!} alt="" aria-hidden="true" draggable={false} className="topic-art -my-1 size-10 object-contain" />}
                <h2 id={`cheat-h-${s.concept}`} className="text-lg font-semibold tracking-[-0.02em]">
                  {short(c)}
                </h2>
              </div>
              <ul className="divide-y divide-line">
                {rules.map((r, i) => (
                  <Row key={i} r={r} />
                ))}
              </ul>
              {traps.length > 0 && (
                <>
                  <h3 className="mt-6 flex items-center gap-2 text-sm font-medium text-fix">
                    <TriangleAlert className="size-4" strokeWidth={2} aria-hidden="true" /> Traps
                  </h3>
                  <ul className="mt-1 divide-y divide-line">
                    {traps.map((r, i) => (
                      <Row key={i} r={r} />
                    ))}
                  </ul>
                </>
              )}
              <button
                onClick={() => {
                  lastAt = s.concept; // remembered, so Back from that practice lands on this section again
                  onPractice(s.concept);
                }}
                className="press group mt-5 inline-flex h-10 items-center gap-2 rounded-lg px-1 text-[0.9375rem] font-medium text-ink-2 hover:text-ink"
              >
                Practice {short(c).toLowerCase()}
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </section>
          );
        })}
      </main>
    </div>
  );
}

function Row({ r }: { r: CheatRow }) {
  if (!r.code)
    return (
      <li className="py-3.5 text-[0.9375rem] text-ink">
        <p>{r.note}</p>
      </li>
    );
  return (
    <li className="grid gap-x-4 gap-y-2 py-3.5 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-2">
        <FilePreview files={r.files} />
        <pre className="overflow-x-auto rounded-lg bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed" translate="no">
          {r.code}
        </pre>
      </div>
      <div className="flex min-w-0 items-start gap-2 max-md:flex-col max-md:gap-1">
        <span className="text-xs text-ink-3 md:hidden">Prints</span>
        <span className="pt-2 font-code text-[13px] text-ink-3 max-md:hidden" aria-label="prints">
          →
        </span>
        <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-line px-3 py-2 font-code text-[13px] leading-relaxed whitespace-pre-wrap text-ink-2" translate="no">
          {r.out === '' ? '(nothing)' : r.out}
        </pre>
      </div>
      <p className="text-sm text-ink-2 md:col-span-2">{r.note}</p>
    </li>
  );
}
