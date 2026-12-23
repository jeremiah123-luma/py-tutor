// The big moments. In every one the student runs a line or two of real Python and it makes the thing happen.
import { arrowKeys } from '../ui/focus';
import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { aim as aimDraw, chestUp, COUNT_LEN, days, grad, lift, lit, picture, snowScene, thaw, thumb, wakeUp } from './draw';
import { VERSIONS } from './game';
import { Go, Moment, Program, Quiet, Say, Stage, tint, useRun } from './parts';
import { CHESTS, SNOW } from './rules';
import { DAYS } from '../pip/scenes2';

const LIT = ['streak = 0', 'streak += 1', 'print(streak)'], LIT_MS = [650, 900, 500];
/** The very first day: the student's own line lights the flame. */
export function Lit({ name, onNext }: { name?: string; onNext: () => void }) {
  const r = useRun(LIT_MS);
  return (
    <Moment label="Your streak starts">
      <Stage draw={lit} h={280} ran={r.ran} />
      <Program lines={LIT} at={r.at} out="1" />
      <div className="mt-5" />
      <Say title={r.done ? `Day 1${name ? `, ${name}` : ''}. It’s lit!` : 'Light your streak'} sub={r.done ? 'One part a day adds 1. Miss a day and it’s forgiven, once a week.' : 'Run this and see what line 2 does.'} />
      <Go run={r.at < 0} wait={r.at >= 0 && !r.done} label={r.at < 0 ? 'Run it' : r.done ? 'Continue' : 'Running…'} onClick={r.at < 0 ? r.run : onNext} />
    </Moment>
  );
}

const AIM_NAME: Record<number, string> = { 3: 'a start', 7: 'a week', 14: '2 weeks', 30: 'a month', 50: '50!', 100: '100!' };
/** The goal is the number in range(). */
export function AimPick({ have, now, options, onPick, onSkip }: { have: number; /** the goal they have already */ now?: number; options: number[]; onPick: (n: number) => void; onSkip: () => void }) {
  const [n, setN] = useState(now && options.includes(now) ? now : options[Math.min(1, options.length - 1)]!);
  const ms = useMemo(() => [COUNT_LEN * 1000, 300], []);
  const r = useRun(ms);
  const draw = useMemo(() => aimDraw(n, have), [n, have]);
  const lines = [
    <>
      {tint('for')} day {tint('in')} {tint('range')}(
      <span className="mo-num">
        <b key={n}>{n}</b>
      </span>
      ):
    </>,
    '    learn_python()',
  ];
  return (
    <Moment label="Pick a streak goal">
      <Say title={r.done ? `${n} days it is.` : 'How long can you keep it lit?'} sub={r.done ? `Get there and you earn a streak freeze. ${n - have} to go.` : now && options.includes(now) ? `Your goal is ${now} days. Change the number, or keep it.` : 'Change the number. The loop runs once for each day.'} />
      <Stage draw={draw} h={270} ran={r.ran} />
      <Program lines={lines} at={r.ran === undefined ? -1 : r.done ? 2 : 1} />
      {r.at < 0 ? (
        <div role="radiogroup" aria-label="Days in a row" onKeyDown={arrowKeys} className="mo-picks">
          {options.map((o) => (
            <button key={o} type="button" role="radio" aria-checked={o === n} onClick={() => setN(o)} className="mo-pick">
              {o}
              <small>{AIM_NAME[o] ?? 'days'}</small>
            </button>
          ))}
        </div>
      ) : (
        <div className="h-[4.125rem]" />
      )}
      <Go run={r.at < 0} wait={r.at >= 0 && !r.done} label={r.at < 0 ? 'Run it' : r.done ? 'Continue' : 'Counting…'} onClick={r.at < 0 ? r.run : () => onPick(n)} />
      {r.at < 0 ? <Quiet label="Not now" onClick={onSkip} /> : <div className="h-[3.25rem]" />}
    </Moment>
  );
}

const OPEN = ['chest.open()'], OPEN_MS = [1000];
/** A unit is finished. Which chest it is says how the quick checks went: nothing about it is luck. */
export function Chest({ title, level, perfect, of, onOpen, onNext }: { title: string; level: 0 | 1 | 2 | 3; perfect: number; of: number; onOpen: () => void; onNext: () => void }) {
  const r = useRun(OPEN_MS);
  const draw = useMemo(() => chestUp(level), [level]);
  const { name, pts } = CHESTS[level];
  return (
    <Moment label={`Your ${title} chest`}>
      <Say
        title={r.done ? `+${pts} points` : 'Unit finished!'}
        sub={r.done ? 'And a streak freeze. It covers a day you miss.' : level === 3 ? `Every quick check in ${title} was perfect. That earns the best one, the ${name} chest.` : `${title}: ${perfect} of ${of} quick checks perfect. That earns the ${name} chest.`}
      />
      <Stage draw={draw} h={290} ran={r.ran} />
      <Program lines={OPEN} at={r.at} />
      <Go
        run={r.at < 0}
        wait={r.at >= 0 && !r.done}
        label={r.at < 0 ? 'Run it' : r.done ? 'Continue' : 'Opening…'}
        onClick={() => {
          if (r.at >= 0) return onNext();
          r.run();
          onOpen();
        }}
      />
    </Moment>
  );
}

/** All five versions of the game: the ones earned can be played. */
export function Rungs({ major, left, fresh, onPlay }: { major: number; left: number; /** just earned: picked out */ fresh?: number; onPlay?: (n: number) => void }) {
  return (
    <ol className="mo-rungs">
      {VERSIONS.map((v) => {
        const got = v.n <= major, next = v.n === major + 1;
        return (
          <li key={v.n} className={`${got ? 'got' : 'later'} ${v.n === fresh ? 'new' : ''}`}>
            <b>{v.n}.0</b>
            <span>
              <strong>{v.name}</strong>
              {(v.n === fresh || next) && <small>{next ? `${left} ${left === 1 ? 'lesson' : 'lessons'} to go` : v.adds}</small>}
            </span>
            {got && onPlay && (
              <button type="button" className="mo-play press" aria-label={`Play version ${v.n}.0`} onClick={() => onPlay(v.n)}>
                <Play className="size-3.5" fill="currentColor" strokeWidth={2} aria-hidden="true" />
                Play
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
export function VersionUp({ n, name, onPlay, onNext }: { n: number; name?: string; onPlay: () => void; onNext: () => void }) {
  return (
    <Moment label={`Version ${n}.0`}>
      <Stage draw={lift} h={300} className="mo-lift" />
      <p className="mo-ver">{n}.0</p>
      <Say title={n === 5 ? `Full version${name ? ` of ${name}` : ''}` : `New version of ${name ?? 'you'}`} sub={n === 1 ? 'You know enough to build a game now. It gets better as you do.' : 'Your guessing game just got better, because you did.'} />
      <div className="mo-card mo-new">
        <ol aria-label={`Version ${n} of 5`}>
          {VERSIONS.map((v) => (
            <li key={v.n} className={v.n < n ? 'got' : v.n === n ? 'got now' : ''}>
              {v.n}.0
            </li>
          ))}
        </ol>
        <p>
          <strong>{VERSIONS[n - 1]!.name}</strong>
          {VERSIONS[n - 1]!.adds}
        </p>
      </div>
      <Go run label={`Play version ${n}.0`} onClick={onPlay} />
      <Quiet label="Later" onClick={onNext} />
    </Moment>
  );
}

/** A long streak, or the goal they picked. */
export function Days({ n, met, name, onNext }: { n: number; met?: boolean; name?: string; onNext: () => void }) {
  const draw = useMemo(() => days(n), [n]);
  return (
    <Moment label={`${n} days in a row`}>
      <Stage draw={draw} h={270} />
      <div className="mt-6" />
      <Say title={met ? `You said ${n}. You did ${n}.` : `${n} days in a row${name ? `, ${name}` : ''}!`} sub={met ? 'Here’s your streak freeze. Pick your next goal whenever you like.' : 'That’s a lot of Python.'} />
      <Go label="Continue" onClick={onNext} />
    </Moment>
  );
}

export function Picture({ n, onNext }: { n: number; onNext: () => void }) {
  const draw = useMemo(() => picture(n), [n]);
  const thumbs = useMemo(() => Array.from({ length: 7 }, (_, i) => thumb(i)), []);
  return (
    <Moment label={`Day ${n} picture`}>
      <Stage draw={draw} h={270} />
      <div className="mt-5" />
      <Say title={DAYS[n - 1]!.name} sub={n === 7 ? 'Day 7. That’s all seven, and they’re yours to keep.' : `Your picture for day ${n}. Tomorrow there’s another.`} />
      <div className="mo-week" aria-hidden="true">
        {thumbs.map((d, i) => (i < n ? <Stage key={i} draw={d} w={80} h={80} /> : <span key={i}>{i + 1}</span>))}
      </div>
      <Go label="Continue" onClick={onNext} />
    </Moment>
  );
}

/** Snow days: one piece for every part finished while it snows. */
export function SnowDay({ pieces, onNext }: { pieces: number; onNext: () => void }) {
  const draw = useMemo(() => snowScene(pieces), [pieces]);
  const all = pieces >= SNOW.length;
  return (
    <Moment label="Snow days">
      <Stage draw={draw} h={300} className="mo-snow" />
      <div className="mt-6" />
      <Say title={all ? 'You built Snow Pip!' : pieces ? `You added ${SNOW[pieces - 1]}` : 'Build a snow Pip'} sub={all ? 'One piece for every part you finished. He stays on your profile after the snow melts.' : `Every part you finish adds a piece. Next: ${SNOW[pieces]}. It snows until January 15.`} />
      <div className="mo-pieces" role="img" aria-label={`${pieces} of ${SNOW.length} pieces`}>
        {SNOW.map((s, i) => (
          <i key={s} className={i < pieces ? 'on' : ''} />
        ))}
      </div>
      <Go label={all ? 'Continue' : 'Got it'} onClick={onNext} />
    </Moment>
  );
}

const SAVED = ['if missed_a_day:', '    freezes -= 1', 'print(streak)'], SAVED_MS = [500, 750, 500];
/** A freeze was spent on a day they missed: the flame was kept in ice, and it is still burning. */
export function Saved({ n, when, left, onNext }: { n: number; /** "Tuesday" */ when: string; /** freezes still in the bank */ left: number; onNext: () => void }) {
  const r = useRun(SAVED_MS), draw = useMemo(() => thaw(n), [n]);
  return (
    <Moment label="Your streak was saved">
      <Stage draw={draw} h={280} ran={r.ran} />
      <Program lines={SAVED} at={r.at} out={String(n)} />
      <div className="mt-5" />
      <Say
        title={r.done ? `Still ${n} days` : `You missed ${when}`}
        sub={r.done ? (left ? `You have ${left} ${left === 1 ? 'freeze' : 'freezes'} left. Finish a unit to earn another.` : 'That was your last freeze. Finish a unit to earn another.') : 'That’s OK. A streak freeze kept your flame safe. Run this to let it out.'}
      />
      <Go run={r.at < 0} wait={r.at >= 0 && !r.done} label={r.at < 0 ? 'Run it' : r.done ? 'Continue' : 'Running…'} onClick={r.at < 0 ? r.run : onNext} />
    </Moment>
  );
}

const WAKE = ['while away:', '    pip.sleep()', 'pip.wake_up()'], WAKE_MS = [600, 700, 900];
/** Back after a few days. Nothing is counted against them: what they did is still here, and so is the next thing. */
export function Back({ name, missed, lessons, streak, next, onNext, onHome }: { name?: string; missed: number; lessons: number; streak: number; /** the lesson they were up to, or nothing if they have done them all */ next?: string; onNext: () => void; onHome: () => void }) {
  const r = useRun(WAKE_MS);
  const kept = lessons ? `${lessons === 1 ? 'The lesson you finished is' : `All ${lessons} lessons you finished are`} still here.` : 'Everything you did is still here.';
  return (
    <Moment label="Welcome back">
      <Stage draw={wakeUp} h={290} ran={r.ran} />
      <Program lines={WAKE} at={r.at} />
      <div className="mt-5" />
      <Say title={r.done ? `You’re back${name ? `, ${name}` : ''}!` : 'Shh. Pip’s asleep.'} sub={r.done ? `${kept} ${streak ? `So is your ${streak}-day streak.` : next ? `Next up: ${next}.` : ''}` : `It’s been ${missed} days. Run this to wake him.`} />
      <Go run={r.at < 0} wait={r.at >= 0 && !r.done} label={r.at < 0 ? 'Run it' : r.done ? 'Keep going' : 'Waking up…'} onClick={r.at < 0 ? r.run : next ? onNext : onHome} />
      <Quiet label="Go to Home" onClick={onHome} />
    </Moment>
  );
}

const GRAD_MS = [500, 1000];
/** Every unit is done. It ends on the first two things the course taught: a variable, and print(). */
export function Graduate({ name, lessons, units, onProfile, onNext }: { name?: string; lessons: number; units: number; onProfile: () => void; onNext: () => void }) {
  const r = useRun(GRAD_MS), draw = useMemo(() => grad(units), [units]), who = (name ?? '').replace(/["\\]/g, '') || 'You';
  return (
    <Moment label="You finished the course">
      <Stage draw={draw} h={290} ran={r.ran} />
      <Program lines={[`name = "${who}"`, 'print(name, "can code")']} at={r.at} out={`${who} can code`} />
      <div className="mt-5" />
      <Say title={r.done ? `You did it${name ? `, ${name}` : ''}!` : `All ${lessons} lessons. Done.`} sub={r.done ? 'Go and see the first program you wrote next to your latest.' : 'One last program, made of the first two things you learned.'} />
      <Go run={r.at < 0} wait={r.at >= 0 && !r.done} label={r.at < 0 ? 'Run it' : r.done ? 'See how far you’ve come' : 'Running…'} onClick={r.at < 0 ? r.run : onProfile} />
      <Quiet label={r.done ? 'Back to the path' : 'Later'} onClick={onNext} />
    </Moment>
  );
}
