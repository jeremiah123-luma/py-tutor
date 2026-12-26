// Your profile: Pip in the outfit you picked, how far your code has come, your game, friends, streak pictures and units.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Flame, GraduationCap, Lock, Pencil, Plus, Shirt, SquareTerminal, Trophy } from 'lucide-react';
import type { Concept, Program, Progress, RunResult } from '../types';
import { friendStreaks, type FriendStreak } from '../loop/api';
import { dayKey } from '../loop/daily';
import { totalPoints } from '../loop/points';
import { DAYS } from '../pip/scenes2';
import { TopPip } from '../pip/TopPip';
import { hasHat, HATS, hatOf, type Hat, type HatId } from '../pip/hats';
import { snowScene, thumb } from '../moments/draw';
import { Rungs } from '../moments/Moments';
import { Stage } from '../moments/parts';
import { SNOW, unitCount, version } from '../moments/rules';
import { YourCode } from '../moments/YourCode';
import { Aurora } from '../ui/Aurora';
import { inviteFriend } from '../ui/Today';
import { Face as MyFace } from '../ui/Face';
import { TopBar } from '../ui/TopBar';
import { isPerfect } from '../loop/quizScore';
import { friendFace, hatTile, me } from './draw';
import './profile.css';

export interface ProfileProps {
  name: string;
  username: string;
  /** Their picture, if they added one, and changing it or the name. */
  picture?: string | null;
  onName: () => void;
  joined?: number;
  progress: Progress;
  course: Concept[];
  streak: number;
  lessons: { done: number; total: number };
  run: (p: Program) => Promise<RunResult>;
  onWear: (id?: HatId) => void;
  onPlay: (n: number) => void;
  /** the next thing to do, for someone who hasn't written a program yet */
  onStart: () => void;
  onHome: () => void;
}
const when = (at: number) => {
  const d = new Date(at), today = dayKey() === dayKey(d);
  return today ? 'today' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
};
/** Pictures so far: each day's comes once, in order. */
export const picturesOf = (p: Progress, streak: number) => Math.min(7, Math.max(Object.keys(p.days ?? {}).length ? 1 : 0, Math.min(streak, 7), ...Object.keys(p.shown ?? {}).map((k) => Number(/^pic-(\d)$/.exec(k)?.[1] ?? 0))));
/** Every program of theirs that passed its tests: lessons and extra problems. */
export const programsOf = (p: Progress) => Object.values(p.parts ?? {}).filter((n) => n >= 2).length + Object.keys(p.extraPassed ?? {}).length;

export function ProfileScreen(p: ProfileProps) {
  const [dressing, setDressing] = useState(false);
  const was = useRef(false);
  useEffect(() => {
    window.scrollTo(0, 0); // in braces: Chrome returns a promise, and React would run that as clean-up
    if (was.current && !dressing) document.querySelector<HTMLElement>('.pf-dress')?.focus({ preventScroll: true });
    was.current = dressing;
  }, [dressing]);
  return dressing ? <Closet {...p} onBack={() => setDressing(false)} /> : <Page {...p} onDress={() => setDressing(true)} />;
}

function Me({ hat, hop = 0 }: { hat?: string; hop?: number }) {
  const draw = useMemo(() => me(hat, hop), [hat, hop]);
  return <Stage draw={draw} w={390} h={300} className="pf-me" />;
}

function Page(p: ProfileProps & { onDress: () => void }) {
  const { progress } = p, v = version(progress, p.course), pics = picturesOf(progress, p.streak), programs = programsOf(progress);
  const both = progress.programs, one = both && both.first.at === both.last.at;
  const units = p.course.map((c) => {
    const { done, of } = unitCount(progress, p.course, c.id), perfect = c.lessons.filter((l) => isPerfect(progress.quiz?.[c.id]?.[l.subskill])).length;
    return { id: c.id, title: c.title.split(':')[0]!, begun: done > 0, whole: done === of, stars: perfect === of ? 3 : done === of ? 2 : done * 2 >= of ? 1 : 0 };
  });
  const snowmen = Object.keys(progress.shown ?? {}).filter((k) => /^snow-\d{4}$/.test(k)).map((k) => k.slice(5)).sort();
  const stat = [
    { icon: <Flame fill="currentColor" />, n: p.streak, of: '', label: 'day streak', fire: p.streak > 0 },
    { icon: <GraduationCap />, n: p.lessons.done, of: ` of ${p.lessons.total}`, label: 'lessons' },
    { icon: <SquareTerminal />, n: programs, of: '', label: programs === 1 ? 'program' : 'programs' },
    { icon: <Trophy />, n: totalPoints(progress).toLocaleString(), of: '', label: 'points' },
  ];
  return (
    <div className="min-h-dvh pb-16">
      <TopBar crumbs={['Your profile']} onHome={p.onHome} />
      <main className="pf">
        <div className="pf-side">
          <Aurora full className="pf-top">
            <Me hat={progress.wear?.hat} />
          </Aurora>
          <div className="pf-pad">
            <div className="pf-who">
              <button type="button" onClick={p.onName} aria-label="Change your name and picture" className="press pf-face">
                <MyFace name={p.name} picture={p.picture} className="size-14 text-xl" />
                <span aria-hidden="true">
                  <Pencil className="size-3" strokeWidth={2.25} />
                </span>
              </button>
              <div>
                <h1>{p.name}</h1>
                <p>
                  @{p.username} {p.joined ? <span className="whitespace-nowrap">{`joined ${new Date(p.joined).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}</span> : null}
                </p>
              </div>
              <button type="button" onClick={p.onDress} className="chunky pf-dress">
                <Shirt className="size-4" strokeWidth={2} aria-hidden="true" />
                Dress Pip
              </button>
            </div>
            <dl className="pf-stats">
              {stat.map((s) => (
                <div key={s.label} className={s.fire ? 'fire' : ''}>
                  <span aria-hidden="true">{s.icon}</span>
                  <dt>{s.label}</dt>
                  <dd className="tnum">
                    {s.n}
                    {s.of && <small>{s.of}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            <Friends />
          </div>
        </div>

        <div className="pf-main pf-pad">
          <section aria-labelledby="pf-code">
            <h2 id="pf-code">{both && !one ? 'Look how far you’ve come' : 'Your programs'}</h2>
            {both ? (
              <div className={`pf-progs ${one ? 'one' : ''}`}>
                <YourCode label={`Your first, ${when(both.first.at)}`} code={both.first.code} run={() => p.run(both.first)} all />
                {!one && <YourCode label={`Your latest, ${when(both.last.at)}`} code={both.last.code} run={() => p.run(both.last)} all />}
              </div>
            ) : (
              <div className="pf-empty">
                <SquareTerminal className="size-6" strokeWidth={1.75} aria-hidden="true" />
                <p>The first program you write goes here, and it stays. You write one in part 2 of every lesson.</p>
                <button type="button" onClick={p.onStart} className="chunky">
                  Go to my next lesson
                </button>
              </div>
            )}
          </section>

          <section aria-labelledby="pf-game">
            <h2 id="pf-game">
              Your version <span className="pf-n font-code">{v.label}</span>
            </h2>
            <div className="mo-card pf-card">
              <Rungs major={v.major} left={v.left} onPlay={p.onPlay} />
            </div>
          </section>

          <section aria-labelledby="pf-pics">
            <h2 id="pf-pics">
              Streak pictures <span className="pf-n tnum">{pics} of 7</span>
            </h2>
            <ul className="pf-pics">
              {DAYS.map((d, i) => (
                <li key={d.name}>{i < pics ? <><Pic i={i} /><span className="sr-only">{`Day ${i + 1}: ${d.name}`}</span></> : <span className="no"><span className="sr-only">Not yet: day </span>{i + 1}</span>}</li>
              ))}
            </ul>
          </section>

          {snowmen.length > 0 && (
            <section aria-labelledby="pf-snow">
              <h2 id="pf-snow">Snow Pip</h2>
              <div className="pf-snow">
                {snowmen.map((y) => (
                  <figure key={y}>
                    <Snowman />
                    <figcaption>Winter {y}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="pf-units">
            <h2 id="pf-units">
              Units <span className="pf-n tnum">{units.filter((u) => u.whole).length} of {units.length} done</span>
            </h2>
            <ul className="pf-units">
              {units.map((u) => (
                <li key={u.id}>
                  <TopPip id={u.id} stars={u.stars} later={!u.begun} />
                  <span>{u.title}</span>
                  <span className="sr-only">{u.whole ? `done, ${u.stars} of 3 stars` : u.begun ? 'started' : 'not started'}</span>
                </li>
              ))}
            </ul>
            <p className="pf-key">One star for half a unit, two for all of it, three when every Quick check is perfect.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
function Pic({ i }: { i: number }) {
  const draw = useMemo(() => thumb(i), [i]);
  return <Stage draw={draw} w={80} h={80} />;
}
function Snowman() {
  const draw = useMemo(() => {
    const scene = snowScene(SNOW.length);
    return ((c, t, u) => scene(c, t + 3, u)) as typeof scene; // already built
  }, []);
  return <Stage draw={draw} h={300} />;
}

function Friends() {
  const [list, setList] = useState<FriendStreak[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    friendStreaks(dayKey()).then(setList, () => undefined); // offline: only the empty places
  }, []);
  return (
    <section aria-labelledby="pf-friends">
      <h2 id="pf-friends">Friend streaks</h2>
      <ul className="pf-friends">
        {Array.from({ length: 5 }, (_, i) => {
          const f = list[i];
          return (
            <li key={f?.id ?? i}>
              {f ? (
                <>
                  <Face i={i} />
                  <b>{f.name.split(/\s+/)[0]}</b>
                  <span className={f.streak ? 'on' : ''}>
                    <Flame className="size-3.5" fill="currentColor" strokeWidth={2} aria-hidden="true" />
                    <span className="tnum">{f.streak}</span>
                    <span className="sr-only"> days together</span>
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  aria-label="Invite a friend"
                  onClick={() => {
                    setBusy(true);
                    void inviteFriend().finally(() => setBusy(false));
                  }}
                >
                  <Plus className="size-5" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="pf-key">Keep a streak with a friend. It grows on days you both do a part.</p>}
    </section>
  );
}
function Face({ i }: { i: number }) {
  const draw = useMemo(() => friendFace(i), [i]);
  return <Stage draw={draw} w={64} h={64} className="face" />;
}

function Closet(p: ProfileProps & { onBack: () => void }) {
  const on = p.progress.wear?.hat ?? '';
  const [hop, setHop] = useState(0);
  const [note, setNote] = useState(hatOf(on)?.says ?? 'Tap one to put it on him.');
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus({ preventScroll: true }), []);
  const title = (h: Hat) => p.course.find((c) => c.id === h.unit)?.title.split(':')[0];
  const pick = (h: Hat) => {
    if (!hasHat(h, p.progress, p.course, p.streak)) return setNote(h.unit ? `Finish ${title(h)} to earn the ${h.name.toLowerCase()}.` : `Reach a 7-day streak to earn the crown.${p.streak ? ` You’re on day ${p.streak}.` : ''}`);
    const off = on === h.id;
    p.onWear(off ? undefined : h.id);
    setNote(off ? 'Tap one to put it on him.' : h.says);
    setHop(performance.now());
  };
  const have = HATS.filter((h) => hasHat(h, p.progress, p.course, p.streak)).length;
  return (
    <div className="min-h-dvh pb-16">
      <TopBar crumbs={['Your profile', 'Dress Pip']} onHome={p.onHome} />
      <div className="pf">
        <div className="pf-side pf-stick">
          <Aurora full className="pf-top">
            <button ref={back} type="button" onClick={p.onBack} className="pf-back">
              <ArrowLeft className="size-5" strokeWidth={2} aria-hidden="true" />
              Profile
            </button>
            <Me hat={on} hop={hop} />
          </Aurora>
          <div className="pf-pad pf-note">
            <h1>Dress Pip</h1>
            <p role="status">{note}</p>
          </div>
        </div>
        <div className="pf-main pf-pad">
          <section aria-labelledby="pf-hats">
            <h2 id="pf-hats">
              Outfits <span className="pf-n tnum">{have} of {HATS.length}</span>
            </h2>
            <ul className="pf-hats">
              {HATS.map((h) => {
                const got = hasHat(h, p.progress, p.course, p.streak);
                return (
                  <li key={h.id}>
                    <button type="button" onClick={() => pick(h)} aria-pressed={got ? on === h.id : undefined} className={got ? '' : 'locked'}>
                      <HatTile h={h} />
                      <b>{h.name}</b>
                      <span className="by">{h.unit ? title(h) : '7-day streak'}</span>
                      <span className="mark">
                        {got ? <Check className="size-3" strokeWidth={3.5} aria-hidden="true" /> : <Lock className="size-3" strokeWidth={2.5} aria-hidden="true" />}
                        <span className="sr-only">{got ? 'earned' : 'locked'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
function HatTile({ h }: { h: Hat }) {
  const draw = useMemo(() => hatTile(h), [h]);
  return <Stage draw={draw} w={115} h={100} frozen={h.id !== 'propeller'} />;
}
