// Pip on the path, seen from above on his stone, acting out what the unit teaches. Three stars under him: half the unit
// done, all of it done, and every Quick check perfect. In a unit still ahead he waits in grey, and doesn't move.
import { useMemo } from 'react';
import { Stage } from '../moments/parts';
import type { Draw } from '../moments/draw';
import { grey } from './path';
import { at, type Ctx } from './rig';
import { stars as row, stone, TOP } from './top';

const W = 700, H = 920;
export function TopPip({ id, stars, later }: { id: string; stars: number; later?: boolean }) {
  const draw = useMemo<Draw>(() => {
    const all = (c: Ctx, t: number) => at(c, W / 2, 420, 0, 1, () => (stone(c), TOP[id]?.(c, t), row(c, stars, t)));
    return later ? (c, t) => grey(c, 0, 0, W, H, (d) => all(d, t)) : all;
  }, [id, stars, later]);
  return <Stage draw={draw} w={W} h={H} frozen={later} />;
}
