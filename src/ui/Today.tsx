// Today, beside the path: the streak, the day's quest, the week's goal, friends, and the reminder. On a phone it is one
// line of numbers that opens when tapped, so the path stays near the top.
import { useEffect, useState } from 'react';
import { Bell, Check, ChevronDown, Flame, Hand, RotateCcw, Snowflake, Star, Target, Trophy, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { friendAccept, friendFrom, friendInvite, friendNudge, friendRemove, friendStreaks, type FriendStreak } from '../loop/api';
import { dayKey } from '../loop/daily';
import { dropFriendLink, friendLink, share } from '../loop/links';
import { GOALS, PTS } from '../loop/points';
import { reminderInfo, remindOff, remindOn, remindState, type RemindState } from '../loop/remind';
import { PARTS } from '../loop/bites';
import { track } from '../loop/track';
import { Button, Spinner } from './primitives';
import { Sheet } from './Sheet';
import { Week } from './Week';

export interface TodayInfo {
  streak: number;
  doneToday: boolean;
  week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[];
  /** the part of the lesson that is next (1 to 3) and that lesson's title */
  part: number;
  lesson: string;
  /** whole days since they last did anything */
  away: number;
  /** streak freezes in the bank */
  freezes: number;
  quest: { title: string; have: number; of: number };
  points: number;
  goal?: number;
  onGoal: (n: number) => void;
  onOpen: () => void;
}

const card = 'rounded-2xl border border-line bg-surface p-4';

const Bar = ({ have, of }: { have: number; of: number }) => (
  <span className="bar mt-2.5" aria-hidden="true">
    <i style={{ width: `${Math.min(100, (have / Math.max(1, of)) * 100)}%` }} />
  </span>
);

export function Today({ t, fresh, review, onReview, starred, onStarred }: { t: TodayInfo; /** nothing done yet: only the streak shows */ fresh: boolean; review?: number; onReview?: () => void; starred?: number; onStarred?: () => void }) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [linked] = useState(() => !!friendLink()); // came from a friend's link: the card stays, accepted or not
  const questDone = t.quest.have >= t.quest.of;
  const goalDone = !!t.goal && t.points >= t.goal;
  return (
    <aside data-tour="home-daily" aria-label="Today" className="flex flex-col gap-3 lg:sticky lg:top-[calc(7.75rem+env(safe-area-inset-top))] lg:order-last lg:self-start">
      {!fresh && (
        <button type="button" aria-expanded={open} aria-label="Today: streak, quest and goal" onClick={() => setOpen((o) => !o)} className="press flex h-14 w-full items-center gap-4 rounded-2xl border border-line bg-surface px-4 text-[0.9375rem] font-medium lg:hidden">
          <span className="flex items-center gap-1.5">
            <Flame className={`size-5 ${t.doneToday ? 'text-fix' : 'text-ink-3'}`} strokeWidth={2} aria-hidden="true" />
            <span className="tnum">{t.streak}</span>
          </span>
          <span className="flex items-center gap-1.5">
            {questDone ? <Check className="size-5 text-ok" strokeWidth={2.5} aria-hidden="true" /> : <Target className="size-5 text-accent" strokeWidth={2} aria-hidden="true" />}
            <span className="tnum">
              {Math.min(t.quest.have, t.quest.of)}/{t.quest.of}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Trophy className={`size-5 ${goalDone ? 'text-ok' : 'text-ink-3'}`} strokeWidth={2} aria-hidden="true" />
            <span className="tnum">
              {t.points}
              {t.goal ? `/${t.goal}` : ''} pts
            </span>
          </span>
          <ChevronDown className={`ml-auto size-4 text-ink-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <div className={`flex flex-col gap-3 ${open || fresh ? '' : 'max-lg:hidden'}`}>
        <section aria-label="Streak" className={card}>
          <div className="flex items-center gap-3">
            <Flame className={`size-7 shrink-0 ${t.doneToday ? 'text-fix' : 'text-ink-3'}`} strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="text-md font-semibold tracking-[-0.02em]">{t.streak > 0 ? `${t.streak}-day streak` : 'Start a streak'}</h2>
              <p className="text-sm text-ink-2">{t.doneToday ? 'Today counts.' : t.streak > 0 ? 'One part keeps it going.' : 'One part today starts it.'}</p>
            </div>
            {t.freezes > 0 && (
              <span className="flex items-center gap-1 text-sm text-tag-blue" title="Streak freezes: each one covers a missed day">
                <Snowflake className="size-4" strokeWidth={2} aria-hidden="true" />
                <span className="tnum">{t.freezes}</span>
                <span className="sr-only">{t.freezes === 1 ? 'streak freeze' : 'streak freezes'}</span>
              </span>
            )}
          </div>
          <div className="mt-3.5 flex justify-between">
            <Week week={t.week} />
          </div>
        </section>

        {!fresh && (
          <section aria-label="Daily quest" className={card}>
            <p className="flex items-center gap-2 text-sm text-ink-2">
              {questDone ? <Check className="size-4 text-ok" strokeWidth={3} aria-hidden="true" /> : <Target className="size-4 text-accent" strokeWidth={2} aria-hidden="true" />}
              Daily quest
              <span className="ml-auto text-ink-3">{questDone ? 'done' : `+${PTS.quest} points`}</span>
            </p>
            <p className="mt-1.5 flex items-baseline gap-2 text-[0.9375rem] font-medium">
              <span className="min-w-0 flex-1">{t.quest.title}</span>
              <span className="tnum text-sm font-normal text-ink-2">
                {Math.min(t.quest.have, t.quest.of)} of {t.quest.of}
              </span>
            </p>
            <Bar have={t.quest.have} of={t.quest.of} />
          </section>
        )}

        {!fresh && (
          <section aria-label="This week" className={card}>
            <p className="flex items-center gap-2 text-sm text-ink-2">
              <Trophy className={`size-4 ${goalDone ? 'text-ok' : 'text-accent'}`} strokeWidth={2} aria-hidden="true" />
              This week
              {t.goal && (
                <button type="button" onClick={() => setPicking(true)} className="ml-auto rounded text-ink-3 underline underline-offset-4 hover:text-ink">
                  Change goal
                </button>
              )}
            </p>
            {t.goal ? (
              <>
                <p className="mt-1.5 flex items-baseline gap-2 text-[0.9375rem] font-medium">
                  <span className="flex-1">{goalDone ? 'Goal reached. You earned a freeze.' : `${t.goal - t.points} points to go`}</span>
                  <span className="tnum text-sm font-normal text-ink-2">
                    {t.points} of {t.goal}
                  </span>
                </p>
                <Bar have={t.points} of={t.goal} />
              </>
            ) : (
              <>
                <p className="mt-1.5 text-[0.9375rem]">
                  <span className="tnum font-medium">{t.points} points</span> so far. Reach a goal and you earn a streak freeze.
                </p>
                <Button size="sm" className="mt-3" onClick={() => setPicking(true)}>
                  Pick a weekly goal
                </Button>
              </>
            )}
          </section>
        )}

        {(!fresh || linked) && <Friends />}
        {!fresh && <Reminder />}
      </div>
      {/* never behind the fold on a phone: these are the things waiting for them */}
      {(!!review || !!starred) && (
        <div className="flex flex-col gap-3">
          {!!review && (
            <button onClick={onReview} className={`press flex items-center gap-2.5 text-left text-[0.9375rem] hover:border-line-strong ${card}`}>
              <RotateCcw className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
              <span>
                Review <span className="tnum font-semibold">{review}</span> {review === 1 ? 'question' : 'questions'} you missed or starred
              </span>
            </button>
          )}
          {!!starred && (
            <button onClick={onStarred} className={`press flex items-center gap-2.5 text-left text-[0.9375rem] hover:border-line-strong ${card}`}>
              <Star className="size-4 shrink-0 text-[#facc15]" strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
              <span>
                <span className="tnum font-semibold">{starred}</span> starred to redo
              </span>
            </button>
          )}
        </div>
      )}

      <Sheet open={picking} onClose={() => setPicking(false)} title="Your weekly goal" about={`A finished part is ${PTS.part} points, and there are ${PARTS} in a lesson. Reach your goal and you earn a streak freeze, which covers a day you miss.`}>
        <div className="flex flex-col gap-2.5">
          {GOALS.map((g) => (
            <button
              key={g.n}
              type="button"
              aria-pressed={t.goal === g.n}
              onClick={() => {
                track('goal:pick', String(g.n));
                t.onGoal(g.n);
                setPicking(false);
              }}
              className={`press flex items-center gap-3 rounded-xl border px-4 py-3 text-left ${t.goal === g.n ? 'border-accent bg-hl' : 'border-line-strong bg-surface-2 hover:border-ink-3'}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{g.name}</span>
                <span className="block text-sm text-ink-2">{g.sub}</span>
              </span>
              <span className="tnum text-[0.9375rem] text-ink-2">{g.n} points</span>
            </button>
          ))}
        </div>
      </Sheet>
    </aside>
  );
}

// ---------- friend streaks ----------

function Friends() {
  const [list, setList] = useState<FriendStreak[] | null>(null);
  const [busy, setBusy] = useState(false);
  /** someone's link was opened: ask before pairing up */
  const [from, setFrom] = useState<{ token: string; name: string } | null>(null);
  const [ending, setEnding] = useState<FriendStreak | null>(null);
  const load = () =>
    friendStreaks(dayKey()).then(setList, () => {
      /* offline: the card keeps its last list */
    });
  useEffect(() => {
    void load();
    const token = friendLink();
    if (!token) return;
    friendFrom(token).then(
      (r) => setFrom({ token, name: r.name }),
      (e: Error) => {
        dropFriendLink();
        toast.message(e.message);
      },
    );
  }, []);
  const invite = async () => {
    setBusy(true);
    track('friend:invite');
    try {
      const { token } = await friendInvite();
      const how = await share(`${location.origin}/#friend=${token}`, 'Learn Python with me. We each do a part a day and keep a streak together:');
      if (how === 'copied') toast.success('Link copied. Send it to one friend.', { description: 'It works for a week.' });
    } catch (e) {
      toast.error((e as Error).message || 'That didn’t work. Try again.');
    }
    setBusy(false);
  };
  return (
    <section aria-label="Friends" className={card}>
      <p className="flex items-center gap-2 text-sm text-ink-2">
        <Users className="size-4 text-accent" strokeWidth={2} aria-hidden="true" />
        Friend streaks
      </p>
      {!!list?.length && (
        <ul className="mt-2 flex flex-col divide-y divide-line">
          {list.map((f) => (
            <li key={f.id} className="flex items-center gap-2.5 py-2.5">
              <span className="min-w-0 flex-1">
                <button type="button" onClick={() => setEnding(f)} className="block max-w-full truncate rounded text-left text-[0.9375rem] font-medium hover:underline" aria-label={`${f.name}: friend streak options`}>
                  {f.name}
                </button>
                <span className="block text-sm text-ink-2">{f.nudgedMe && !f.today ? 'says hi. Your turn!' : f.nudgedMe ? 'nudged you today' : f.today ? 'done today' : 'not yet today'}</span>
              </span>
              <span className="flex items-center gap-1 text-[0.9375rem]" title="Days in a row you both did something">
                <Flame className={`size-4 ${f.streak ? 'text-fix' : 'text-ink-3'}`} strokeWidth={2} aria-hidden="true" />
                <span className="tnum">{f.streak}</span>
                <span className="sr-only"> days together</span>
              </span>
              {!f.today && (
                <Button
                  size="sm"
                  disabled={f.nudged}
                  icon={<Hand className="size-4" strokeWidth={1.75} />}
                  onClick={() => {
                    setList((l) => l!.map((x) => (x.id === f.id ? { ...x, nudged: true } : x)));
                    friendNudge(f.id, dayKey()).catch((e: Error) => toast.message(e.message));
                  }}
                >
                  {f.nudged ? 'Nudged' : 'Nudge'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!list?.length && <p className="mt-1.5 text-[0.9375rem]">Keep a streak with a friend. It grows on days you both do a part.</p>}
      {(list?.length ?? 0) < 5 && (
        <Button size="sm" className="mt-3" loading={busy} onClick={() => void invite()} icon={<UserPlus className="size-4" strokeWidth={1.75} />}>
          Invite a friend
        </Button>
      )}

      <Sheet
        open={!!from}
        onClose={() => {
          dropFriendLink();
          setFrom(null);
        }}
        title={`Start a streak with ${from?.name ?? 'your friend'}?`}
        about="It grows on every day you both finish something. You’ll each see the other’s first name and whether they’ve done today, and nothing else."
      >
        <div className="flex flex-col gap-2">
          <Button
            variant="primary"
            size="lg"
            className="justify-center"
            onClick={() => {
              const f = from!;
              dropFriendLink();
              setFrom(null);
              friendAccept(f.token, dayKey()).then(
                (r) => {
                  track('friend:start');
                  toast.success(r.already ? `You and ${r.name} already have a streak.` : `You and ${r.name} have a streak now.`);
                  void load();
                },
                (e: Error) => toast.message(e.message),
              );
            }}
          >
            Start it
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="justify-center"
            onClick={() => {
              dropFriendLink();
              setFrom(null);
            }}
          >
            Not now
          </Button>
        </div>
      </Sheet>
      <Sheet open={!!ending} onClose={() => setEnding(null)} title={`You and ${ending?.name ?? ''}`} about={ending ? `${ending.streak === 1 ? '1 day' : `${ending.streak} days`} in a row together. Ending it takes you off each other’s list, and your own streak stays.` : ''}>
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="justify-center"
            onClick={() => {
              const f = ending!;
              setEnding(null);
              friendRemove(f.id).then(load, () => toast.error('That didn’t work. Try again.'));
            }}
          >
            End this friend streak
          </Button>
          <Button variant="ghost" size="lg" className="justify-center" onClick={() => setEnding(null)}>
            Keep it
          </Button>
        </div>
      </Sheet>
    </section>
  );
}

// ---------- the reminder ----------

const HOURS = [8, 12, 15, 17, 19, 20, 21];
const clock = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

function Reminder() {
  const [info, setInfo] = useState<{ key: string | null; hour?: number | null; stopped?: boolean } | null>(null);
  const [state, setState] = useState<RemindState>('no');
  const [open, setOpen] = useState(false);
  const [hour, setHour] = useState(19);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    try {
      const [i, s] = await Promise.all([reminderInfo(), remindState()]);
      setInfo(i);
      setState(s);
      if (i.hour != null) setHour(i.hour);
    } catch {
      /* offline: no card */
    }
  };
  useEffect(() => void load(), []);
  if (!info?.key || state === 'no') return null;
  const on = state === 'on' && info.hour != null && !info.stopped;
  const save = async () => {
    setBusy(true);
    try {
      const r = await remindOn(info.key!, hour);
      if (r === 'on') {
        track('remind:on', String(hour));
        toast.success(`Pip will remind you at ${clock(hour)}, only on days you haven’t done a part.`);
        setOpen(false);
      }
      await load();
    } catch (e) {
      toast.error((e as Error).message || 'That didn’t work. Try again.');
    }
    setBusy(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`press flex items-center gap-2.5 text-left text-[0.9375rem] hover:border-line-strong ${card}`}>
        <Bell className={`size-4 shrink-0 ${on ? 'text-accent' : 'text-ink-3'}`} strokeWidth={2} aria-hidden="true" />
        <span className="min-w-0 flex-1">{on ? `Reminder at ${clock(info.hour!)}` : 'Remind me each day'}</span>
        <span className="text-sm text-ink-3">{on ? 'on' : 'off'}</span>
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="A daily reminder"
        about={
          state === 'install'
            ? 'On an iPhone, reminders work once py-tutor is on your Home Screen.'
            : state === 'blocked'
              ? 'Notifications are blocked for this site.'
              : 'One notification, at a time you pick, only on days you haven’t done a part. After five it stops until you come back.'
        }
      >
        {state === 'install' ? (
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-[0.9375rem] leading-relaxed">
            <li>Tap the Share button in Safari.</li>
            <li>Choose “Add to Home Screen”.</li>
            <li>Open py-tutor from there, sign in, and come back to this button.</li>
          </ol>
        ) : state === 'blocked' ? (
          <p className="text-[0.9375rem] leading-relaxed">Click the icon beside the address bar, allow notifications for this site, then reload the page.</p>
        ) : (
          <>
            <div role="radiogroup" aria-label="Time" className="grid grid-cols-4 gap-2">
              {HOURS.map((h) => (
                <button key={h} type="button" role="radio" aria-checked={hour === h} onClick={() => setHour(h)} className={`press tnum h-11 rounded-lg border text-[0.9375rem] ${hour === h ? 'border-accent bg-hl font-medium' : 'border-line-strong bg-surface-2 text-ink-2 hover:border-ink-3'}`}>
                  {clock(h)}
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <Button variant="primary" size="lg" className="justify-center" disabled={busy} icon={busy ? <Spinner /> : undefined} onClick={() => void save()}>
                {on ? 'Save the time' : 'Remind me'}
              </Button>
              {on && (
                <Button
                  variant="ghost"
                  size="lg"
                  className="justify-center"
                  disabled={busy}
                  onClick={() => {
                    setBusy(true);
                    remindOff()
                      .then(() => toast('Reminders are off, on all your devices.'), (e: Error) => toast.error(e.message))
                      .then(load)
                      .finally(() => {
                        setBusy(false);
                        setOpen(false);
                      });
                  }}
                >
                  Turn reminders off
                </Button>
              )}
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
