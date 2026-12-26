// App shell: sign in -> home -> lesson | drill. Wires the UI to the loop engine.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Toaster, toast } from 'sonner';
import { AnimatePresence } from 'motion/react';
import type { Concept, ConceptId, DrillQuestion, Progress } from './types';
import { concepts as conceptMap, conceptOrder } from './curriculum';
import { hasMore, moreFor, withMore } from './curriculum/more';
import { extraParts, extraTryIt, extraTryItsOf, isExtraMore } from './curriculum/extra-tryit';
import { drill as drillBank } from './curriculum/drill';
import { Session, runFilesFor, sampleInputFor, type SavedWork } from './loop/engine';
import { hideSplash } from './ui/splash';
import { Unreached } from './ui/Unreached';
import { tourDone, tourReset } from './loop/api';
import { addPasskey, askTutor, setTutorMemory, deleteAccount, restoreAccount, googleClientId, removePasskeys, me, onCap, newsSeen, signInWithGoogle, signOut, type Account, type FeedbackContext, type Usage } from './loop/api';
import { GoogleButton, GoogleG } from './ui/GoogleButton';
import { Button } from './ui/primitives';
import { distortionWave } from './ui/wave';
import * as Dialog from '@radix-ui/react-dialog';
import { DeleteAccount } from './ui/DeleteAccount';
import { NameSheet } from './ui/NameSheet';
import { ProfileContext } from './ui/Profile';
import { usePointerParallax } from './ui/usePointerParallax';
import { draftStore, passedStore, flushSaved, inputStore, openStore, saved, workStore } from './loop/drafts';
import type { SavedDrill } from './screens/DrillScreen';
import { PRACTICE_TEST, emptyProgress, flushProgress, forgetLocalProgress, latestProgress, loadProgress, onOtherTab, quizScore, recordQuiz, reviewIds, saveProgress, withAnswer, withExtraBest, withExtraPassed, withDay, withToday, withQuestionStar, repeatSlips, withSlip, withoutSlip, setProgressUser, spotFor, starKey, starredKeys, sub, withLast, withSlide, withStar } from './loop/progress';
import { quizFor, quizzes } from './curriculum/quiz';
import { FOCUS } from './curriculum/ids';
import { PracticeScreen } from './screens/PracticeScreen';
import { buildDrill, type Drill } from './loop/drill';
import { examProblems } from './curriculum/exam-problems';
import { CheatSheetScreen } from './screens/CheatSheetScreen';
import { browserRunner, type PyRunner } from './runtime/runner';
import { releaseMediaAudioSession } from './intro/sound';
import { HomeScreen } from './screens/HomeScreen';
import { LessonScreen } from './screens/LessonScreen';
import { DrillScreen } from './screens/DrillScreen';
import { ExtraPracticeScreen, type ExtraBest } from './screens/ExtraPracticeScreen';
import { ExtraSetScreen } from './screens/ExtraSetScreen';
import { extraSets } from './curriculum/extra-practice';
import { AuthScreen } from './screens/AuthScreen';
import { AdminScreen } from './screens/AdminScreen';
import { CapDialog } from './ui/CapDialog';
import { Tour } from './ui/Tour';
import { quizHelp } from './loop/quizHelp';
import type { ExamProblem } from './types';
import { MarksContext } from './ui/marks';
import { BiteScreen } from './screens/BiteScreen';
import { Back, Graduate, Saved, AimPick, Chest, Days, Lit, Picture, SnowDay, VersionUp } from './moments/Moments';
import { GameScreen } from './moments/GameScreen';
import { aimNow, aimsFrom, backMoment, chestFor, CHESTS, markShown, meetAim, momentKey, nextMoment, sayDay, SNOW, snowPieces, unitDone, version, winter, withAim, type Moment } from './moments/rules';
import { ProfileScreen } from './profile/ProfileScreen';
import { wear, withHat } from './pip/hats';
import { loadChest } from './pip/props';
import { PROGRAM_MAX, mergeProgress, sameProgress } from './loop/mergeProgress';
import { PART_NAMES, PARTS, WRITE_PART, nextPart, partsDone, withPart, type PartKept } from './loop/bites';
import { isPerfect } from './loop/quizScore';
import { dayKey, streak, week } from './loop/daily';
import { PTS, chestOpened, earn, frozenBank, news, openChest, questFor, quizPoints, tallyOf, totalPoints, type Earned } from './loop/points';
import { openedWith } from './loop/links';
import { remindOffHere } from './loop/remind';
import { PasswordSheet } from './ui/Recovery';
import { MixUps, TestMe } from './ui/TestMe';
import { isMade, madeByNumber, makeProblem, nextLevel } from './loop/made';
import { refocus } from './ui/focus';
import { FeedbackScreen } from './screens/FeedbackScreen';
import { WhatsNewBanner, WhatsNewDialog } from './ui/WhatsNew';
import { NEWS, newsDue } from './news/items';
import { Reveal } from './ui/Reveal';
import { Intro } from './ui/Intro';
import { introSeen, markIntroSeen } from './intro/state';
import { TOUR_STEPS } from './tour/steps';
import { markTourSeen, resetTour, tourSeen } from './tour/state';
import type { TourScreen } from './tour/types';

/** This device already showed this account the current "What's new". */
const newsSeenHere = (id: string) => {
  try {
    return localStorage.getItem(`py-tutor.news.${id}`) === NEWS.id;
  } catch {
    return false;
  }
};

/** Tests set this to keep the first-run tour out of the way. */
const tourOff = () => {
  try {
    return localStorage.getItem('py-tutor.tour.skip-all') === '1';
  } catch {
    return false;
  }
};
import { VisualizeScreen, type VizInit } from './screens/VisualizeScreen';
import { track, trackingOn } from './loop/track';
import { clearGuest, loadGuest, withGuest } from './loop/guest';

type Screen = 'home' | 'lesson' | 'drill' | 'viz' | 'admin' | 'practice' | 'cheat' | 'final' | 'bite' | 'moment' | 'game' | 'profile';

const CONCEPTS = conceptOrder.map((id) => conceptMap[id]).filter(Boolean) as Concept[];
/** Quick check questions from the earlier topics: the practice test mixes in a few, so earlier topics stay fresh. */
const REVIEW_POOL = () => CONCEPTS.filter((c) => !FOCUS.includes(c.id)).flatMap((c) => c.lessons.flatMap((l) => quizzes[c.id]?.[l.subskill] ?? []));
/** Every Quick check question in a topic, in lesson order (Practice questions on Home shuffles them). */
const PRACTICE = Object.fromEntries(CONCEPTS.map((c) => [c.id, c.lessons.flatMap((l) => quizzes[c.id]?.[l.subskill] ?? [])])) as Record<ConceptId, DrillQuestion[]>;
/** Which lesson each Quick check question belongs to (for the tutor's help in topic practice). */
const QUIZ_LESSON: Record<string, string> = Object.fromEntries(CONCEPTS.flatMap((c) => c.lessons.flatMap((l) => (quizzes[c.id]?.[l.subskill] ?? []).map((q) => [q.id, l.subskill]))));
const REVIEW = REVIEW_POOL();
/** Every short question by its id, for Review (the ones missed or starred, from wherever they were asked). */
const QUESTIONS = new Map([...drillBank, ...Object.values(PRACTICE).flat(), ...extraSets.flatMap((s) => s.short)].map((q) => [q.id, q]));
const SUBSKILLS = Object.fromEntries(CONCEPTS.map((c) => [c.id, c.lessons.map((l) => l.subskill)]));

/** Whole days since they last did anything (0 = today or never). */
function awayDays(days: Progress['days'], today: string): number {
  const last = Object.keys(days ?? {}).sort().pop();
  if (!last || last >= today) return 0;
  return Math.round((Date.parse(today) - Date.parse(last)) / 86400000);
}

/** The account signed in on this browser, so its other tabs can tell when it changes. */
const SIGNED_IN = 'py-tutor.signed-in';

let runnerSingleton: PyRunner | null = null;
const runner = () => (runnerSingleton ??= browserRunner());

/** Finished: all of its parts (a lesson mastered before there were parts counts). The one meaning of "done" everywhere. */
const isDone = (p: Progress, c: ConceptId, s: string) => partsDone(p, c, s) >= PARTS;
/** Something was really done in it: a part finished, code checked. Opening a lesson to look at it doesn't count. */
const worked = (p: Progress, c: ConceptId, s: string) => partsDone(p, c, s) > 0 || sub(p, c, s).attempts > 0 || !!p.taught?.[`${c}/${s}`];

/**
 * Where "Continue" goes, in order: the lesson being worked on; the next one in the topic being worked on; then the
 * course in order. Peeking at a lesson further on never moves it.
 */
function nextLesson(p: Progress): { concept: ConceptId; index: number } {
  const last = p.last && conceptMap[p.last.concept];
  if (p.last && last) {
    const { subskill, step } = p.last;
    const i = last.lessons.findIndex((l) => l.subskill === subskill);
    if (i >= 0 && !isDone(p, last.id, subskill) && (worked(p, last.id, subskill) || step === 'doit')) return { concept: last.id, index: i };
  }
  const topic = CONCEPTS.filter((c) => c.lessons.some((l) => worked(p, c.id, l.subskill))).sort((a, b) => (p.spots?.[b.id]?.at ?? 0) - (p.spots?.[a.id]?.at ?? 0))[0];
  if (topic) {
    const started = topic.lessons.findIndex((l) => worked(p, topic.id, l.subskill) && !isDone(p, topic.id, l.subskill));
    const i = started >= 0 ? started : topic.lessons.findIndex((l) => !isDone(p, topic.id, l.subskill));
    if (i >= 0) return { concept: topic.id, index: i };
  }
  for (const c of CONCEPTS) {
    const i = c.lessons.findIndex((l) => !isDone(p, c.id, l.subskill));
    if (i >= 0) return { concept: c.id, index: i };
  }
  return { concept: CONCEPTS[0].id, index: 0 };
}

/** A lesson they started and left when they jumped ahead: the latest one that "Continue" doesn't already open. */
function leftOpen(p: Progress, next: { concept: ConceptId; index: number }): { concept: ConceptId; index: number } | null {
  const open = CONCEPTS.flatMap((c) =>
    c.lessons
      .map((l, index) => ({ concept: c.id, index, s: l.subskill }))
      .filter((x) => (x.concept !== next.concept || x.index !== next.index) && !isDone(p, x.concept, x.s) && (partsDone(p, x.concept, x.s) > 0 || sub(p, x.concept, x.s).attempts > 0)),
  );
  const at = (x: { concept: ConceptId; s: string }) => (p.spots?.[x.concept]?.at ?? 0) + (p.spots?.[x.concept]?.subskill === x.s ? 1 : 0);
  const [first] = open.sort((a, b) => at(b) - at(a));
  return first ? { concept: first.concept, index: first.index } : null;
}

/** First lesson in a topic that isn't done yet (lesson 1 if it all is). */
const firstOpen = (p: Progress, c: Concept) => Math.max(0, c.lessons.findIndex((l) => !isDone(p, c.id, l.subskill)));
/** Finished lessons that still exist in the topic (a renamed lesson's old save doesn't count). */
const doneIn = (p: Progress, c: Concept) => c.lessons.filter((l) => isDone(p, c.id, l.subskill)).length;

function useSession(s: Session | null) {
  return useSyncExternalStore(
    useCallback(
      (fn: () => void) => {
        if (!s) return () => {};
        const off = s.subscribe(fn);
        return () => void off();
      },
      [s],
    ),
    () => s?.state ?? null,
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  // usage counts for the admin page start once someone is signed in
  useEffect(() => trackingOn(!!account), [account]);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [cap, setCap] = useState<{ open: boolean; usage?: Usage }>({ open: false });
  const [tourTick, setTourTick] = useState(0);
  // "What's new": the banner is up for this visit (the account it is for), and the full list is open.
  const [newsFor, setNewsFor] = useState<string | null>(null);
  const [newsOpen, setNewsOpen] = useState(false);
  // The Feedback page sits on top of whatever screen he is on, so nothing underneath (a lesson, an exam) is lost.
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  /** Admin only: feedback nobody has read yet. */
  const [feedbackNew, setFeedbackNew] = useState(0);
  const [introOpen, setIntroOpen] = useState(false);
  const [deleting, setDeleting] = useState(false); // the "Delete my account" screen
  const [progress, setProgressState] = useState<Progress>(emptyProgress);
  const progressRef = useRef(progress);
  const [screen, setScreen] = useState<Screen>('home');
  const [practice, setPractice] = useState<ConceptId | null>(null);
  const [connectGoogle, setConnectGoogle] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [homeKey, setHomeKey] = useState(0); // a new key reopens Home on the view What's new asked for
  /** Opened from a "pick a new password" link: that page comes first, signed in or not. */
  const [resetLink, setResetLink] = useState(openedWith.reset);
  const [linking, setLinking] = useState(false);
  // Connect Google shows only when Google sign-in is set up
  const [googleOn, setGoogleOn] = useState(false);
  useEffect(() => {
    void googleClientId().then((id) => setGoogleOn(!!id));
  }, []);
  const [session, setSession] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const [returning, setReturning] = useState(false);
  /** The lesson was opened by a question typed on Home: show the Ask panel with it. */
  const [askFromHome, setAskFromHome] = useState(false);
  // used once, by the lesson screen that opens for it (it reads it when it mounts)
  useEffect(() => {
    if (!askFromHome || screen !== 'lesson') return;
    const t = window.setTimeout(() => setAskFromHome(false), 50);
    return () => window.clearTimeout(t);
  }, [askFromHome, screen]);
  sessionRef.current = session;
  const [programInput, setProgramInputState] = useState('');
  const inputSave = useRef<ReturnType<typeof inputStore> | null>(null);
  /** The program-input box, saved as it changes so it is still there after the page closes. */
  const setProgramInput = (text: string, keep = true) => {
    setProgramInputState(text);
    if (keep) inputSave.current?.save({ text });
  };
  const [drill, setDrill] = useState<Drill | null>(null);
  const [drillResume, setDrillResume] = useState<SavedDrill | null>(null);
  const [viz, setViz] = useState<{ init?: VizInit; from: 'home' | 'lesson' } | null>(null);
  const openViz = (from: 'home' | 'lesson', init?: VizInit) => {
    track(`visualize:${from}`);
    runner(); // warm Python
    setViz({ init, from });
    setScreen('viz');
  };
  const state = useSession(session);
  // a Extra practice problem on the lesson screen, in place of the lesson's own Try it
  // a problem written by "Test me on ___" runs on the same screen as an Extra practice one, as a set of its own
  const madeNow = madeByNumber(account?.id ?? '', state?.more);
  const extraNow = madeNow
    ? { more: madeNow.more, set: { id: 'made', title: 'Test me' }, on: 1, of: 1, title: madeNow.title, problem: madeNow.problem as ExamProblem }
    : extraTryIt(state?.more);
  usePointerParallax();

  const setProgress = useCallback((p: Progress) => {
    progressRef.current = p;
    setProgressState(p);
    void saveProgress(p);
  }, []);

  // Points for something just finished, on top of the progress it made. The quest and the week's goal say so when they
  // are reached, except inside a short lesson, whose last screen shows them.
  const award = useCallback(
    (p: Progress, e: Earned, quiet = false) => {
      const next = earn(p, e);
      const got = news(p, next);
      setProgress(next);
      if (quiet) return;
      if (got.quest) toast.success(`Daily quest done, +${PTS.quest} points`, { description: got.quest.title });
    },
    [setProgress],
  );
  /** A finished set of questions: a point for each right answer, ten at most. */
  const awardSet = (p: Progress, right: number) => award(withToday(p), { pts: Math.min(PTS.set, right) });

  const enter = useCallback(async (u: Account) => {
    setAccount(u);
    setProgressUser(u.id);
    // Never leave the start-up screen waiting on a bad connection: progress that can't load in time starts from this
    // device's copy (loadProgress falls back to it) and syncs later.
    let loaded = await loadProgress().catch(() => emptyProgress());
    // the short part they did before making an account comes with them, and Pip has already said hello
    const tried = loadGuest();
    if (tried) {
      loaded = withGuest(loaded, tried);
      void saveProgress(loaded);
      clearGuest();
      markTourSeen(u.id, 'home');
      void tourDone('home').catch(() => undefined);
    }
    // "Welcome back" is for people who had progress when they opened the app, not after their first try today
    setReturning(Object.values(loaded.concepts).some((c) => Object.keys(c ?? {}).length > 0));
    progressRef.current = loaded;
    setProgressState(loaded);
    const away = backMoment(loaded);
    if (away) {
      track('moment:back');
      setMoment({ m: away, go: () => setScreen('home') });
      setScreen('moment');
    }
    setUnlocked(true);
    void me().then((m) => {
      if (!m) return;
      setUsage(m.usage);
      setFeedbackNew(m.feedbackNew ?? 0);
    });
  }, []);

  // Boot: signed in already (cookie)? then progress.
  const [unreached, setUnreached] = useState<'' | 'yes' | 'trying'>('');
  const boot = useCallback(() => {
    let lost = false;
    setUnreached((x) => x && 'trying');
    me(() => (lost = true)).then((m) => {
      // someone new still gets the front page: a first lesson works without an account
      setUnreached(lost && introSeen() ? 'yes' : '');
      if (!m) return setUnlocked(false);
      setUsage(m.usage);
      void enter(m.user);
    });
  }, [enter]);
  useEffect(boot, [boot]);

  // Another tab on this account saved, or this one was left for a while (a phone and a laptop both open): take in
  // what was earned there, so points made here add to it.
  useEffect(() => {
    if (!account) return;
    const id = account.id;
    const take = (p: Progress | null) => {
      if (!p || accountId.current !== id) return;
      const both = mergeProgress(progressRef.current, p);
      if (sameProgress(both, progressRef.current)) return;
      progressRef.current = both;
      setProgressState(both);
    };
    const off = onOtherTab(take);
    let left = 0;
    const back = () => {
      if (document.visibilityState === 'hidden') left = Date.now();
      else if (left && Date.now() - left > 20_000) {
        left = 0;
        void latestProgress().then(take);
      }
    };
    document.addEventListener('visibilitychange', back);
    return () => {
      off();
      document.removeEventListener('visibilitychange', back);
    };
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Who is signed in on this browser, for the other tabs: when it changes, a tab still showing someone else stops.
  const accountId = useRef('');
  accountId.current = account?.id ?? '';
  useEffect(() => {
    if (!account) return;
    try {
      localStorage.setItem(SIGNED_IN, account.id);
    } catch {
      /* storage blocked: the server still refuses a save for someone else */
    }
    const onStore = (e: StorageEvent) => {
      if (e.key === SIGNED_IN && e.newValue !== account.id) window.dispatchEvent(new CustomEvent('py-tutor:locked', { detail: e.newValue ? 'other' : 'out' }));
    };
    window.addEventListener('storage', onStore);
    return () => window.removeEventListener('storage', onStore);
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed out somewhere else, or the 60-day sign-in ran out: back to the sign-in screen. Progress stays saved on
  // this device and merges back in once he signs in again.
  useEffect(() => {
    const onLocked = (e: Event) => {
      if (!account) return;
      stopRef.current();
      const why = (e as CustomEvent<string | undefined>).detail;
      toast.message(why === 'other' ? 'Someone else signed in on this browser. Sign in again to keep going.' : why === 'out' ? 'You signed out in another tab.' : 'Your sign-in ran out. Sign in again to keep going.', { description: 'Your progress and the code you were writing are saved.' });
      setAccount(null);
      setProgressUser('');
      setScreen('home');
      setUnlocked(false);
    };
    window.addEventListener('py-tutor:locked', onLocked);
    return () => window.removeEventListener('py-tutor:locked', onLocked);
  }, [account]);

  // The start-up screen lifts once we know whether to show sign-in or home.
  useEffect(() => {
    if (unlocked !== null) hideSplash();
  }, [unlocked]);

  // Classmates who signed up before the intro existed see it once, on their next visit.
  // Someone who finished it on another device or browser doesn't see it again here.
  useEffect(() => {
    if (!account) return;
    if (account.tours?.includes('intro')) markIntroSeen();
    else if (!introSeen()) setIntroOpen(true);
    else void tourDone('intro').catch(() => undefined); // seen on the sign-in page before signing in: keep it on the account
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Any AI call that hits the daily cap opens the pop-up.
  useEffect(
    () =>
      onCap((u) => {
        if (u) setUsage(u);
        setCap({ open: true, usage: u });
      }),
    [],
  );

  // The lesson screen was opened as part 2 of a short lesson (Write it), not as the whole lesson.
  const [writeMode, setWriteMode] = useState(false);
  const startLesson = useCallback(
    // more: an extra Try it problem for this lesson (1 = the first). It opens straight on Try it with that problem in
    // place of the lesson's own, and keeps its own code, conversation and input.
    (conceptId: ConceptId, index: number, more = 0) => {
      setWriteMode(false);
      const base = conceptMap[conceptId]!;
      const made = madeByNumber(account?.id ?? '', more);
      if (!made && !hasMore(base.lessons[index]!, more)) more = 0;
      const swap = (l: (typeof base.lessons)[number]) => (made ? { ...l, doit: made.problem } : withMore(l, more));
      const concept = more ? { ...base, lessons: base.lessons.map((l, i) => (i === index ? swap(l) : l)) } : base;
      const slot = (concept.lessons[index]?.subskill ?? '') + (more ? `~more${more}` : '');
      const work = workStore<SavedWork>(account?.id ?? '', conceptId, slot);
      const s = new Session(concept, index, {
        // the server has never seen a problem made just now, so it travels with the question
        tutor: made ? (req, onText, signal) => askTutor({ ...req, more: undefined, practice: made.problem.prompt }, onText, signal) : askTutor,
        run: (code, stdin, files, trace) => runner().run(code, stdin, files, trace),
        // the Exceptions topic is where try/except is taught, so it isn't flagged as ahead of the course there
        grade: (code, tests) => runner().grade(code, tests, conceptId === 'exceptions' ? ['try'] : []),
        getProgress: () => progressRef.current,
        setProgress,
        draft: draftStore(account?.id ?? '', conceptId, slot),
        passed: more
          ? (() => {
              const local = passedStore(account?.id ?? '', conceptId, slot);
              // the account remembers that an Extra practice problem passed; the code itself stays on this device
              const kept = isExtraMore(more) && !isMade(more);
              return {
                load: local.load,
                save: (code: string) => {
                  const first = !!code && !local.load() && !progressRef.current.extraPassed?.[more];
                  local.save(code);
                  if (!code) return;
                  const p = kept ? withExtraPassed(progressRef.current, more) : progressRef.current;
                  if (first) award(p, { pts: PTS.extra, code: 1 });
                  else if (p !== progressRef.current) setProgress(p);
                },
              };
            })()
          : passedStore(account?.id ?? '', conceptId, slot),
        work,
      }, more);
      // the conversation so far and this round's hints and checks come back with the lesson
      const before = work.load();
      if (before) s.restore(before);
      setSession(s);
      // the input box comes back as he left it; a lesson he hasn't run yet starts with the sample input
      const input = inputStore(account?.id ?? '', conceptId, slot);
      inputSave.current = input;
      setProgramInputState(input.load()?.text ?? sampleInputFor(concept.lessons[index]!));
      runner(); // warm Python while he reads the definition
      // Coming back to a lesson he left part-way: pick up on the same step, the same slide or line, with his code
      // (read before start(), which records this visit as being on Learn)
      const subskill = concept.lessons[index]?.subskill ?? '';
      const last = progressRef.current.last;
      const spot = spotFor(progressRef.current, conceptId, subskill) ?? (last && last.concept === conceptId && last.subskill === subskill ? { ...last, line: 0 } : undefined);
      s.start();
      if (more) s.goTo('doit');
      else if (spot?.step === 'example') s.goTo('example');
      else if (spot?.step === 'walkthrough') s.goTo('walkthrough', spot.line);
      else if (spot?.step === 'talkthrough' || spot?.step === 'feedback') s.goTo('talkthrough');
      else if (spot?.step === 'doit' || spot?.step === 'check') s.goTo('doit');
      else if (spot?.step === 'quiz' && quizFor(conceptId, subskill).length) s.goTo('quiz');
      setScreen('lesson');
      return s;
    },
    [setProgress, award, account],
  );

  /** Stops the tutor. */
  const stopEverything = () => {
    sessionRef.current?.interrupt();
  };
  // Leaving the app (home screen, another app, the lock button): the intro's 'playback' session and silent loop keep
  // an iPhone page alive in the background, so they are handed back. iOS doesn't always send visibilitychange to a
  // home-screen app, so pagehide, freeze and a blur while hidden do the same.
  const introOpenRef = useRef(introOpen);
  introOpenRef.current = introOpen;
  useEffect(() => {
    const quiet = () => {
      if (!introOpenRef.current) releaseMediaAudioSession();
    };
    const hide = () => {
      if (document.visibilityState === 'hidden') quiet();
    };
    document.addEventListener('visibilitychange', hide);
    document.addEventListener('freeze', quiet);
    window.addEventListener('pagehide', quiet);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      document.removeEventListener('freeze', quiet);
      window.removeEventListener('pagehide', quiet);
      window.removeEventListener('blur', hide);
    };
  }, []);
  const stopRef = useRef(stopEverything);
  stopRef.current = stopEverything;

  const goHome = () => {
    stopEverything();
    setScreen('home');
  };

  // A fresh practice test: it opens on its start screen, and the clock starts from there.
  const [drillRun, setDrillRun] = useState(0);
  /** A practice test with its clock running: leaving it is worth asking about. Its start screen and its results are not. */
  const testRunning = () => {
    const d = screen === 'drill' && saved<SavedDrill>(`py-tutor.drill.${account?.id ?? ''}`).load();
    return !!d && !d.done;
  };
  const newDrill = () => {
    runner();
    setDrillResume(null);
    setDrill(buildDrill(drillBank, CONCEPTS.filter((c) => FOCUS.includes(c.id)), Math.random, REVIEW, examProblems));
    setDrillRun((n) => n + 1);
    setScreen('drill');
  };
  // Extra practice: the list of sets, or one set running on the practice test screen (no clock).
  const [extraSet, setExtraSet] = useState<string | null>(null);
  const [extraRun, setExtraRun] = useState(0);
  const extraStore = (id: string) => saved<SavedDrill>(`py-tutor.final.${account?.id ?? ''}.${id}`);
  const extraBestStore = saved<ExtraBest>(`py-tutor.final-best2.${account?.id ?? ''}`);
  // inside a set: its page (the trace questions and the write-it problems), or the trace questions running
  const [extraTrace, setExtraTrace] = useState(false);
  // part of a set rather than all of it: one topic, the ones just missed, or the Review list
  const [only, setOnly] = useState<string[] | null>(null);
  const openExtra = (id: string | null, trace = false, ids: string[] | null = null) => {
    setOnly(ids);
    if (id) runner();
    stopEverything();
    setExtraSet(id);
    setExtraTrace(!!id && trace);
    setExtraRun((n) => n + 1);
    setScreen('final');
    window.scrollTo(0, 0);
  };
  /** A set's write-it problem, on the Try it screen (it sits on the first lesson of its topic). */
  const openExtraProblem = (more: number) => {
    const t = extraTryIt(more);
    if (!t || !conceptMap[t.problem.concept]?.lessons[0]) return;
    track('final:write', t.problem.id);
    setExtraSet(t.set.id);
    setExtraTrace(false);
    startLesson(t.problem.concept, 0, more);
  };
  /** Which of a set's write-it problems have passed their tests (the passing code is kept on this device). */
  const extraPassed = (more: number) => {
    const t = extraTryIt(more);
    const sub0 = t && conceptMap[t.problem.concept]?.lessons[0]?.subskill;
    return !!progressRef.current.extraPassed?.[more] || (!!t && sub0 !== undefined && !!passedStore(account?.id ?? '', t.problem.concept, `${sub0}~more${more}`).load());
  };
  const extraBest = (): ExtraBest => ({ ...extraBestStore.load(), ...progressRef.current.extraBest });
  // Scores and ticks earned before they were saved to the account are copied up from this device.
  useEffect(() => {
    if (screen !== 'final' || !account) return;
    let p = progressRef.current;
    for (const [id, b] of Object.entries(extraBestStore.load() ?? {})) p = withExtraBest(p, id, b.right, b.total);
    for (const set of extraSets) for (const t of extraTryItsOf(set.id)) if (extraPassed(t.more)) p = withExtraPassed(p, t.more);
    if (p !== progressRef.current) setProgress(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, account?.id]);
  const [hype, setHype] = useState(() => {
    try {
      return localStorage.getItem('py-tutor.voice') === 'hype';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    setTutorMemory(
      () => ({
        style: hype ? 'hype' : undefined,
        slips: Object.entries(progressRef.current.slips ?? {}).sort((a, b) => b[1].at - a[1].at).slice(0, 12).map(([key, s]) => ({ key, note: s.note, n: s.n })),
      }),
      (concept, slip) => setProgress(withSlip(progressRef.current, concept as ConceptId, slip)),
    );
  }, [hype, setProgress]);
  const testMe = async (topic: string, concept: ConceptId) => {
    const user = account?.id ?? '';
    try {
      track('made:ask', concept);
      const level = nextLevel(user, (more) => !!passedStore(user, madeByNumber(user, more)!.problem.concept, `${conceptMap[madeByNumber(user, more)!.problem.concept]!.lessons[0]!.subskill}~more${more}`).load());
      const made = await makeProblem(user, topic, concept, level, (code, tests) => runner().grade(code, tests, concept === 'exceptions' ? ['try'] : []));
      stopEverything();
      startLesson(concept, 0, made.more);
    } catch (e) {
      const m = (e as Error).message;
      return m === 'cap' ? 'You’ve used today’s AI help. It resets tomorrow.' : m;
    }
  };
  const toReview = reviewIds(progress).filter((id) => QUESTIONS.has(id));
  const openReview = () => {
    track('final:set', 'mine');
    openExtra('mine', true, toReview.slice(0, 30));
  };
  const marks = useMemo(
    () => ({
      starred: (id: string) => !!progress.qstars?.[id]?.on,
      toggle: (id: string) => {
        const on = !progressRef.current.qstars?.[id]?.on;
        track(on ? 'star:on' : 'star:off', id);
        setProgress(withQuestionStar(progressRef.current, id, on));
      },
      answered: (id: string, correct: boolean) => award(withAnswer(progressRef.current, id, correct), { answer: correct }, screen === 'bite'),
    }),
    [progress.qstars, setProgress, award, screen],
  );
  // Short lessons: a stone on the path opens the next of its three parts. Parts 1 and 3 are short screens; part 2 is
  // the lesson's own Try it. Where they were inside a part is kept on this device.
  const [bite, setBite] = useState<{ concept: ConceptId; index: number; part: number; run: number } | null>(null);
  const biteAt = saved<{ key: string; at: number; kept?: PartKept }>(`py-tutor.bite.${account?.id ?? ''}`);
  /** Which of part 1's questions were right first time, so the last part can give the lesson's whole Quick check score. */
  const biteClean = saved<Record<string, string[]>>(`py-tutor.bite-clean.${account?.id ?? ''}`);
  // a tab left open past midnight moves on to the new day by itself
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const look = () => setToday(dayKey());
    const every = setInterval(look, 30_000);
    window.addEventListener('focus', look);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(every);
      window.removeEventListener('focus', look);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  // whether today already counted when this part was opened (its last screen shows the streak growing or not)
  const biteDay = useRef(false);
  // today's points, quest and freezes when it was opened, so the last screen can say what this part added
  const biteFrom = useRef<Progress>(progress);
  const openBite = (concept: ConceptId, index: number, part: number) => {
    biteDay.current = !!progressRef.current.days?.[dayKey()];
    biteFrom.current = progressRef.current;
    track('bite:start', `${concept}:${part}`);
    runner();
    stopEverything();
    setBite({ concept, index, part, run: Date.now() });
    setScreen('bite');
    window.scrollTo(0, 0);
  };
  /** The lesson's Try it, as part 2. */
  const openWrite = (concept: ConceptId, index: number) => {
    const s = startLesson(concept, index);
    s.goTo('doit');
    setWriteMode(true);
    return s;
  };
  /** A stone on the path: the next part of that lesson; a finished lesson opens whole, to look back over. */
  const openStone = (concept: ConceptId, index: number) => {
    const lesson = conceptMap[concept]?.lessons[index];
    if (!lesson) return;
    const done = partsDone(progressRef.current, concept, lesson.subskill);
    if (done >= PARTS) startLesson(concept, index);
    else if (done + 1 === WRITE_PART) openWrite(concept, index);
    else openBite(concept, index, done + 1);
  };
  // The big moments: after a finished part, at most one of them on the way to wherever they were going.
  const [moment, setMoment] = useState<{ m: Moment; pieces?: number; go: () => void } | null>(null);
  const [game, setGame] = useState<{ n: number; back: () => void } | null>(null);
  const showMoment = (m: Moment, go: () => void) => {
    track(`moment:${m.kind}`);
    if (m.kind === 'chest') loadChest();
    if (m.kind === 'version') runner();
    stopEverything();
    // reaching a goal pays whether or not they stay to see it
    if (m.kind === 'aim-met') setProgress(meetAim(progressRef.current));
    setMoment({ m, go });
    setScreen('moment');
    window.scrollTo(0, 0);
  };
  /** Leave a finished part: by way of a moment, if one is due. */
  const leave = (go: () => void) => {
    const p = progressRef.current, s = streak(p.days, undefined, frozenBank(p));
    const m = nextMoment(p, CONCEPTS, { streak: s.count, doneToday: s.doneToday, spent: s.spent[s.spent.length - 1] });
    if (m) showMoment(m, go);
    else go();
  };
  const openProfile = () => {
    track('profile:open');
    runner();
    stopEverything();
    setScreen('profile');
    window.scrollTo(0, 0);
  };
  useEffect(() => wear(progress.wear?.hat), [progress.wear?.hat]);
  const playGame = (n: number, back: () => void) => {
    track('game:play', String(n));
    runner();
    stopEverything();
    setGame({ n, back });
    setScreen('game');
    window.scrollTo(0, 0);
  };
  // Practice opened from the cheat sheet goes back to the cheat sheet; from anywhere else, back to Home.
  const [practiceFrom, setPracticeFrom] = useState<'home' | 'cheat'>('home');
  const [cheatRestore, setCheatRestore] = useState(false);
  const backToCheat = () => {
    setCheatRestore(true);
    setScreen('cheat');
  };
  const openPractice = (id: ConceptId, from: 'home' | 'cheat' = 'home') => {
    track('practice:start', id);
    setPractice(id);
    setPracticeFrom(from);
    setScreen('practice');
  };

  // Closing the page in the middle of a lesson and opening the site again lands back in that lesson, on the step
  // he was on (the lesson itself restores its step, code, conversation and input).
  const reopened = useRef('');
  useEffect(() => {
    if (!unlocked || !account || reopened.current === account.id) return;
    reopened.current = account.id;
    const o = openStore(account.id).load();
    const c = o && Object.hasOwn(conceptMap, o.concept) ? conceptMap[o.concept as ConceptId] : undefined;
    // a practice test in progress comes first: its clock is still running
    const d = saved<SavedDrill>(`py-tutor.drill.${account.id}`).load();
    // finished a while ago: its results have been seen, and the best score is on the Practice test card
    if (d?.done && Date.now() > d.end + 6 * 3_600_000) saved<SavedDrill>(`py-tutor.drill.${account.id}`).clear();
    else if (d?.drill?.short && Array.isArray(d.codes) && d.codes.length === d.drill.coding?.length && typeof d.end === 'number' && screen === 'home') {
      runner();
      setDrillResume(d);
      setDrill(d.drill);
      setScreen('drill');
      return;
    }
    // an Extra practice set that was running: its answers were kept, so go straight back to them
    if (o?.extra && extraSets.some((x) => x.id === o.extra) && screen === 'home') return openExtra(o.extra, true);
    if (o && c && Number.isInteger(o.index) && c.lessons[o.index] && screen === 'home') {
      if (o.bite && o.bite !== WRITE_PART && o.bite <= PARTS) {
        // the page was closed on a part's last screen: it is done, so Home is the place to be
        if (partsDone(progressRef.current, c.id, c.lessons[o.index]!.subskill) < o.bite) openBite(c.id, o.index, o.bite);
        return;
      }
      startLesson(c.id, o.index);
      if (o.write) setWriteMode(true); // it was part 2 of a short lesson, not the whole lesson
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, account]);
  useEffect(() => {
    if (!unlocked || !account || reopened.current !== account.id) return;
    const store = openStore(account.id);
    // a Extra practice problem only borrows a lesson's screen: a reload must not reopen that lesson
    if (screen === 'lesson' && session && !isExtraMore(session.state.more)) store.save({ concept: session.concept.id, index: session.state.lessonIndex, write: writeMode });
    else if (screen === 'bite' && bite) store.save({ concept: bite.concept, index: bite.index, bite: bite.part });
    else if (screen === 'final' && extraSet && extraTrace && !only) store.save({ concept: '', index: 0, extra: extraSet });
    else if (screen === 'home' || screen === 'lesson' || screen === 'final') store.clear();
  }, [screen, session, unlocked, account, writeMode, bite, extraSet, extraTrace, only]);

  // Passing the lesson's own Try it is part 2 of its three parts.
  const passedStep = !!session && !extraNow && (state?.more ?? 0) === 0 && (state?.step === 'check' || state?.step === 'mastered');
  useEffect(() => {
    if (!passedStep || !session) return;
    const p = withPart(progressRef.current, session.concept.id, session.lesson.subskill, WRITE_PART);
    if (p === progressRef.current) return;
    // their first program and their latest one stay with the account, for their profile
    const mine = { code: session.state.code.slice(0, PROGRAM_MAX), key: `${session.concept.id}/${session.lesson.subskill}`, at: Date.now() };
    award({ ...p, programs: { first: p.programs?.first ?? mine, last: mine } }, { pts: PTS.write, parts: 1, code: 1 });
  }, [passedStep, session, award]);

  const nextSkill = () => {
    if (!session) return;
    const i = session.state.lessonIndex + 1;
    if (i < session.concept.lessons.length) startLesson(session.concept.id, i);
    else {
      const ci = conceptOrder.indexOf(session.concept.id);
      const nextC = conceptOrder[ci + 1];
      toast.success(`${session.concept.title} done.`);
      if (nextC && conceptMap[nextC]) startLesson(nextC, firstOpen(progressRef.current, conceptMap[nextC]!));
      else goHome();
    }
  };

  // Browser back / iPhone swipe back: every screen but Home gets one history entry, so going back lands on Home
  // (or back in the lesson, from Visualize) instead of leaving the site.
  const inner = useRef(false);
  const ignorePop = useRef(false);
  const backRef = useRef<() => void>(() => {});
  backRef.current = () => {
    if (feedbackOpen) {
      // Back from the Feedback page lands on the screen under it: an inner screen keeps its history entry; Home has
      // none (the entry Back just used up was the Feedback page's)
      if (screen !== 'home') {
        window.history.pushState({ pyInner: true }, '');
        inner.current = true;
      } else inner.current = false;
      setFeedbackOpen(false);
    } else if (screen === 'final' && extraSet) {
      // the trace questions go back to the set's page (the drill decides); the set's page goes back to the list
      window.history.pushState({ pyInner: true }, '');
      inner.current = true;
      if (extraTrace) window.dispatchEvent(new Event('py-tutor:back'));
      else openExtra(null);
    } else if (screen === 'drill') {
      // the exam decides (it asks first if there are answers); keep the entry until it actually leaves
      window.history.pushState({ pyInner: true }, '');
      inner.current = true;
      window.dispatchEvent(new Event('py-tutor:back'));
    } else if (screen === 'viz') setScreen(viz?.from === 'lesson' && session ? 'lesson' : 'home');
    else if (screen === 'lesson' && session && isExtraMore(session.state.more) && !isMade(session.state.more)) {
      // a Extra practice problem goes back to its set, not Home
      window.history.pushState({ pyInner: true }, '');
      inner.current = true;
      openExtra(extraTryIt(session.state.more)?.set.id ?? null);
    }
    else if (screen === 'practice' && practiceFrom === 'cheat') {
      window.history.pushState({ pyInner: true }, ''); // still on an inner screen: keep its entry
      inner.current = true;
      backToCheat();
    } else goHome();
  };
  useEffect(() => {
    if (!account) return;
    // the Feedback page sits on top of Home, so it needs its own history entry too, or Back would leave the site
    const away = screen !== 'home' || feedbackOpen;
    if (away && !inner.current) {
      window.history.pushState({ pyInner: true }, '');
      inner.current = true;
    } else if (!away && inner.current) {
      inner.current = false;
      ignorePop.current = true;
      window.history.back(); // drop the entry the in-app back button made unnecessary
    }
  }, [screen, account, feedbackOpen]);
  useEffect(() => {
    // Reloaded on an inner screen: the app starts on Home, so step off that leftover entry.
    if ((window.history.state as { pyInner?: boolean } | null)?.pyInner) {
      ignorePop.current = true;
      window.history.back();
    }
    const onPop = (e: PopStateEvent) => {
      if (ignorePop.current) {
        ignorePop.current = false;
        return;
      }
      if (!inner.current) {
        // Forward onto an old inner entry while on Home: there's nothing to show, so go back off it.
        if ((e.state as { pyInner?: boolean } | null)?.pyInner) {
          ignorePop.current = true;
          window.history.back();
        }
        return;
      }
      inner.current = false;
      backRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const cont = useMemo(() => nextLesson(progress), [progress]);
  const contLesson = conceptMap[cont.concept]!.lessons[cont.index];
  const left = useMemo(() => leftOpen(progress, cont), [progress, cont]);

  // First-run tour: home right after signing in; the lesson tour the first time they reach "Try it",
  // when every part it points at is on screen.
  const tourScreen: TourScreen | null = (() => {
    if (!account || tourOff() || cap.open || introOpen) return null;
    void tourTick;
    const done = (s: TourScreen) => tourSeen(account.id, s) || !!account.tours?.includes(s);
    if (screen === 'home' && !done('home')) return 'home';
    if (screen === 'lesson' && state?.step === 'doit' && !done('lesson')) return 'lesson';
    return null;
  })();

  // "What's new" goes to people who already had an account, once: the moment the banner is on screen it is marked as
  // shown on the account (and on this device, in case that request fails), so it never comes back on any device.
  const newsReady = !!account && screen === 'home' && !tourScreen && !introOpen && !cap.open && newsDue(account) && !newsSeenHere(account.id);
  useEffect(() => {
    if (!newsReady || !account) return;
    const id = account.id;
    setNewsFor(id);
    try {
      localStorage.setItem(`py-tutor.news.${id}`, NEWS.id);
    } catch {
      /* blocked storage: the account still remembers */
    }
    setAccount((a) => (a && a.id === id ? { ...a, news: NEWS.id } : a));
    void newsSeen(NEWS.id).catch(() => undefined);
  }, [newsReady, account]);

  // Each visit to a screen gets a new key, so going back to a screen that is still fading out opens a fresh copy
  // of it instead of reusing the leaving one (which the page transition has pinned and hidden).
  const visitRef = useRef({ screen, n: 0 });
  if (visitRef.current.screen !== screen) visitRef.current = { screen, n: visitRef.current.n + 1 };
  const visit = visitRef.current.n;

  if (unlocked === null) return <div className="min-h-dvh bg-paper" />; // the start-up screen (index.html) covers this
  // (also on the sign-in screen, for "Your sign-in ran out")
  const toaster = (
    <Toaster
      position="bottom-center"
      toastOptions={{ style: { fontFamily: 'var(--font-ui)', background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)' } }}
    />
  );
  if (unreached && !unlocked && !resetLink) return <Unreached busy={unreached === 'trying'} onRetry={boot} />;
  if (!unlocked || resetLink)
    return (
      <>
        <AuthScreen
          resetToken={resetLink}
          onResetClosed={() => setResetLink(null)}
          onSignedIn={async (u) => {
            await enter(u);
            setResetLink(null);
          }}
          run={(code, files) => runner().run(code, [], files, false)} warm={() => void runner()} />
        {toaster}
      </>
    );

  const newsBanner = account && newsFor === account.id ? <WhatsNewBanner onOpen={() => { track('whatsnew:banner'); setNewsOpen(true); }} onDismiss={() => setNewsFor(null)} /> : null;

  // What he was doing, for a feedback report: which screen and lesson, and (only if he leaves the box ticked) his
  // code and the last few messages with the tutor.
  const feedbackContext = (): FeedbackContext => {
    const inLesson = screen === 'lesson' && session && state;
    return {
      where: { screen, concept: inLesson ? session.concept.id : undefined, subskill: inLesson ? session.lesson.subskill : undefined, step: inLesson ? state.step : undefined },
      details: inLesson
        ? { code: state.code, turns: state.turns.filter((t) => !t.scripted && t.text).slice(-8).map((t) => ({ role: t.role, text: t.text })) }
        : undefined,
    };
  };

  const dayNow = streak(progress.days, undefined, frozenBank(progress));
  const quest = questFor(today);
  const allDone = CONCEPTS.every((c) => unitDone(progress, CONCEPTS, c.id));
  const firstName = account?.name?.trim().split(/\s+/)[0];
  const doneCount = CONCEPTS.reduce((n, c) => n + doneIn(progress, c), 0);
  const lessonCount = CONCEPTS.reduce((n, c) => n + c.lessons.length, 0);
  const profile = {
    name: account?.name ?? '',
    username: account?.username ?? '',
    admin: !!account?.admin,
    passkeys: account?.passkeys ?? 0,
    google: account?.google ?? null,
    onConnectGoogle: googleOn ? () => setConnectGoogle(true) : undefined,
    usage,
    done: doneCount,
    total: lessonCount,
    points: totalPoints(progress),
    onPassword: () => setPasswordOpen(true),
    picture: account?.picture ?? null,
    onAddPasskey: async () => {
      try {
        setAccount(await addPasskey());
        toast.success('Passkey added. Next time, sign in with Face ID or Touch ID.');
      } catch (e) {
        if (!['NotAllowedError', 'AbortError'].includes((e as Error).name)) toast.error('The passkey couldn’t be added. Try again.');
      }
    },
    onRemovePasskeys: async () => {
      if (!window.confirm('Remove your passkey? You’ll sign in with your password, and you can add a new passkey after.')) return;
      try {
        setAccount(await removePasskeys());
        toast.success('Passkey removed. You can add a new one from this menu.');
      } catch {
        toast.error('That didn’t work. Try again.');
      }
    },
    onAdmin: () => setScreen('admin'),
    onProfile: () => {
      if (testRunning() && !window.confirm('Leave the practice test? Your answers so far will be lost.')) return;
      openProfile();
    },
    onOpen: () =>
      void me().then((m) => {
        if (!m) return;
        setUsage(m.usage);
        setFeedbackNew(m.feedbackNew ?? 0);
      }),
    feedbackNew,
    hype,
    onVoice: () => {
      const on = !hype;
      setHype(on);
      try {
        localStorage.setItem('py-tutor.voice', on ? 'hype' : 'plain');
      } catch {
        /* storage blocked: it lasts until the page closes */
      }
    },
    onFeedback: () => {
      track('feedback:open');
      session?.interrupt();
      setFeedbackOpen(true);
    },
    onWhatsNew: () => {
      track('whatsnew:menu');
      setNewsOpen(true);
    },
    onReplayTour: () => {
      if (!account) return;
      track('tour:replay');
      if (testRunning() && !window.confirm('Leave the practice test? Your answers so far will be lost.')) return;
      resetTour(account.id);
      setAccount((a) => (a ? { ...a, tours: [] } : a));
      void tourReset().catch(() => undefined);
      goHome();
      setTourTick((n) => n + 1);
    },
    onDeleteAccount: () => setDeleting(true),
    onSignOut: async () => {
      stopEverything();
      await flushProgress(); // anything still waiting to upload belongs to this account
      await remindOffHere().catch(() => undefined); // this device stops getting their reminders
      await signOut(); // finish signing out first, so a quick sign-in right after can't have its new session cleared
      try {
        localStorage.removeItem(SIGNED_IN); // the other tabs sign out too
      } catch {
        /* storage blocked */
      }
      setAccount(null);
      setProgressUser('');
      setScreen('home');
      setUnlocked(false);
    },
  };

  return (
    <ProfileContext.Provider value={profile}>
      <MarksContext.Provider value={marks}>
      {deleting && account && (
        <DeleteAccount
          name={account.name}
          username={account.username}
          mastered={doneCount}
          onCancel={() => setDeleting(false)}
          onDelete={async () => {
            const id = account.id;
            stopEverything();
            await flushProgress(); // what he has earned reaches the account first, so a restore brings all of it back
            const { restoreUntil } = await deleteAccount(account.username); // throws if it didn't happen
            // nothing of theirs stays on this device either: saved progress, code drafts, half-finished quizzes
            try {
              flushSaved();
              for (const k of Object.keys(localStorage)) if (id && k.startsWith('py-tutor.') && k.includes(id)) localStorage.removeItem(k);
            } catch {
              /* storage blocked */
            }
            await forgetLocalProgress();
            return restoreUntil;
          }}
          onRestore={async () => {
            await restoreAccount();
          }}
          // either way the page starts again clean: signed out at the sign-in screen, or signed back in
          onLeave={() => window.location.replace('/')}
        />
      )}
      <AnimatePresence initial={false}>
      {screen === 'home' && (
        <Reveal key={`home-${visit}`}>
        <HomeScreen
          key={homeKey}
          name={account?.name}
          touring={tourScreen === 'home'}
          returning={returning}
          concepts={CONCEPTS}
          progress={progress}
          subskills={SUBSKILLS}
          onContinue={() => openStone(cont.concept, cont.index)}
          left={left ? { title: conceptMap[left.concept]!.lessons[left.index]!.title, onOpen: () => openStone(left.concept, left.index) } : undefined}
          onLesson={(id, index) => openStone(id, index)}
          onFull={(id, index) => startLesson(id, index)}
          onAsk={(text) => {
            track('home:ask');
            setAskFromHome(true);
            const s = startLesson(cont.concept, cont.index);
            void s.say(text);
          }}
          onStart={(id) => {
            const c = conceptMap[id]!;
            // the lesson he stopped in, in this topic; otherwise the first one still open
            const spot = progress.spots?.[id];
            const at = spot ? c.lessons.findIndex((l) => l.subskill === spot.subskill) : -1;
            startLesson(id, at >= 0 && !isDone(progress, id, spot!.subskill) ? at : firstOpen(progress, c));
          }}
          onDrill={() => {
            track('drill:start');
            newDrill();
          }}
          tutorExtras={
            <>
              <MixUps slips={repeatSlips(progress)} onTest={(s) => void testMe(s.note, s.concept).then((failed) => failed && toast.message(failed))} onDismiss={(key) => setProgress(withoutSlip(progressRef.current, key))} />
              <TestMe topics={CONCEPTS.map((c) => ({ id: c.id, title: c.title }))} initial={progress.last?.concept ?? 'dictionaries'} onMake={testMe} />
            </>
          }
          today={{
            streak: dayNow.count,
            doneToday: dayNow.doneToday,
            week: week(progress.days, undefined, frozenBank(progress)),
            part: nextPart(progress, cont.concept, contLesson.subskill),
            lesson: contLesson.title,
            away: awayDays(progress.days, today),
            freezes: dayNow.bank,
            quest: { title: quest.title, have: quest.have(tallyOf(progress, today)), of: quest.of },
            aim: aimNow(progress)?.n,
            onAim: () => showMoment({ kind: 'aim', after: progress.aim?.at ?? 0 }, goHome),
            version: version(progress, CONCEPTS),
            onPlay: () => playGame(version(progress, CONCEPTS).major, goHome),
            snow: winter() ? { n: snowPieces(progress), onOpen: () => showMoment({ kind: 'snow' }, goHome) } : undefined,
            onOpen: () => openStone(cont.concept, cont.index),
          }}
          opened={CONCEPTS.filter((c) => chestOpened(progress, c.id)).map((c) => c.id)}
          onChest={(id) => {
            if (chestOpened(progressRef.current, id)) return;
            showMoment({ kind: 'chest', unit: id }, goHome);
          }}
          review={toReview.length}
          testBest={progress.extraBest?.[PRACTICE_TEST]}
          onReview={openReview}
          onExtra={() => {
            track('final:open');
            openExtra(null);
          }}
          starred={starredKeys(progress).flatMap((s) => {
            const c = conceptMap[s.concept];
            const index = c ? c.lessons.findIndex((l) => l.subskill === s.subskill) : -1;
            if (!c || index < 0 || (s.more && !hasMore(c.lessons[index]!, s.more) && !madeByNumber(account?.id ?? '', s.more))) return []; // a problem that no longer exists
            const made = madeByNumber(account?.id ?? '', s.more);
            if (made) return [{ key: s.key, title: made.title, topic: 'Test me', extra: 0, mastered: false }];
            const fin = extraTryIt(s.more);
            if (fin) return [{ key: s.key, title: fin.title, topic: fin.set.title, extra: 0, mastered: false }];
            return [{ key: s.key, title: c.lessons[index]!.title, topic: c.title, extra: s.more, mastered: sub(progress, s.concept, s.subskill).mastered }];
          })}
          onRedo={(key) => {
            const s = starredKeys(progressRef.current).find((x) => x.key === key);
            const c = s && conceptMap[s.concept];
            const index = c ? c.lessons.findIndex((l) => l.subskill === s!.subskill) : -1;
            if (!s || !c || index < 0) return;
            track('star:redo', key);
            // straight to Try it with the starter code: written again from scratch
            if (isExtraMore(s.more)) setExtraSet(extraTryIt(s.more)?.set.id ?? null);
            const session = startLesson(s.concept, index, s.more);
            session.goTo('doit');
            session.startOver();
          }}
          onUnstar={(key) => {
            track('star:off', key);
            setProgress(withStar(progressRef.current, key, false));
          }}
          onCheatSheet={() => {
            track('cheat:open');
            setCheatRestore(false);
            setScreen('cheat');
          }}
          onVisualize={() => openViz('home')}
          onPractice={openPractice}
          news={newsBanner}
          next={cont}
          continueLabel={`${progress.updatedAt ? 'Continue' : 'Start'}: ${contLesson.title.charAt(0).toLowerCase()}${contLesson.title.slice(1)}`}
        />
        </Reveal>
      )}

      {screen === 'lesson' && session && state && (
        <Reveal key={`lesson-${session.concept.id}-${session.state.lessonIndex}-${session.state.more ?? 0}-${visit}`}>
        <LessonScreen
          startAsk={askFromHome}
          session={state}
          concept={session.concept}
          programInput={programInput}
          onProgramInputChange={setProgramInput}
          onCodeChange={(c) => session.setCode(c)}
          onStartOver={() => session.startOver()}
          onClearChat={() => {
            track('chat:clear', `${session.concept.id}/${session.lesson.subskill}`);
            const before = session.clearChat();
            toast('Chat cleared', { action: { label: 'Undo', onClick: () => session.restoreChat(before) }, duration: 6000 });
          }}
          onStop={() => session.interrupt()}
          editableAt={session.editable?.at}
          onRetry={(at) => void session.retry(at)}
          onEdit={(at) => session.takeBack(at)}
          feedbackContext={feedbackContext}
          onFeedbackSent={(at) => session.feedbackSent(at)}
          onRun={() => void session.run(programInput)}
          onAnswerInput={(line) => {
            // the program stopped at an input(): what he typed joins the input box and the program runs again
            const lines = [...(programInput === '' ? [] : programInput.split('\n')), line];
            setProgramInput(lines.join('\n'));
            void session.run(lines);
          }}
          onCheck={() => void session.check()}
          onExplainCheck={() => void session.explainCheck()}
          onSend={(t, extra) => void session.say(t, extra)}
          draftKey={`py-tutor.msg.${account?.id ?? ''}.${session.concept.id}.${session.lesson.subskill}`}
          onStep={(dir) => {
            if (dir === 'back') session.back();
            else if (madeNow) goHome();
            else if (extraNow) openExtra(extraNow.set.id);
            else if (state.step === 'check' || state.step === 'mastered' || state.step === 'quiz') nextSkill();
            else session.next();
          }}
          onHint={() => void session.hint()}
          more={extraNow ? undefined : { on: state.more ?? 0, of: moreFor(conceptMap[session.concept.id]!.lessons[state.lessonIndex]!).length, ownPassed: !!passedStore(account?.id ?? '', session.concept.id, session.lesson.subskill).load() }}
          extra={
            extraNow && {
              set: extraNow.set.title,
              made: !!madeNow,
              title: extraNow.title,
              on: extraNow.on,
              of: extraNow.of,
              // "op-37a" then "op-37b": the next problem is Part B of this question
              nextLabel: (() => {
                const next = extraTryItsOf(extraNow.set.id)[extraNow.on]?.problem.id;
                const here = /^(.*\d)a$/.exec(extraNow.problem.id);
                return here && next === `${here[1]}b` ? 'On to Part B' : undefined;
              })(),
              layout: extraNow.problem.layout,
              note: extraNow.problem.note,
              onGo: (n) => {
                const next = extraTryItsOf(extraNow.set.id)[n - 1];
                if (next) openExtraProblem(next.more);
              },
              onSet: () => (madeNow ? goHome() : openExtra(extraNow.set.id)),
              parts: extraParts(extraNow),
            }
          }
          starred={!!progress.stars?.[starKey(session.concept.id, session.lesson.subskill, state.more ?? 0)]?.on}
          onStar={() => {
            const key = starKey(session.concept.id, session.lesson.subskill, state.more ?? 0);
            const on = !progressRef.current.stars?.[key]?.on;
            track(on ? 'star:on' : 'star:off', key);
            setProgress(withStar(progressRef.current, key, on));
            toast(on ? 'Starred. It’s on Home under Redo later.' : 'Star taken off.', { duration: 3000 });
          }}
          onMore={extraNow ? undefined : (n) => {
            if (n) track('more:open', `${session.concept.id}/${session.lesson.subskill}`);
            startLesson(session.concept.id, state.lessonIndex, n);
          }}
          onBack={goHome}
          lessons={extraNow ? undefined : {
            done: conceptMap[session.concept.id]!.lessons.map((l) => isDone(progress, session.concept.id, l.subskill)),
            onOpen: (i) => {
              if (i === state.lessonIndex && !state.more) return;
              track('lesson:pick', `${session.concept.id}/${conceptMap[session.concept.id]!.lessons[i]!.subskill}`);
              startLesson(session.concept.id, i);
            },
          }}
          onJump={(t) => session.goTo(t)}
          onTrace={() => session.traceExample()}
          slideStart={spotFor(progress, session.concept.id, session.lesson.subskill)?.slide ?? 0}
          onSlide={(i) => {
            const next = withSlide(progressRef.current, session.concept.id, session.lesson.subskill, i);
            if (next !== progressRef.current) setProgress(next);
          }}
          quizSaveKey={`py-tutor.quiz.${account?.id ?? ''}.${session.concept.id}.${session.lesson.subskill}`}
          quiz={extraNow ? [] : quizFor(session.concept.id, session.lesson.subskill)}
          quizHelp={(q, mode, given, onText, signal, extra) => quizHelp({ concept: session.concept.id, subskill: session.lesson.subskill }, q, mode, given, onText, signal, extra)}
          onQuizScore={(right, of) => {
            const pts = quizPoints(quizScore(progressRef.current, session.concept.id, session.lesson.subskill), right, of);
            const p = recordQuiz(progressRef.current, session.concept.id, session.lesson.subskill, right, of);
            // the whole lesson's Quick check is every question the short parts ask, so with Try it passed the lesson is done
            award(withToday(partsDone(p, session.concept.id, session.lesson.subskill) >= WRITE_PART ? withPart(p, session.concept.id, session.lesson.subskill, PARTS) : p), { pts });
          }}
          nextPart={
            !writeMode || extraNow || madeNow || (state.more ?? 0) > 0 || partsDone(progress, session.concept.id, session.lesson.subskill) >= PARTS
              ? undefined
              : (() => {
                  const part = PARTS;
                  return { label: `Next: ${PART_NAMES[part - 1]}`, part: WRITE_PART, go: () => openBite(session.concept.id, state.lessonIndex, part) };
                })()
          }
          quizDoneLabel={session.hasNextLesson ? 'Next skill' : conceptOrder[conceptOrder.indexOf(session.concept.id) + 1] ? 'Next topic' : 'Back to Home'}
          onVisualize={(code, files) => openViz('lesson', { code, files, stdin: programInput, from: extraNow ? extraNow.title : session.lesson.title })}
        />
        </Reveal>
      )}

      {screen === 'practice' && practice && conceptMap[practice] && (
        <Reveal key={`practice-${practice}-${visit}`}>
          <PracticeScreen onFinish={(right) => awardSet(progressRef.current, right)} ahead={doneIn(progress, conceptMap[practice]!) < conceptMap[practice]!.lessons.length} concept={conceptMap[practice]!} questions={PRACTICE[practice]} onExit={practiceFrom === 'cheat' ? backToCheat : goHome} backLabel={practiceFrom === 'cheat' ? 'Cheat sheet' : 'Home'} saveKey={`py-tutor.practice.${account?.id ?? ''}.${practice}`}
            help={(q, mode, given, onText, signal, extra) => quizHelp({ concept: practice, subskill: QUIZ_LESSON[q.id] ?? conceptMap[practice]!.lessons[0].subskill }, q, mode, given, onText, signal, extra)}
          />
        </Reveal>
      )}

      {screen === 'final' && !extraSet && (
        <Reveal key={`final-list-${extraRun}-${visit}`}>
          <ExtraPracticeScreen
            sets={extraSets}
            best={extraBest()}
            inProgress={(id) => !!extraStore(id).load()}
            written={(id) => extraTryItsOf(id).filter((t) => extraPassed(t.more)).length}
            onOpen={(id) => {
              track('final:set', id);
              openExtra(id);
            }}
            onExit={goHome}
          />
        </Reveal>
      )}

      {screen === 'final' && extraSet && !extraTrace && (() => {
        const set = extraSets.find((x) => x.id === extraSet);
        if (!set) return null;
        return (
          <Reveal key={`final-set-${set.id}-${extraRun}-${visit}`}>
            <ExtraSetScreen
              set={set}
              problems={extraTryItsOf(set.id).map((t) => ({ more: t.more, title: t.title, topic: conceptMap[t.problem.concept]?.title ?? '', passed: extraPassed(t.more), starred: !!progress.stars?.[starKey(t.problem.concept, conceptMap[t.problem.concept]?.lessons[0]?.subskill ?? '', t.more)]?.on }))}
              best={extraBest()[set.id]}
              traceInProgress={!!extraStore(set.id).load()}
              onTrace={(topic) => {
                track('final:trace', set.id);
                openExtra(set.id, true, topic ? set.short.filter((q) => q.concept === topic).map((q) => q.id) : null);
              }}
              topics={CONCEPTS.map((c) => ({ id: c.id, title: c.title, n: set.short.filter((q) => q.concept === c.id).length })).filter((t) => t.n)}
              onProblem={openExtraProblem}
              onBack={() => openExtra(null)}
              onHome={goHome}
            />
          </Reveal>
        );
      })()}

      {screen === 'bite' && bite && (() => {
        const concept = conceptMap[bite.concept];
        const lesson = concept?.lessons[bite.index];
        if (!concept || !lesson) return null;
        const key = `${concept.id}/${lesson.subskill}`;
        const questions = quizFor(concept.id, lesson.subskill);
        const mine = new Set(questions.map((q) => q.id));
        // one question from an earlier lesson that was missed or starred opens the last part
        const warm = bite.part === PARTS ? toReview.map((id) => QUESTIONS.get(id)).find((q) => q && !mine.has(q.id)) : undefined;
        const keptAt = biteAt.load();
        const was = biteFrom.current;
        const tally = tallyOf(progress, today);
        return (
          <Reveal key={`bite-${key}-${bite.part}-${bite.run}`}>
            <BiteScreen
              concept={concept}
              lesson={lesson}
              part={bite.part}
              earned={{
                pts: Math.max(0, tally.pts - tallyOf(was, today).pts),
                quest: { title: quest.title, have: Math.min(quest.of, quest.have(tally)), of: quest.of, justDone: !!tally.quest && !tallyOf(was, today).quest },
              }}
              mine={(() => {
                const code = passedStore(account?.id ?? '', concept.id, lesson.subskill).load();
                const typed = sampleInputFor(lesson);
                return code?.trim() ? { code, run: () => runner().run(code, typed ? typed.split('\n') : [], runFilesFor(lesson, 'doit'), false) } : undefined;
              })()}
              snow={
                winter() && partsDone(progress, concept.id, lesson.subskill) >= bite.part
                  ? { n: snowPieces(progress), added: snowPieces(progress) > snowPieces(was), onOpen: () => showMoment({ kind: 'snow' }, () => (bite.part < PARTS ? openStone(concept.id, bite.index) : goHome())) }
                  : undefined
              }
              name={firstName}
              perfect={isPerfect(progress.quiz?.[concept.id]?.[lesson.subskill])}
              questions={questions}
              warmup={warm}
              startAt={keptAt?.key === `${key}/${bite.part}` ? keptAt.at : 0}
              kept={keptAt?.key === `${key}/${bite.part}` ? keptAt.kept : undefined}
              streak={dayNow.count}
              doneToday={biteDay.current}
              week={week(progress.days, undefined, frozenBank(progress))}
              files={runFilesFor(lesson)}
              run={(code, files) => runner().run(code, [], files, false)}
              onAt={(at, kept) => biteAt.save({ key: `${key}/${bite.part}`, at, kept })}
              onDone={(score) => {
                biteAt.clear();
                track('bite:done', `${concept.id}:${bite.part}`);
                const isNew = partsDone(progressRef.current, concept.id, lesson.subskill) < bite.part;
                let p = withPart(withDay(progressRef.current, dayKey(), key), concept.id, lesson.subskill, bite.part);
                // where Continue goes from here (a lesson jumped to on the path becomes the one being worked on)
                if (bite.part === 1) p = withLast(p, concept.id, lesson.subskill, 'define');
                if (bite.part === 1) biteClean.save({ ...biteClean.load(), [key]: score.clean });
                if (bite.part === PARTS && questions.length) {
                  // the lesson's Quick check score: both halves, right on the first go
                  const first = (biteClean.load() ?? {})[key];
                  const right = new Set([...(first ?? []), ...score.clean].filter((id) => mine.has(id))).size;
                  if (first) p = recordQuiz(p, concept.id, lesson.subskill, right, questions.length);
                }
                const clean = score.of > 0 && score.firstTry === score.of;
                // done again after it already counted: no points the second time
                if (isNew) award(p, { pts: PTS.part + (clean ? PTS.clean : 0), parts: 1, clean: clean ? 1 : 0 }, true);
                else setProgress(p);
              }}
              onNext={() =>
                leave(() => {
                  if (bite.part + 1 === WRITE_PART) openWrite(concept.id, bite.index);
                  else if (bite.part < PARTS) openBite(concept.id, bite.index, bite.part + 1);
                  else if (allDone) goHome();
                  else {
                    const n = nextLesson(progressRef.current);
                    openStone(n.concept, n.index);
                  }
                })
              }
              end={allDone}
              // closed half-way there is nothing to celebrate
              onExit={() => (partsDone(progressRef.current, concept.id, lesson.subskill) >= bite.part && partsDone(biteFrom.current, concept.id, lesson.subskill) < bite.part ? leave(goHome) : goHome())}
            />
          </Reveal>
        );
      })()}

      {screen === 'moment' && moment && (() => {
        const { m, go } = moment;
        const next = () => {
          setProgress(markShown(progressRef.current, momentKey(m)));
          go();
        };
        return (
          <Reveal key={`moment-${momentKey(m)}`}>
            {m.kind === 'lit' ? (
              <Lit name={firstName} onNext={next} />
            ) : m.kind === 'chest' ? (
              <ChestMoment
                key={m.unit}
                title={conceptMap[m.unit]!.title}
                now={chestFor(progress, CONCEPTS, m.unit)}
                onOpen={(level) => {
                  track('chest:open', m.unit);
                  award(openChest(progressRef.current, m.unit, CHESTS[level].pts), {}, true);
                }}
                onNext={next}
              />
            ) : m.kind === 'version' ? (
              <VersionUp
                n={m.n}
                name={firstName}
                onNext={next}
                onPlay={() => {
                  setProgress(markShown(progressRef.current, momentKey(m)));
                  playGame(m.n, go);
                }}
              />
            ) : m.kind === 'aim' ? (
              <AimPick
                have={dayNow.count}
                now={aimNow(progress)?.n}
                options={aimsFrom(dayNow.count)}
                onSkip={next}
                onPick={(n) => {
                  track('aim:pick', String(n));
                  setProgress(withAim(progressRef.current, n));
                  next();
                }}
              />
            ) : m.kind === 'aim-met' || m.kind === 'milestone' ? (
              <Days n={m.n} met={m.kind === 'aim-met'} name={firstName} onNext={next} />
            ) : m.kind === 'saved' ? (
              <Saved n={dayNow.count} when={sayDay(m.day)} left={dayNow.bank} onNext={next} />
            ) : m.kind === 'back' ? (
              <Back
                name={firstName}
                missed={m.missed}
                lessons={doneCount}
                streak={dayNow.count}
                next={!allDone ? conceptMap[cont.concept]?.lessons[cont.index]?.title : undefined}
                onHome={next}
                onNext={() => {
                  setProgress(markShown(progressRef.current, momentKey(m)));
                  openStone(cont.concept, cont.index);
                }}
              />
            ) : m.kind === 'grad' ? (
              <Graduate
                name={firstName}
                lessons={lessonCount}
                units={CONCEPTS.length}
                onNext={next}
                onProfile={() => {
                  setProgress(markShown(progressRef.current, momentKey(m)));
                  openProfile();
                }}
              />
            ) : m.kind === 'picture' ? (
              <Picture n={m.n} onNext={next} />
            ) : (
              <SnowDay pieces={snowPieces(progress)} onNext={snowPieces(progress) >= SNOW.length ? next : go} />
            )}
          </Reveal>
        );
      })()}

      {screen === 'profile' && account && (
        <Reveal key="profile">
          <ProfileScreen
            name={account.name}
            username={account.username}
            picture={profile?.picture}
            onName={() => setNameOpen(true)}
            joined={account.createdAt}
            progress={progress}
            course={CONCEPTS}
            streak={dayNow.count}
            lessons={{ done: doneCount, total: lessonCount }}
            run={(mine) => {
              const [c, sub] = mine.key.split('/');
              const l = conceptMap[c as ConceptId]?.lessons.find((x) => x.subskill === sub), typed = l ? sampleInputFor(l) : '';
              return runner().run(mine.code, typed ? typed.split('\n') : [], l ? runFilesFor(l, 'doit') : undefined, false);
            }}
            onWear={(id) => {
              if (id) track('pip:dress', id);
              setProgress(withHat(progressRef.current, id));
            }}
            onPlay={(n) => playGame(n, openProfile)}
            onStart={() => openStone(cont.concept, cont.index)}
            onHome={goHome}
          />
        </Reveal>
      )}

      {screen === 'game' && game && (
        <Reveal key={`game-${game.n}`}>
          <GameScreen
            n={game.n}
            run={(code, answers, files) => runner().run(code, answers, files, false)}
            files={saved<Record<string, string>>(`py-tutor.game.${account?.id ?? ''}.${game.n}`).load() ?? undefined}
            onFiles={(f) => saved<Record<string, string>>(`py-tutor.game.${account?.id ?? ''}.${game.n}`).save(f)}
            onBack={game.back}
          />
        </Reveal>
      )}

      {screen === 'final' && extraSet && extraTrace && (() => {
        const mine = extraSet === 'mine';
        const set = mine ? { id: 'mine', title: 'Review', short: [...QUESTIONS.values()], coding: [] } : extraSets.find((x) => x.id === extraSet);
        if (!set || !set.short.length) return null;
        const short = only ? only.flatMap((id) => set.short.find((q) => q.id === id) ?? []) : set.short;
        const store = extraStore(only ? `${set.id}.part` : set.id);
        const resume = store.load();
        // the questions always come from the set as it is now (a fixed answer reaches a set already in progress); a
        // saved run is picked up only if it is for exactly these questions. The write-it problems are Try it
        // problems on the set's page now, so a run saved with them in it starts over.
        const fresh = { short, coding: [], minutes: 0 };
        const ids = (d: { short: { id: string }[]; coding: { problem: { id: string } }[] }) => [...d.short.map((q) => q.id), '|', ...d.coding.map((c) => c.problem.id)].join(',');
        const ok = !!resume?.drill?.short && Array.isArray(resume.drill.coding) && Array.isArray(resume.codes) && ids(resume.drill) === ids(fresh);
        return (
          <Reveal key={`final-${set.id}-${extraRun}-${visit}`}>
            <DrillScreen
              drill={fresh}
              practice={{ title: set.title }}
              resume={ok ? { ...resume!, drill: fresh } : null}
              store={store}
              grade={(code, problem) => runner().grade(code, problem.tests, ['*'])}
              onExit={() => (mine ? goHome() : openExtra(set.id))}
              onAgain={() => openExtra(set.id, true, only)}
              onRetry={(ids) => openExtra(set.id, true, ids)}
              onScore={(right, total) => {
                awardSet(progressRef.current, right);
                // part of a set is not a score for the set
                if (only) return;
                const all = extraBestStore.load() ?? {};
                const was = all[set.id];
                if (!was || right >= was.right) extraBestStore.save({ ...all, [set.id]: { right, total } });
                setProgress(withExtraBest(progressRef.current, set.id, right, total));
              }}
              conceptTitle={(id) => conceptMap[id]?.title ?? id}
              tutorWhere={(concept) => ({ concept, subskill: conceptMap[concept]?.lessons[0]?.subskill ?? '' })}
            />
          </Reveal>
        );
      })()}

      {screen === 'drill' && drill && (
        <Reveal key={`drill-${drillRun}-${visit}`}>
        <DrillScreen
          drill={drill}
          onPractice={openPractice}
          onAgain={newDrill}
          onReview={toReview.length ? openReview : undefined}
          grade={(code, problem) => runner().grade(code, problem.tests, ['*'])}
          store={saved<SavedDrill>(`py-tutor.drill.${account?.id ?? ''}`)}
          resume={drillResume}
          onScore={(right, total) => {
            awardSet(progressRef.current, right);
            setProgress(withExtraBest(progressRef.current, PRACTICE_TEST, right, total));
          }}
          onExit={goHome}
          conceptTitle={(id) => conceptMap[id]?.title ?? id}
        />
        </Reveal>
      )}

      {screen === 'viz' && viz && (
        <Reveal key={`viz-${visit}`}>
          <VisualizeScreen
            init={viz.init}
            concepts={CONCEPTS}
            visualize={(code, stdin, files) => runner().visualize(code, stdin, files)}
            backLabel={viz.from === 'lesson' ? 'Back to lesson' : 'Home'}
            onBack={() => setScreen(viz.from === 'lesson' && session ? 'lesson' : 'home')}
          />
        </Reveal>
      )}

      {screen === 'cheat' && (
        <Reveal key={`cheat-${visit}`}>
          <CheatSheetScreen restore={cheatRestore} concepts={CONCEPTS} onBack={goHome} onPractice={(id) => openPractice(id, 'cheat')} />
        </Reveal>
      )}

      {screen === 'admin' && account?.admin && (
        <Reveal key={`admin-${visit}`}>
          <AdminScreen onBack={() => setScreen('home')} onFeedbackRead={setFeedbackNew} />
        </Reveal>
      )}
      </AnimatePresence>

      {feedbackOpen && account && (
        <Dialog.Root open onOpenChange={(o) => !o && setFeedbackOpen(false)}>
          <Dialog.Portal>
            <Dialog.Content
              aria-describedby={undefined}
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                (e.currentTarget as HTMLElement).focus();
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                refocus();
              }}
              onInteractOutside={(e) => e.preventDefault()}
              className="fixed inset-0 z-40 overflow-y-auto bg-paper outline-none"
            >
              <Dialog.Title className="sr-only">Feedback</Dialog.Title>
              <FeedbackScreen onBack={() => setFeedbackOpen(false)} context={feedbackContext} backLabel={screen === 'home' ? 'Home' : 'Back'} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}

      <WhatsNewDialog
        open={newsOpen}
        onClose={() => setNewsOpen(false)}
        onGo={(to) => {
          if (testRunning() && !window.confirm('Leave the practice test? Your answers so far will be lost.')) return;
          setNewsOpen(false);
          setFeedbackOpen(false);
          track('news:go', to);
          stopEverything();
          if (to === 'part') openBite('dictionaries', 0, 1);
          else if (to === 'game') {
            // before version 1.0 there is no game to play yet: the profile shows what each version takes
            const v = version(progressRef.current, CONCEPTS).major;
            if (v) playGame(v, goHome);
            else openProfile();
          }
          else if (to === 'profile') openProfile();
          else if (to === 'name') {
            openProfile();
            setNameOpen(true);
          }
          else {
            try {
              localStorage.setItem('py-tutor.home.view', 'overview');
            } catch {
              /* storage blocked: Home opens on the path, and Overview is one tap away */
            }
            goHome();
            setHomeKey((n) => n + 1);
          }
        }}
      />

      {tourScreen && account && (
        <Tour
          key={`${tourScreen}-${tourTick}`}
          steps={TOUR_STEPS}
          screen={tourScreen}
          onDone={() => {
            markTourSeen(account.id, tourScreen);
            setTourTick((n) => n + 1);
            // on the account too, so another phone or browser doesn't start it over
            const s = tourScreen;
            setAccount((a) => (a && a.id === account.id ? { ...a, tours: [...new Set([...(a.tours ?? []), s])] } : a));
            void tourDone(s).catch(() => undefined);
          }}
        />
      )}

      {introOpen && (
        <Intro
          onDone={() => {
            markIntroSeen();
            setIntroOpen(false);
            void tourDone('intro').catch(() => undefined);
          }}
        />
      )}

      <NameSheet open={nameOpen} account={account} onClose={() => setNameOpen(false)} onChanged={(u) => setAccount((a) => (a && a.id === u.id ? { ...a, ...u } : a))} />
      <PasswordSheet open={passwordOpen} account={account} onClose={() => setPasswordOpen(false)} onChanged={(u) => setAccount((a) => (a && a.id === u.id ? { ...a, ...u } : a))} />
      <CapDialog open={cap.open} usage={cap.usage} onClose={() => setCap({ open: false })} />

      {toaster}
      <Dialog.Root open={connectGoogle} onOpenChange={setConnectGoogle}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm" />
          <Dialog.Content
            // open with focus on the dialog itself, not on "Not now" (Google's button can't take focus first)
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            data-connect-google=""
            className="fixed top-1/2 left-1/2 z-[121] outline-none w-[calc(100%-2rem)] max-w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line-strong bg-surface p-5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] data-[state=open]:animate-[pop-in_220ms_var(--ease-out)]">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-surface-2" aria-hidden="true">
                <GoogleG className="size-6" />
              </span>
              <div className="min-w-0">
                <Dialog.Title className="text-md font-semibold tracking-[-0.01em]">Sign in with Google next time</Dialog.Title>
                <p className="text-sm text-ink-3">Signed in as {account?.username}</p>
              </div>
            </div>
            <Dialog.Description className="mt-4 text-[0.9375rem] leading-relaxed text-ink-2">
              Connect your Google account and you can skip the password. It opens this same account, with all your progress.
            </Dialog.Description>
            <div className="mt-5 flex flex-col gap-2">
              <GoogleButton
                busy={linking}
                onCredential={async (cred, from) => {
                  setLinking(true);
                  try {
                    const { user } = await signInWithGoogle(cred, true);
                    // connected: the wave runs through the dialog from the Google button, then it closes
                    await distortionWave(document.querySelector<HTMLElement>('[data-connect-google]'), { origin: from, tone: 'iridescent' });
                    await new Promise((r) => setTimeout(r, 480)); // let the wave finish before the dialog goes
                    setAccount(user);
                    setConnectGoogle(false);
                    toast.success('Google connected. Next time, choose Sign in with Google.');
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                  setLinking(false);
                }}
              />
              <Dialog.Close asChild>
                <Button variant="ghost" size="lg" className="justify-center">
                  Not now
                </Button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      </MarksContext.Provider>
    </ProfileContext.Provider>
  );
}

/** The chest keeps the level it had when it was won: opening it changes nothing on screen but the chest. */
function ChestMoment({ title, now, onOpen, onNext }: { title: string; now: ReturnType<typeof chestFor>; onOpen: (level: 0 | 1 | 2 | 3) => void; onNext: () => void }) {
  const [c] = useState(now);
  return <Chest title={title} {...c} onOpen={() => onOpen(c.level)} onNext={onNext} />;
}
