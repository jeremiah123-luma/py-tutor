// "How it's going", on the admin page: what students use, where they stop in a lesson, which lessons they get stuck
// on, and what broke in their app. Students only: admins and test accounts are never counted.
import { useCallback, useEffect, useState } from 'react';
import { adminInsights, type Insights as Data } from '../loop/api';
import { concepts } from '../curriculum';

const LABEL: Record<string, string> = {
  run: 'Ran code',
  'bite:start': 'Started a lesson part',
  'bite:done': 'Finished a lesson part',
  'chest:open': 'Opened a unit’s chest',
  'moment:lit': 'Lit their streak',
  'moment:aim': 'Saw the streak goal',
  'aim:pick': 'Picked a streak goal',
  'moment:chest': 'Got a chest',
  'moment:version': 'Reached a new version',
  'moment:aim-met': 'Reached a streak goal',
  'moment:milestone': 'Reached a long streak',
  'moment:picture': 'Got a streak picture',
  'moment:snow': 'Finished a snow Pip',
  'profile:open': 'Opened their profile',
  'pip:dress': 'Dressed Pip',
  'game:play': 'Played their game',
  'friend:invite': 'Made a friend link',
  'friend:start': 'Started a friend streak',
  'remind:on': 'Turned reminders on',
  'check:pass': 'Check my code: passed',
  'check:fail': 'Check my code: failed',
  'hint:written': 'Written hints',
  'hint:ai': 'AI hints',
  'explain-check': 'Asked why a check failed',
  'ask:selection': 'Asked about selected code',
  'ask:screenshot': 'Sent Pip a screenshot',
  'tutor:typed': 'Typed to Pip',
  'chat:clear': 'Cleared the chat',
  'home:ask': 'Asked Pip from Home',
  'made:ask': 'Asked Pip to write a problem',
  'more:open': 'Opened a lesson’s extra problems',
  'lesson:pick': 'Jumped to a lesson from the menu',
  'cheat:open': 'Opened the cheat sheet',
  'star:on': 'Starred something to redo',
  'star:off': 'Removed a star',
  'star:redo': 'Redid something starred',
  'final:open': 'Opened Extra practice',
  'final:set': 'Opened an extra practice set',
  'final:begin': 'Started an extra practice set',
  'final:finish': 'Finished an extra practice set',
  'final:trace': 'Extra practice: reading questions',
  'final:write': 'Extra practice: write-it problems',
  'final:hint': 'Extra practice: asked for a hint',
  'final:tutor': 'Extra practice: asked Pip',
  'drill:clock': 'Started the practice test clock',
  'drill:start': 'Started a practice test',
  'drill:finish': 'Finished a practice test',
  'practice:start': 'Started topic practice',
  'practice:finish': 'Finished topic practice',
  'quiz:finish': 'Finished a Quick check',
  'quiz:nudge': 'Quick check: asked for a nudge',
  'quiz:ask': 'Quick check: asked a question',
  'quiz:explain': 'Quick check: asked for an explanation',
  'quiz:tutor': 'Quick check: opened the chat with Pip',
  'visualize:home': 'Visualize, from Home',
  'visualize:lesson': 'Visualize, from a lesson',
  'whatsnew:banner': 'Opened What’s new from the banner',
  'whatsnew:menu': 'Opened What’s new from the menu',
  'news:go': 'Followed a What’s new link',
  'feedback:open': 'Opened Feedback',
  'tour:replay': 'Replayed the tutorial',
};
const STEP: Record<string, string> = {
  'lesson:open': 'Opened a lesson (Learn)',
  'step:example': 'Example',
  'step:walkthrough': 'Line by line',
  'step:talkthrough': 'Talk it through',
  'step:doit': 'Try it',
  'step:mastered': 'Mastered it',
  'step:quiz': 'Quick check',
};
const ERR: Record<string, string> = { tutor: 'Pip’s replies', page: 'Page errors (the app itself)' };

function lessonName(key: string) {
  const [c, s] = key.split('/');
  const concept = concepts[c as keyof typeof concepts];
  const lesson = concept?.lessons.find((l) => l.subskill === s);
  return { title: lesson?.title ?? s ?? key, topic: concept?.title ?? c };
}
const pct = (n: number) => `${Math.round(n * 100)}%`;
const when = (at: number) => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function Insights({ refresh = 0 }: { refresh?: number }) {
  const [days, setDays] = useState<7 | 30 | 90>(7);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [allLessons, setAllLessons] = useState(false);

  const load = useCallback(async (d: 7 | 30 | 90) => {
    setError('');
    try {
      setData(await adminInsights(d));
    } catch {
      setError('Couldn’t load how it’s going. Try Refresh.');
    }
  }, []);
  useEffect(() => {
    void load(days);
  }, [days, load, refresh]);

  const features = (data?.features ?? []).filter((f) => !f.name.startsWith('step:') && f.name !== 'lesson:open');
  const top = Math.max(1, ...features.map((f) => f.n));
  const peak = Math.max(1, ...(data?.daily ?? []).map((d) => d.students));
  const first = Math.max(1, data?.steps[0]?.students ?? 0);
  const lessons = (data?.lessons ?? [])
    .filter((l) => l.opened || l.checks || l.started || l.quizTaken)
    .map((l) => ({ ...l, failRate: l.checks ? l.fails / l.checks : 0 }))
    .sort((a, b) => b.failRate - a.failRate || b.hints + b.aiHints - (a.hints + a.aiHints) || b.opened - a.opened);
  const shown = allLessons ? lessons : lessons.slice(0, 8);
  const mastered = (data?.lessons ?? []).reduce((a, l) => a + l.mastered, 0);
  const brokeTimes = (data?.errors ?? []).reduce((a, e) => a + e.n, 0);
  const n = (name: string) => data?.features.find((f) => f.name === name)?.n ?? 0;
  const empty = data && data.students === 0 && lessons.length === 0;

  return (
    <section aria-labelledby="insights-h" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="insights-h" className="text-lg font-semibold">
            How it’s going
          </h2>
          <p className="mt-0.5 text-sm text-ink-3">Students only: your account and test accounts aren’t counted. Counting started Dec 2.</p>
        </div>
        <div role="radiogroup" aria-label="How far back" className="flex rounded-lg bg-surface-2 p-1 text-sm">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              role="radio"
              aria-checked={days === d}
              onClick={() => setDays(d)}
              className={`press rounded-md px-3 py-1.5 font-medium ${days === d ? 'bg-surface text-ink shadow-sm' : 'text-ink-3 hover:text-ink'}`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-err">
          {error}
        </p>
      )}
      {!data && !error && <p className="text-sm text-ink-3">Loading…</p>}
      {empty && <p className="rounded-xl border border-line-strong bg-surface p-4 text-[0.9375rem] text-ink-2">Nothing counted yet in the last {days} days. Numbers show up here as students use py-tutor.</p>}

      {data && !empty && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Tile label="Students active" value={`${data.students}`} note={`of ${data.accounts} ${data.accounts === 1 ? "account" : "accounts"}`} />
            <Tile label="Back the next day" value={data.returns?.nextDay[1] ? pct(data.returns.nextDay[0] / data.returns.nextDay[1]) : '–'} note={data.returns?.nextDay[1] ? `${data.returns.nextDay[0]} of ${data.returns.nextDay[1]} student-days` : 'not enough days yet'} />
            <Tile label="Back within a week" value={data.returns?.week[1] ? pct(data.returns.week[0] / data.returns.week[1]) : '–'} note={data.returns?.week[1] ? `${data.returns.week[0]} of ${data.returns.week[1]} student-days` : 'needs 8 days or more'} />
            <Tile label="Lessons mastered" value={`${mastered}`} note="all time, everyone" />
            <Tile label="Practice tests" value={`${n('drill:finish')}`} note={`finished, ${n('drill:start')} started`} />
            <Tile label="Things that broke" value={`${brokeTimes}`} note={brokeTimes ? 'see below' : 'nothing'} tone={brokeTimes ? 'text-fix' : undefined} />
          </div>

          <Card title="Students each day">
            <div className="flex h-28 items-end gap-[3px]" role="img" aria-label={data.daily.map((d) => `${d.date}: ${d.students}`).join(', ')}>
              {data.daily.map((d) => (
                <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${d.date}: ${d.students} students, ${d.actions} actions`}>
                  <div className="rounded-t-[3px] bg-accent" style={{ height: `${(d.students / peak) * 100}%`, minHeight: d.students ? 3 : 1, opacity: d.students ? 1 : 0.25 }} />
                </div>
              ))}
            </div>
            <div className="tnum mt-2 flex justify-between text-xs text-ink-3">
              <span>{data.dates[0]}</span>
              <span>{data.dates.at(-1)}</span>
            </div>
          </Card>

          <Card title="What gets used" note="times, and how many students">
            {features.length === 0 && <p className="text-sm text-ink-3">Nothing yet.</p>}
            <ul className="flex flex-col gap-2.5">
              {features.map((f) => (
                <li key={f.name} className="grid grid-cols-[minmax(0,13rem)_1fr_auto] items-center gap-3 text-sm max-sm:grid-cols-[1fr_auto]">
                  <span className="truncate">{LABEL[f.name] ?? f.name}</span>
                  <span className="h-2 rounded-full bg-line max-sm:hidden" aria-hidden="true">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(f.n / top) * 100}%` }} />
                  </span>
                  <span className="tnum text-ink-2">
                    {f.n} · {f.students} {f.students === 1 ? 'student' : 'students'}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="How far students get in a lesson" note="students who reached each step, any lesson">
            <ol className="flex flex-col gap-2.5">
              {data.steps.map((s) => (
                <li key={s.name} className="grid grid-cols-[minmax(0,13rem)_1fr_auto] items-center gap-3 text-sm max-sm:grid-cols-[1fr_auto]">
                  <span className="truncate">{STEP[s.name] ?? s.name}</span>
                  <span className="h-2 rounded-full bg-line max-sm:hidden" aria-hidden="true">
                    <span className="block h-full rounded-full bg-[#93C5FD]" style={{ width: `${(s.students / first) * 100}%` }} />
                  </span>
                  <span className="tnum text-ink-2">{s.students}</span>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Where students get stuck" note="most failed checks first">
            {lessons.length === 0 ? (
              <p className="text-sm text-ink-3">No lesson activity yet.</p>
            ) : (
              <div className="-mx-4 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead className="text-ink-3">
                    <tr className="border-b border-line">
                      <th className="px-4 py-2 font-medium">Lesson</th>
                      <th className="px-3 py-2 font-medium">Checks failed</th>
                      <th className="px-3 py-2 font-medium">Hints</th>
                      <th className="px-3 py-2 font-medium">Mastered</th>
                      <th className="px-3 py-2 font-medium">Quick check</th>
                    </tr>
                  </thead>
                  <tbody className="tnum">
                    {shown.map((l) => {
                      const { title, topic } = lessonName(l.key);
                      return (
                        <tr key={l.key} className="border-b border-line last:border-0">
                          <td className="px-4 py-2.5">
                            <span className="block">{title}</span>
                            <span className="text-xs text-ink-3">{topic}</span>
                          </td>
                          <td className={`px-3 py-2.5 ${l.failRate >= 0.6 && l.checks >= 3 ? 'text-fix' : ''}`}>{l.checks ? `${l.fails} of ${l.checks} (${pct(l.failRate)})` : '–'}</td>
                          <td className="px-3 py-2.5">{l.hints + l.aiHints ? `${l.hints} written, ${l.aiHints} AI` : '–'}</td>
                          <td className="px-3 py-2.5">{l.started ? `${l.mastered} of ${l.started}` : '–'}</td>
                          <td className="px-3 py-2.5">{l.quizAvg === null ? '–' : `${pct(l.quizAvg)} avg (${l.quizTaken})`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {lessons.length > 8 && (
              <button onClick={() => setAllLessons((v) => !v)} className="press mt-3 self-start text-sm font-medium text-accent hover:underline">
                {allLessons ? 'Show fewer' : `Show all ${lessons.length}`}
              </button>
            )}
            <p className="mt-3 text-xs text-ink-3">Checks and hints count the chosen range. Mastered and Quick check are where everyone stands now.</p>
          </Card>

          <Card title="What broke" note="errors in students’ apps">
            {data.errors.length === 0 ? (
              <p className="text-sm text-ink-2">Nothing broke in the last {days} days.</p>
            ) : (
              <>
                <ul className="flex flex-col gap-1.5 text-sm">
                  {data.errors.map((e) => (
                    <li key={e.kind} className="tnum flex gap-3">
                      <span className="flex-1">{ERR[e.kind] ?? e.kind}</span>
                      <span className="text-ink-2">
                        {e.n} · {e.students} {e.students === 1 ? 'student' : 'students'}
                      </span>
                    </li>
                  ))}
                </ul>
                {data.errlog.length > 0 && (
                  <ul className="mt-4 flex flex-col divide-y divide-line border-t border-line text-sm">
                    {data.errlog.map((e, k) => (
                      <li key={k} className="py-2">
                        <p className="tnum text-xs text-ink-3">
                          {when(e.at)} · {e.who} · {e.kind}
                        </p>
                        <p className="mt-0.5 font-code text-[0.8125rem] break-words text-ink-2">{e.msg}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Card>
        </>
      )}
    </section>
  );
}

function Tile({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line-strong bg-surface p-4">
      <p className="text-sm text-ink-3">{label}</p>
      <p className={`tnum mt-1 text-xl font-semibold ${tone ?? ''}`}>{value}</p>
      {note && <p className="mt-0.5 text-xs text-ink-3">{note}</p>}
    </div>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-xl border border-line-strong bg-surface p-4">
      <h3 className="font-medium">
        {title} {note && <span className="text-sm font-normal text-ink-3">· {note}</span>}
      </h3>
      <div className="mt-3 flex flex-col">{children}</div>
    </div>
  );
}
