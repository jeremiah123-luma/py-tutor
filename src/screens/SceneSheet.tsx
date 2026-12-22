// Every step of every lesson's picture on one page (open the app at /#scenes). For checking them, not part of the course.
import type { CSSProperties } from 'react';
import { sceneFor, sceneKeys } from '../curriculum/scenes';
import { SceneStage } from '../ui/Scene';

const TINTS = ['var(--tag-violet)', 'var(--tag-blue)', 'var(--tag-pink)', 'var(--tag-green)'];

export function SceneSheet() {
  const units = [...new Set(sceneKeys.map((k) => k.split('/')[0]))];
  return (
    <main className="flex flex-col gap-8 p-6">
      {sceneKeys.map((k) => {
        const [unit, lesson] = k.split('/');
        return (
          <section key={k} data-scene={k} style={{ '--unit': TINTS[units.indexOf(unit) % TINTS.length] } as CSSProperties}>
            <h2 className="mb-2 text-sm font-semibold">{k}</h2>
            <div className="flex gap-4">
              {sceneFor(unit, lesson)!.map((s, i) => (
                <div key={i} className="w-[340px] shrink-0">
                  <SceneStage step={s} />
                  <p className="fun mt-3 text-base leading-snug font-medium">{s.say}</p>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
