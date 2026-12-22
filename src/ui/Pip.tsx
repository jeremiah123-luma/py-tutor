// Pip, for now: a plain orb in our violet, pink and blue. It has no face on purpose. The moods stay, so whatever Pip
// becomes later only has to replace this file.
export type PipMood =
  /** resting */
  | 'idle'
  /** explaining something */
  | 'talk'
  /** working something out with you: the colours turn faster */
  | 'think'
  /** a miss: a small shake */
  | 'oops'
  /** a right answer or a finished part: two hops */
  | 'cheer'
  /** hello */
  | 'wave'
  | 'sleep';

export function Pip({ mood = 'idle', size = 96, className = '', label }: { mood?: PipMood; size?: number; className?: string; /** read out to screen readers; without it the orb is decoration */ label?: string }) {
  return (
    <span className={`orb orb-${mood} ${className}`} style={{ width: size, height: size, fontSize: size }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span />
    </span>
  );
}

/** The small one beside a name or a message. It holds still. */
export function PipFace({ size = 28 }: { size?: number }) {
  return (
    <span className="orb orb-chip" style={{ width: size, height: size, fontSize: size }} aria-hidden="true">
      <span />
    </span>
  );
}
