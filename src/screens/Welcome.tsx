// The first minutes, before any account: Pip says hello and asks a name, asks where to start, and they do the first
// short part of a real lesson. Only then does it ask them to make an account, to keep what they just did.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { concepts, conceptOrder } from '../curriculum';
import { quizFor } from '../curriculum/quiz';
import type { PartKept } from '../loop/bites';
import { runFilesFor } from '../loop/engine';
import { dayKey, week } from '../loop/daily';
import { loadGuest, saveGuest, type Guest } from '../loop/guest';
import type { Concept, ConceptId, RunResult } from '../types';
import { Pip, type PipMood } from '../ui/Pip';
import { PipClip } from '../ui/PipClip';
import { BiteScreen } from './BiteScreen';

type Step = 'name' | 'level' | 'unit' | 'ready' | 'lesson';
const EASE = [0.16, 1, 0.3, 1] as const;
const TINTS = ['var(--tag-violet)', 'var(--tag-blue)', 'var(--tag-pink)', 'var(--tag-green)'];

/** Where they are in all this, for this tab: a reload lands on the same screen. */
interface Place {
  step: Step;
  name: string;
  unit: ConceptId;
  knows: boolean;
  at?: number;
  kept?: PartKept;
}
const PLACE = 'py-tutor.trying';
function place(): Place | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null') as Place | null;
    return x && typeof x.name === 'string' && conceptOrder.includes(x.unit) && ['name', 'level', 'unit', 'ready', 'lesson'].includes(x.step) ? x : null;
  } catch {
    return null;
  }
}
function keepPlace(x: Place | null) {
  try {
    if (x) sessionStorage.setItem(PLACE, JSON.stringify(x));
    else sessionStorage.removeItem(PLACE);
  } catch {
    /* storage blocked: a reload starts over */
  }
}
/** They were in the middle of trying it out when the page was reloaded. */
export const stillTrying = () => !!place();

export function Welcome({ run, warm, onSave, onSignIn }: { run: (code: string, files?: Record<string, string>) => Promise<RunResult>; /** start Python loading */ warm: () => void; /** the part is done (or they'd rather not wait): make the account */ onSave: (g: Guest) => void; /** back to the front page; hasAccount: they said they have one */ onSignIn: (hasAccount?: boolean) => void }) {
  const reduce = useReducedMotion();
  const [was] = useState(place);
  // someone who finished one and wants another picks the topic; Pip already knows their name
  const [step, setStep] = useState<Step>(() => was?.step ?? (loadGuest()?.done ? 'unit' : 'name'));
  const [name, setName] = useState(() => was?.name ?? loadGuest()?.name ?? '');
  const [unit, setUnit] = useState<ConceptId>(was?.unit ?? conceptOrder[0]);
  const [knows, setKnows] = useState(was?.knows ?? !!loadGuest()?.done);
  const spot = useRef<{ unit: ConceptId; at: number; kept?: PartKept }>({ unit: was?.unit ?? conceptOrder[0], at: was?.at ?? 0, kept: was?.kept });
  const [finished, setFinished] = useState(false);
  const called = name.trim().split(/\s+/)[0] ?? '';
  const concept = concepts[unit] as Concept;
  const lesson = concept.lessons[0];
  const guest = (done: boolean): Guest => {
    const before = loadGuest();
    const also = [...(before?.also ?? []), ...(before?.done ? [{ concept: before.concept, subskill: before.subskill }] : [])].filter((x) => x.concept !== unit);
    return { name: name.trim(), concept: unit, subskill: lesson.subskill, done, day: dayKey(), also };
  };
  const remember = () => keepPlace({ step, name, unit, knows, at: spot.current.unit === unit ? spot.current.at : 0, kept: spot.current.unit === unit ? spot.current.kept : undefined });
  useEffect(() => {
    if (!finished) remember();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, name, unit, knows, finished]);
  const save = () => {
    keepPlace(null);
    onSave(guest(true));
  };
  const leave = (hasAccount = false) => {
    keepPlace(null);
    onSignIn(hasAccount);
  };
  const another = () => {
    setFinished(false);
    setKnows(true);
    setStep('unit');
  };

  // The browser's Back goes back one screen here too, instead of off the site.
  const back: Partial<Record<Step, Step>> = { level: 'name', unit: 'level', ready: knows ? 'unit' : 'level', lesson: 'ready' };
  const goBack = useRef(() => {});
  goBack.current = () => {
    if (finished) return save();
    if (!back[step]) return leave();
    setStep(back[step]!);
    window.history.pushState({ pyTry: true }, '');
  };
  useEffect(() => {
    window.history.pushState({ pyTry: true }, '');
    const onPop = () => goBack.current();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (step === 'lesson')
    return (
      <BiteScreen
        concept={concept}
        lesson={lesson}
        part={1}
        tint={TINTS[conceptOrder.indexOf(unit) % TINTS.length]!}
        name={called}
        questions={quizFor(unit, lesson.subskill)}
        streak={1}
        doneToday={false}
        week={week(finished ? { [dayKey()]: true } : {})}
        files={runFilesFor(lesson)}
        run={run}
        guest
        startAt={spot.current.unit === unit ? spot.current.at : 0}
        kept={spot.current.unit === unit ? spot.current.kept : undefined}
        onAt={(at, kept) => {
          spot.current = { unit, at, kept };
          remember();
        }}
        onDone={() => {
          setFinished(true);
          spot.current = { unit, at: 0 };
          keepPlace(null);
          saveGuest(guest(true));
        }}
        onNext={save}
        onExit={() => (finished ? another() : setStep('ready'))}
      />
    );

  const start = (id: ConceptId, some: boolean) => {
    setUnit(id);
    setKnows(some);
    warm();
    setStep('ready');
  };
  const pose: Record<Exclude<Step, 'lesson'>, PipMood> = { name: 'wave', level: 'think', unit: 'idle', ready: 'cheer' };

  return (
    <main className="welcome flex min-h-dvh flex-col px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-white">
      <div className="flex h-11 items-center justify-between">
        {back[step] ? (
          <button type="button" onClick={() => setStep(back[step]!)} aria-label="Back" className="press grid size-11 place-items-center rounded-full hover:bg-black/20">
            <ArrowLeft className="size-5" strokeWidth={2.25} aria-hidden="true" />
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => leave(true)} className="press h-11 rounded-full px-4 text-[0.9375rem] font-semibold hover:bg-black/20">
          I have an account
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 py-6">
        {step === 'ready' ? (
          <PipClip concept={unit} />
        ) : (
          <div className="self-center">
            <Pip mood={pose[step]} size={step === 'unit' ? 104 : 190} />
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -12 }} transition={{ duration: 0.24, ease: EASE }} className="flex flex-col gap-5">
            {step === 'name' && (
              <form
                className="flex flex-col gap-5"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  if (called) setStep('level');
                }}
              >
                <Say sub="I teach Python a few minutes at a time.">Hi, I’m Pip! What should I call you?</Say>
                <input
                  aria-label="Your name or nickname"
                  name="nickname"
                  autoComplete="nickname"
                  autoCapitalize="words"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name or nickname"
                  className="fun h-14 w-full rounded-2xl border-2 border-white/35 bg-black/25 px-5 text-center text-xl font-medium text-white placeholder:text-white/60 focus-visible:border-white focus-visible:outline-none"
                />
                <Go disabled={!called}>That’s me</Go>
              </form>
            )}
            {step === 'level' && (
              <>
                <Say>Nice to meet you, {called}! Have you written Python before?</Say>
                <div className="flex flex-col gap-3">
                  <Pick onClick={() => start(conceptOrder[0], false)} sub="We’ll start at the very beginning.">Never, I’m new</Pick>
                  <Pick onClick={() => setStep('unit')} sub="Pick the topic you want to start on.">A bit, or a lot</Pick>
                </div>
              </>
            )}
            {step === 'unit' && (
              <>
                <Say sub="Nothing is locked, so you can change your mind.">Where should we start?</Say>
                <div className="grid grid-cols-2 gap-2.5">
                  {conceptOrder.map((id) => (
                    <button key={id} type="button" onClick={() => start(id, true)} className="welcome-pick press flex items-center gap-3 rounded-2xl p-2 text-left text-[0.9375rem] leading-tight font-semibold max-[430px]:flex-col max-[430px]:items-stretch max-[430px]:gap-2">
                      <img src={`/pip/clips/${id}-s.webp`} alt="" width={240} height={180} draggable={false} className="aspect-[4/3] w-24 shrink-0 rounded-xl object-cover max-[430px]:w-full" />
                      {concepts[id]!.title.replace(' and objects', '')}
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 'ready' && (
              <>
                <Say sub="It takes about 3 minutes, and you don’t need an account yet.">Let’s do it, {called}! First up: {lesson.title.charAt(0).toLowerCase() + lesson.title.slice(1)}.</Say>
                <Go onClick={() => setStep('lesson')}>Start</Go>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}

function Say({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="text-center" aria-live="polite">
      <h1 className="fun text-[1.75rem] leading-[1.15] font-semibold text-balance">{children}</h1>
      {sub && <p className="mt-2 text-base text-white/85">{sub}</p>}
    </div>
  );
}

function Go({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type={onClick ? 'button' : 'submit'} onClick={onClick} disabled={disabled} className="bite-go h-[3.25rem] w-full rounded-2xl text-lg font-semibold disabled:cursor-not-allowed disabled:opacity-55">
      {children}
    </button>
  );
}

function Pick({ children, sub, onClick }: { children: ReactNode; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="welcome-pick press rounded-2xl px-5 py-4 text-left">
      <span className="fun block text-lg font-semibold">{children}</span>
      <span className="block text-sm text-white/80">{sub}</span>
    </button>
  );
}
