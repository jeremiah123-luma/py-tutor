// Pip, the mascot: a small snake in our violet, pink and blue. The body is a picture (one per pose, with no face);
// the face is drawn here on top, so Pip can blink, talk and change expression. Both eyes always move together.
import { useEffect, useId, useRef } from 'react';
import { POSES as poses } from './pip-poses';

export type PipMood =
  /** resting, smiling */
  | 'idle'
  /** explaining something: the mouth moves */
  | 'talk'
  /** working something out with you */
  | 'think'
  /** a miss: a quick wobble and a small "oh", never a frown */
  | 'oops'
  /** a right answer or a finished part: hopping */
  | 'cheer'
  /** hello */
  | 'wave'
  | 'sleep';

type Pose = keyof typeof poses;
const POSE: Record<PipMood, Pose> = { idle: 'idle', talk: 'idle', think: 'think', oops: 'think', cheer: 'cheer', wave: 'wave', sleep: 'sleep' };

/** A ^ eye: the happy, closed-smile eye from the logo. */
const happyEye = 'M -0.2 0.09 L 0 -0.1 L 0.2 0.09';
/** A sleeping eye: the same line, turned over. */
const shutEye = 'M -0.19 -0.04 Q 0 0.14 0.19 -0.04';

/** `size` is Pip's height; he is four fifths as wide. */
export function Pip({ mood = 'idle', size = 96, className = '', label }: { mood?: PipMood; size?: number; className?: string; /** read out to screen readers; without it Pip is decoration */ label?: string }) {
  const id = useId();
  const faceRef = useRef<SVGSVGElement>(null);
  // With a mouse, a smiling Pip watches where the pointer goes: the whole face slides a little that way.
  const watches = mood === 'idle' || mood === 'wave' || mood === 'cheer';
  useEffect(() => {
    if (!watches || !window.matchMedia?.('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = faceRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.3);
        const far = Math.max(1, Math.hypot(dx, dy));
        const reach = Math.min(1, far / 260);
        el.style.translate = `${((dx / far) * reach * 3.4).toFixed(2)}% ${((dy / far) * reach * 2.2).toFixed(2)}%`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [watches, mood]);
  const pose = POSE[mood];
  const h = poses[pose];
  // the face is laid out in "head" units: 1 = the head's radius, (0, 0) = its middle
  const eyeX = 0.46;
  const eyeY = mood === 'sleep' ? 0.1 : 0.04;
  const stroke = { fill: 'none', stroke: '#fff', strokeWidth: 0.1, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const dots = mood === 'think' || mood === 'oops';
  const eye = (side: -1 | 1) => (
    <g transform={`translate(${side * eyeX} ${eyeY})`}>
      <g className="pip-eye">
        {mood === 'sleep' ? (
          <path d={shutEye} {...stroke} />
        ) : dots ? (
          // looking up and to the side while thinking; wide and round on a miss
          <ellipse cx={mood === 'think' ? 0.05 : 0} cy={mood === 'think' ? -0.04 : 0} rx={mood === 'oops' ? 0.1 : 0.085} ry={mood === 'oops' ? 0.12 : 0.11} fill="#fff" />
        ) : (
          <path d={happyEye} {...stroke} />
        )}
      </g>
    </g>
  );
  return (
    <span className={`pip pip-${mood} ${className}`} style={{ width: size * 0.8, height: size }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-mood={mood}>
      <span className="pip-shadow" />
      {/* a new pose pops in; the same pose keeps its animation running */}
      <span key={pose} className="pip-pop">
        <span className="pip-body">
          <img src={`/pip/${pose}.webp`} alt="" draggable={false} width={size * 0.8} height={size} decoding="async" />
          <svg ref={faceRef} className="pip-face" viewBox="0 0 0.8 1" aria-hidden="true">
            <g transform={`translate(${h.cx} ${h.cy}) rotate(${h.tilt}) scale(${h.r * 1.16})`}>
              {eye(-1)}
              {eye(1)}
              {mood === 'cheer' ? (
                // a big open smile
                <path d="M -0.27 0.3 Q 0 0.36 0.27 0.3 Q 0.2 0.62 0 0.62 Q -0.2 0.62 -0.27 0.3 Z" fill="#fff" stroke="#fff" strokeWidth={0.05} strokeLinejoin="round" />
              ) : mood === 'talk' ? (
                <g transform="translate(0 0.44)">
                  <ellipse className="pip-mouth-talk" rx={0.15} ry={0.13} fill="#fff" />
                </g>
              ) : mood === 'think' ? (
                // the cursor from >_ : a short flat line, off to one side
                <path d="M 0.02 0.44 L 0.26 0.44" {...stroke} />
              ) : mood === 'oops' ? (
                <ellipse cx={0} cy={0.46} rx={0.09} ry={0.1} fill="none" stroke="#fff" strokeWidth={0.085} />
              ) : mood === 'sleep' ? (
                <path d="M -0.07 0.44 Q 0 0.5 0.07 0.44" {...stroke} strokeWidth={0.085} />
              ) : (
                <path d="M -0.2 0.36 Q 0 0.6 0.2 0.36" {...stroke} />
              )}
              {mood === 'sleep' && (
                <g fill="#fff" fontFamily="var(--font-ui)" fontWeight={700} aria-hidden="true">
                  <text className="pip-z" x={0.75} y={-0.75} fontSize={0.34} id={`${id}-z1`}>
                    z
                  </text>
                  <text className="pip-z pip-z2" x={0.75} y={-0.75} fontSize={0.34}>
                    z
                  </text>
                </g>
              )}
            </g>
          </svg>
        </span>
      </span>
    </span>
  );
}

/** Just Pip's face on a round violet chip, for a chat bubble or a small label. */
export function PipFace({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="-1 -1 2 2" width={size} height={size} className={`shrink-0 rounded-full ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="pip-chip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A78BFA" />
          <stop offset="0.6" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <circle r="1" fill="url(#pip-chip)" />
      <g fill="none" stroke="#fff" strokeWidth="0.15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M -0.62 -0.02 L -0.4 -0.24 L -0.18 -0.02" />
        <path d="M 0.18 -0.02 L 0.4 -0.24 L 0.62 -0.02" />
        <path d="M -0.2 0.3 Q 0 0.52 0.2 0.3" />
      </g>
    </svg>
  );
}
