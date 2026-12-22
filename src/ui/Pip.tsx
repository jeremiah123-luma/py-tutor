// Pip, the snake who coaches. Each pose is one drawing with its own small movement inside (scripts/art/pip.py makes them).
// He is for moments, not decoration: saying hello, one spot per unit on the path, a good run of answers, a finished
// part, an empty chat. Not in menus, not on buttons, not on every question.
export type PipPose =
  | 'hello'
  /** a jump: a good run, a finished part */
  | 'cheer'
  | 'think'
  /** peeking over his own coil: a second look at something missed */
  | 'oops'
  | 'love'
  | 'music'
  /** a torch in his tail */
  | 'proud'
  | 'sad'
  /** away for a while */
  | 'sleep'
  /** at his laptop */
  | 'code'
  /** the cup: a finished lesson */
  | 'win'
  | 'look';

/** size: how tall he is. Keep it at 72 or more, or the drawing turns to mush: use PipFace for anything smaller. */
export function Pip({ pose = 'hello', size = 120, still, className = '' }: { pose?: PipPose; size?: number; still?: boolean; className?: string }) {
  return <img src={`/pip/${pose}${still ? '-still' : ''}.svg`} alt="" aria-hidden="true" draggable={false} width={Math.round((size * 860) / 930)} height={size} className={`pip ${className}`} />;
}

/** Just his face, beside what he says in a chat. It holds still. */
export function PipFace({ size = 28 }: { size?: number }) {
  return (
    <span className="pip-face" style={{ width: size, height: size }} aria-hidden="true">
      <img src="/pip/face.svg" alt="" draggable={false} />
    </span>
  );
}
