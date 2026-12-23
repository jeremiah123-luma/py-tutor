// One of Pip's small pictures, live. size is how tall it is; the wide ones (two snakes, a cable) take the room they need.
import { useMemo } from 'react';
import { Stage } from '../moments/parts';
import { SPOTS, tag, WIDE, type SpotId } from './spots';

const TALL = 232;
export function PipSpot({ id, size = 150, name, className = '' }: { id: SpotId; size?: number; /** what the name tag says */ name?: string; className?: string }) {
  const draw = useMemo(() => (id === 'tag' ? tag(name ?? '') : SPOTS[id]), [id, name]), w = WIDE[id] ?? 260;
  return (
    <span className={`pip block ${className}`} style={{ width: Math.round((size * w) / TALL), maxWidth: '100%' }} data-pip={id}>
      <Stage key={id} draw={draw} w={w} h={TALL} />
    </span>
  );
}
