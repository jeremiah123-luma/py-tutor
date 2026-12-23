// The storyboard of the big moments. Every frame is the app's own screen, playing for real; only the numbers are examples.
import { createRoot } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import '../../src/styles/app.css';
import './board.css';
import { AimPick, Back, Chest, Days, Graduate, Lit, Picture, Saved, SnowDay, VersionUp } from '../../src/moments/Moments';
import { GameScreen, type RunCode } from '../../src/moments/GameScreen';
import { YourCode } from '../../src/moments/YourCode';
import type { RunResult } from '../../src/types';

const res = (stdout: string, needsInput = false): RunResult => ({ stdout, stderr: '', timedOut: false, files: {}, ms: 4, needsInput });
/** Version 2.0 played in JavaScript, so this page needs no Python. The app runs the real program. */
const fake: RunCode = async (code, a) => {
  const secret = 1 + (Number(code.match(/seed\((\d+)\)/)?.[1] ?? 5) * 7) % 20;
  let out = 'Your name: ';
  if (!a.length) return res(out, true);
  for (let t = 1; t <= 5; t++) {
    out += `Guess ${t} of 5, 1 to 20: `;
    if (a.length <= t) return res(out, true);
    const g = Number(a[t]);
    if (g === secret) return res(`${out}Got it in ${t}, ${a[0]}!\n`);
    out += g < secret ? 'Higher.\n' : 'Lower.\n';
  }
  return res(`${out}Out of tries. It was ${secret}\n`);
};
const MINE = 'prices = [4, 6, 2]\nbill = 0\nfor p in prices:\n    bill += p\nprint("Total:", bill)';

const FRAMES: Record<string, (again: () => void) => ReactNode> = {
  lit: (x) => <Lit name="Jojo" onNext={x} />,
  aim: (x) => <AimPick have={2} options={[3, 7, 14, 30]} onPick={x} onSkip={x} />,
  chest: (x) => <Chest title="for loops" level={3} perfect={6} of={6} onOpen={() => undefined} onNext={x} />,
  chest0: (x) => <Chest title="for loops" level={0} perfect={1} of={6} onOpen={() => undefined} onNext={x} />,
  version: (x) => <VersionUp n={2} name="Jojo" onPlay={x} onNext={x} />,
  version1: (x) => <VersionUp n={1} name="Jojo" onPlay={x} onNext={x} />,
  version5: (x) => <VersionUp n={5} name="Jojo" onPlay={x} onNext={x} />,
  game: (x) => <GameScreen n={2} run={fake} onBack={x} />,
  picture: (x) => <Picture n={3} onNext={x} />,
  picture7: (x) => <Picture n={7} onNext={x} />,
  met: (x) => <Days n={7} met name="Jojo" onNext={x} />,
  days: (x) => <Days n={100} name="Jojo" onNext={x} />,
  snow: (x) => <SnowDay pieces={6} onNext={x} />,
  snow0: (x) => <SnowDay pieces={0} onNext={x} />,
  snow9: (x) => <SnowDay pieces={9} onNext={x} />,
  saved: (x) => <Saved n={12} when="Tuesday" left={1} onNext={x} />,
  back: (x) => <Back name="Jojo" missed={6} lessons={27} streak={0} next="Lists inside lists" onNext={x} onHome={x} />,
  grad: (x) => <Graduate name="Jojo" lessons={74} units={11} onProfile={x} onNext={x} />,
  yours: () => (
    <div className="grid min-h-dvh content-center gap-4 bg-paper p-5">
      <YourCode code={MINE} run={async () => res('Total: 12\n')} />
    </div>
  ),
};
const GROUPS: [string, string, [string, string][]][] = [
  ['Streaks', 'The student’s own code lights the flame and sets the goal.', [['lit', 'Day 1'], ['aim', 'Day 2: pick a goal'], ['picture', 'Days 2 to 7: a picture'], ['met', 'Goal reached']]],
  ['Missing days', 'A gap is never told off. The streak is either safe, or it starts again with the next part.', [['saved', 'A freeze was used'], ['back', 'Back after a few days']]],
  ['Finishing a unit', 'A better unit earns a better chest. It is never luck.', [['chest', 'Every check perfect'], ['chest0', 'One check perfect']]],
  ['Your version', 'The score ladder. Each whole number is a better version of one game they can play.', [['version1', '1.0, after two units'], ['version', '2.0, after four'], ['game', 'Playing 2.0'], ['version5', '5.0, the whole course'], ['grad', 'The very end']]],
  ['Snow days', 'December 15 to January 15. Every part finished adds a piece.', [['snow0', 'The first snow'], ['snow', 'The carrot'], ['snow9', 'Finished']]],
];

function Board() {
  return (
    <main className="board">
      <header>
        <h1>You run the code. It makes the thing happen.</h1>
        <p>These are the app’s real screens, so press the buttons. After a part, students see the usual “done” screen and then one of these at most. Anything else waits for the next part.</p>
      </header>
      {GROUPS.map(([t, s, fs]) => (
        <section key={t}>
          <h2>{t}</h2>
          <p>{s}</p>
          <div className="frames">
            {fs.map(([id, cap]) => (
              <figure key={id}>
                <iframe title={cap} src={`${location.pathname}#${id}`} loading="lazy" />
                <figcaption>{cap}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
function One({ id }: { id: string }) {
  const [run, setRun] = useState(0);
  return <div key={run}>{FRAMES[id]!(() => setRun((r) => r + 1))}</div>;
}
const id = location.hash.slice(1);
createRoot(document.getElementById('root')!).render(FRAMES[id] ? <One id={id} /> : <Board />);
