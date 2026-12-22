// Pip, the mascot: a small snake in our violet, pink and blue. The body is a picture (one per pose, with no face);
// the head's front (jaw, snout, eyes, mouth, forked tongue) is drawn here on top, so Pip can blink, talk and change
// expression. The lids of both eyes are one shape and the pupils another, so the eyes can only ever move together.
import { useEffect, useId, useRef, useState } from 'react';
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

/** How the face sits on each picture's head, on top of what pip-poses.ts measured: a nudge in head units, a tilt in degrees. */
const SEAT: Record<Pose, { x: number; y: number; tilt: number; neck: { x: number; w: number } }> = {
  idle: { x: 0, y: 0, tilt: 2, neck: { x: -0.06, w: 0.52 } },
  wave: { x: 0, y: 0, tilt: 3, neck: { x: -0.04, w: 0.52 } },
  think: { x: 0, y: 0, tilt: 5, neck: { x: 0.06, w: 0.4 } },
  cheer: { x: 0, y: 0, tilt: 0, neck: { x: 0, w: 0.44 } },
  sleep: { x: 0, y: 0.08, tilt: -4, neck: { x: 0, w: 0.6 } },
};

/** The end of the tail in think.webp, in fractions of the picture's height (trace it again if that picture changes). */
const TAIL_TIP = 'M 0.4775 0.432 C 0.475 0.405 0.493 0.387 0.519 0.387 C 0.546 0.387 0.578 0.42 0.598 0.4435 L 0.636 0.503 L 0.554 0.54 C 0.543 0.515 0.515 0.478 0.488 0.453 C 0.481 0.446 0.479 0.441 0.4775 0.432 Z';

// Everything below is laid out in "head" units: 1 = the head's radius, (0, 0) = its middle.

/** How high the eyes sit and their radius. Bigger on a small Pip, so they still read. */
type Eyes = { y: number; r: number };
const EYES: Eyes = { y: -0.14, r: 0.385 };
const EYES_SMALL: Eyes = { y: -0.15, r: 0.43 };

// The eyes are laid out in "eye" units: 1 = an eye's radius, (0, 0) = the point between the two.
/** Each eye's middle, left and right of that point: round and nearly touching. */
const EYE_X = 1.05;

/** What the eyes do in each mood. The whites are always two full circles; the lids and the pupils' size say the rest. */
type Look = {
  /** pupil radius: small = startled, large = delighted */
  pupil: number;
  /** where the pupils rest */
  gaze?: [number, number];
  /** the cheeks push up from below: height at the eye's corners, and in the middle */
  cheek?: [number, number];
  /** the upper lid's edge: height at the nose side, and at the outer side */
  lid?: [number, number];
};
const LOOK: Record<PipMood, Look> = {
  idle: { pupil: 0.68 },
  talk: { pupil: 0.68 },
  wave: { pupil: 0.78, gaze: [0, -0.08], cheek: [0.74, 0.5] },
  cheer: { pupil: 0.82, gaze: [0, -0.15], cheek: [0.58, 0.28] },
  think: { pupil: 0.58, gaze: [0.27, -0.23], lid: [-0.8, -0.8] },
  // starts startled (see pip-startle and pip-worry), and ends here
  oops: { pupil: 0.64, gaze: [0, 0.02], lid: [-1.16, -0.5] },
  sleep: { pupil: 0.68 },
};

const INK = '#2A0A52';
const line = { fill: 'none', stroke: INK, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** The gradients, once per Pip: ids must not be shared, since a page holds many of them. */
function Paint({ id }: { id: string }) {
  return (
    <defs>
      {/* the jaw takes the head's own violet and fades in from above, so there is no seam */}
      <linearGradient id={`${id}-jaw`} gradientUnits="userSpaceOnUse" x1="0" y1="0.18" x2="0" y2="1">
        <stop offset="0" stopColor="#7A38CC" stopOpacity="0" />
        <stop offset="0.21" stopColor="#7434C4" />
        <stop offset="0.7" stopColor="#6A2BB0" />
        <stop offset="1" stopColor="#8A2F9C" />
      </linearGradient>
      {/* the pink light round the edge of the render */}
      <radialGradient id={`${id}-rim`} gradientUnits="userSpaceOnUse" cx="0" cy="-0.3" r="1.32">
        <stop offset="0.84" stopColor="#C04FC0" stopOpacity="0" />
        <stop offset="1" stopColor="#C04FC0" stopOpacity="0.6" />
      </radialGradient>
      {/* lighter in the middle, gone at the rim: a rounded snout, not a patch */}
      <radialGradient id={`${id}-snout`} cx="0.5" cy="0.5" r="0.5" fx="0.42" fy="0.3">
        <stop offset="0" stopColor="#DDBBFF" />
        <stop offset="0.45" stopColor="#C394FF" />
        <stop offset="0.78" stopColor="#A66BF3" stopOpacity="0.85" />
        <stop offset="1" stopColor="#8A48DC" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-blush`}>
        <stop offset="0" stopColor="#FF5FB4" stopOpacity="0.75" />
        <stop offset="1" stopColor="#FF5FB4" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-shade`}>
        <stop offset="0.55" stopColor="#2A0A52" stopOpacity="0.5" />
        <stop offset="1" stopColor="#2A0A52" stopOpacity="0" />
      </radialGradient>
      {/* the lids are the head's own violet; the cheeks a little lighter, like the snout they come from */}
      <linearGradient id={`${id}-lid`} gradientUnits="userSpaceOnUse" x1="0" y1="-1" x2="0" y2="1">
        <stop offset="0" stopColor="#9150F2" />
        <stop offset="1" stopColor="#7038D4" />
      </linearGradient>
      <linearGradient id={`${id}-cheek`} gradientUnits="userSpaceOnUse" x1="0" y1="0.2" x2="0" y2="1">
        <stop offset="0" stopColor="#8E50EE" />
        <stop offset="1" stopColor="#A66DF4" />
      </linearGradient>
      <linearGradient id={`${id}-tongue`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="0.4">
        <stop offset="0" stopColor="#C81440" />
        <stop offset="0.5" stopColor="#FF3B5F" />
      </linearGradient>
      {/* out of an open mouth: dark at the root */}
      <linearGradient id={`${id}-deep`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="0.3">
        <stop offset="0" stopColor="#3A0A4E" />
        <stop offset="0.7" stopColor="#FF3B5F" />
      </linearGradient>
      <clipPath id={`${id}-eyes`}>
        <circle cx={-EYE_X} r="1" />
        <circle cx={EYE_X} r="1" />
      </clipPath>
    </defs>
  );
}

/** Both eyes. Everything that moves is one group holding both sides. */
function Eyes({ id, eyes, mood, small }: { id: string; eyes: Eyes; mood: PipMood; small: boolean }) {
  const { pupil, gaze = [0, 0], cheek, lid } = LOOK[mood];
  const both = [-1, 1] as const;
  const url = (n: string) => `url(#${id}-${n})`;
  const shut = mood === 'sleep';
  // where the lids meet: turned up for a happy Pip (^ ^), hanging deep in sleep, nearly straight in a blink (a deep
  // curve halfway down looks cross)
  // (no wider than the eye, or it would show in the other one)
  const seam = cheek ? 'M -1.04 0.62 Q 0 -0.12 1.04 0.62' : shut ? 'M -1.04 0.1 Q 0 1.06 1.04 0.1' : 'M -1.04 0.34 Q 0 0.7 1.04 0.34';
  const lash = cheek ? 'M -0.78 0.46 Q 0 0.04 0.78 0.46' : shut ? 'M -0.78 0.31 Q 0 0.85 0.78 0.31' : 'M -0.78 0.42 Q 0 0.62 0.78 0.42';
  return (
    <g transform={`translate(0 ${eyes.y}) scale(${eyes.r})`}>
      <g className="pip-eyes">
        {both.map((s) => (
          <ellipse key={s} cx={s * EYE_X} cy={cheek ? -0.12 : 0.1} rx="1.2" ry={cheek ? 1.02 : 1.16} fill={url('shade')} opacity={shut ? 0.5 : 0.8} />
        ))}
        <g clipPath={url('eyes')}>
          {/* a hair smaller than the lids over them, so no white shows round a shut eye */}
          {!shut && both.map((s) => <circle key={s} cx={s * EYE_X} r="0.985" fill="#fff" />)}
          {!shut && (
            <g className="pip-look">
              <g className="pip-beat">
                {both.map((s) => (
                  // set a touch toward the nose, which is what makes a stare friendly
                  <g key={s} transform={`translate(${s * (EYE_X - 0.04) + gaze[0]} ${gaze[1]})`}>
                    <g className="pip-pupil">
                      <g transform={`scale(${pupil})`}>
                        <circle r="1" fill="#170A2E" />
                        <ellipse cx="-0.36" cy="-0.42" rx={small ? 0.4 : 0.34} ry={small ? 0.3 : 0.23} transform="rotate(-42 -0.36 -0.42)" fill="#fff" />
                        {!small && <ellipse cx="0.42" cy="0.44" rx="0.17" ry="0.11" transform="rotate(-42 0.42 0.44)" fill="#fff" />}
                      </g>
                    </g>
                  </g>
                ))}
              </g>
            </g>
          )}
          {cheek && (
            <g className="pip-cheeks">
              {both.map((s) => (
                <path key={s} transform={`translate(${s * EYE_X} 0)`} d={`M -1.04 ${cheek[0]} Q 0 ${2 * cheek[1] - cheek[0]} 1.04 ${cheek[0]} V 2 H -1.04 Z`} fill={url('cheek')} />
              ))}
            </g>
          )}
          {lid && (
            <g className="pip-brow">
              {both.map((s) => (
                <path key={s} transform={`translate(${s * EYE_X} 0) scale(${s} 1)`} d={`M -1.04 ${lid[0]} Q 0 ${(lid[0] + lid[1]) / 2 - (lid[0] === lid[1] ? 0 : 0.06)} 1.04 ${lid[1]} V -3 H -1.04 Z`} fill={url('lid')} />
              ))}
            </g>
          )}
          {/* the blink: an upper and a lower lid, meeting at the seam */}
          <g className={shut ? undefined : 'pip-lids-low'}>
            {both.map((s) => (
              <path key={s} transform={`translate(${s * EYE_X} 0)`} d={`${seam} V 2 H -1.04 Z`} fill={url('lid')} />
            ))}
          </g>
          <g className={shut ? undefined : 'pip-lids'}>
            {both.map((s) => (
              <g key={s} transform={`translate(${s * EYE_X} 0)`}>
                <path d={`${seam} V -3 H -1.04 Z`} fill={url('lid')} />
                <path d={lash} {...line} strokeWidth={small ? 0.28 : 0.17} />
              </g>
            ))}
          </g>
        </g>
      </g>
    </g>
  );
}

/** The forked tongue, hung from (0, 0). */
function Tongue({ id, y, scale = 1, still = false, deep = false }: { id: string; y: number; scale?: number; still?: boolean; deep?: boolean }) {
  const d = 'M 0 0.03 V 0.2 Q 0 0.29 -0.12 0.35 M 0 0.2 Q 0 0.29 0.12 0.35';
  const fork = 'M 0 0.2 Q 0 0.29 -0.12 0.35 M 0 0.2 Q 0 0.29 0.12 0.35';
  return (
    <g transform={`translate(0 ${y}) scale(${scale})`}>
      <g className={still ? undefined : 'pip-tongue'}>
        <path d={deep ? fork : d} fill="none" stroke="#7A0F4B" strokeOpacity="0.4" strokeWidth={deep ? 0.11 : 0.13} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 0.025)" />
        <path d={d} fill="none" stroke={`url(#${id}-${deep ? 'deep' : 'tongue'})`} strokeWidth="0.11" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

/** Two little milk-white fangs, short and round-tipped. Each is hung from a point on the upper lip: [x, y, turn]. */
function Fangs({ at, size = 1 }: { at: [number, number, number][]; size?: number }) {
  const d = 'M -0.068 0 H 0.068 C 0.074 0.085 0.05 0.14 0 0.14 C -0.05 0.14 -0.074 0.085 -0.068 0 Z';
  return at.map(([x, y, turn]) => (
    <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d={d} fill={INK} opacity="0.32" transform="translate(0 0.016) scale(1.16 1.06)" />
      <path d={d} fill="#fff" />
    </g>
  ));
}

function Mouth({ id, mood, small }: { id: string; mood: PipMood; small: boolean }) {
  const w = small ? 0.1 : 0.06;
  const clip = `${id}-mouth`;
  // under about 64px they would only be specks, so a small Pip has none
  const fangs = (at: [number, number, number][], size?: number) => !small && <Fangs at={at} size={size} />;
  /** an open mouth: dark inside, a soft tongue at the back */
  const open = (d: string, tongueY: number | null) => (
    <>
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="#3A0A4E" />
      {tongueY !== null && <ellipse clipPath={`url(#${clip})`} cx="0" cy={tongueY} rx="0.24" ry="0.17" fill="#FF4F78" />}
    </>
  );
  switch (mood) {
    case 'cheer':
      return (
        <>
          {open('M -0.46 0.36 Q 0 0.5 0.46 0.36 Q 0.44 0.88 0 0.88 Q -0.44 0.88 -0.46 0.36 Z', null)}
          {fangs([[-0.25, 0.41, 4], [0.25, 0.41, -4]], 1.12)}
          <path d="M -0.52 0.33 Q -0.48 0.36 -0.46 0.37 Q 0 0.5 0.46 0.37 Q 0.48 0.36 0.52 0.33" {...line} strokeWidth={w} />
          <Tongue id={id} y={0.52} scale={1.4} deep />
        </>
      );
    case 'talk':
      return (
        <>
          <g className="pip-mouth-talk">{open('M -0.32 0.44 Q 0 0.58 0.32 0.44 Q 0.3 0.84 0 0.84 Q -0.3 0.84 -0.32 0.44 Z', 0.82)}</g>
          {fangs([[-0.18, 0.49, 6], [0.18, 0.49, -6]])}
          <path d="M -0.5 0.37 Q -0.42 0.42 -0.32 0.45 Q 0 0.58 0.32 0.45 Q 0.42 0.42 0.5 0.37" {...line} strokeWidth={w} />
        </>
      );
    case 'think':
      return (
        <>
          {fangs([[-0.01, 0.566, 0], [0.23, 0.522, -16]], 0.9)}
          <path d="M -0.16 0.55 Q 0.12 0.62 0.38 0.44" {...line} strokeWidth={w} />
        </>
      );
    case 'oops':
      return (
        <>
          {open('M -0.14 0.58 A 0.14 0.16 0 1 1 0.14 0.58 A 0.14 0.16 0 1 1 -0.14 0.58 Z', 0.74)}
          {!small && (
            <g clipPath={`url(#${clip})`}>
              <Fangs at={[[-0.074, 0.432, 0], [0.074, 0.432, 0]]} size={0.62} />
            </g>
          )}
        </>
      );
    case 'sleep':
      return (
        <>
          <Tongue id={id} y={0.52} scale={0.62} still />
          {fangs([[-0.14, 0.508, 6], [0.14, 0.508, -6]], 0.62)}
          <path d="M -0.26 0.46 Q 0 0.6 0.26 0.46" {...line} strokeWidth={w} />
        </>
      );
    case 'wave':
      return (
        <>
          {open('M -0.36 0.47 Q 0 0.62 0.36 0.47 Q 0.28 0.76 0 0.76 Q -0.28 0.76 -0.36 0.47 Z', null)}
          {fangs([[-0.2, 0.52, 5], [0.2, 0.52, -5]])}
          <Tongue id={id} y={0.585} scale={1.1} deep />
          <path d="M -0.52 0.36 Q -0.45 0.43 -0.36 0.47 Q 0 0.62 0.36 0.47 Q 0.45 0.43 0.52 0.36" {...line} strokeWidth={w} />
        </>
      );
    default:
      return (
        <>
          <Tongue id={id} y={0.58} scale={small ? 1.15 : 1} />
          {fangs([[-0.21, 0.552, 8], [0.21, 0.552, -8]])}
          <path d="M -0.5 0.38 Q -0.3 0.58 0 0.58 Q 0.3 0.58 0.5 0.38" {...line} strokeWidth={w} />
        </>
      );
  }
}

/** A rounded diamond, like a snake's scale. */
const scale = (x: number, y: number, r: number) => `M ${x} ${y - r} Q ${x + r * 0.9} ${y - r * 0.35} ${x + r * 0.8} ${y} Q ${x + r * 0.6} ${y + r * 0.7} ${x} ${y + r} Q ${x - r * 0.6} ${y + r * 0.7} ${x - r * 0.8} ${y} Q ${x - r * 0.9} ${y - r * 0.35} ${x} ${y - r} Z`;

// leaves the picture's outline at the cheeks, in the direction it is already going, and rounds into a wider chin
const JAW = 'M -0.96 0.1 L -0.955 0.28 C -0.885 0.62 -0.72 1 0 1 C 0.72 1 0.885 0.62 0.955 0.28 L 0.96 0.1 Z';

/** The front of Pip's head. */
function Face({ id, mood, small, neck, tilt = 0 }: { id: string; mood: PipMood; small: boolean; /** where the neck meets the chin, and half its width */ neck?: { x: number; w: number }; /** the face's tilt; the jaw stays straight, to meet the picture */ tilt?: number }) {
  const eyes = small ? EYES_SMALL : EYES;
  const url = (n: string) => `url(#${id}-${n})`;
  return (
    <>
      <Paint id={id} />
      {/* the chin's shadow on the neck */}
      {neck && <ellipse cx={neck.x} cy="0.96" rx={neck.w} ry="0.26" fill={url('shade')} />}
      {/* a wide jaw: this is what turns the round head into a snake's */}
      <g transform={`rotate(${-tilt})`}>
        <path d={JAW} fill={url('jaw')} />
        <path d={JAW} fill={url('rim')} />
      </g>
      <ellipse cx="0" cy="0.55" rx="0.84" ry="0.43" fill={url('snout')} />
      <ellipse cx="-0.7" cy="0.36" rx="0.21" ry="0.15" fill={url('blush')} />
      <ellipse cx="0.7" cy="0.36" rx="0.21" ry="0.15" fill={url('blush')} />
      {!small && (
        // three soft scales on the crown
        <g fill="#5B21B6" opacity="0.34">
          <path d={scale(0, -0.72, 0.1)} />
          <path d={scale(-0.17, -0.62, 0.075)} />
          <path d={scale(0.17, -0.62, 0.075)} />
        </g>
      )}
      {!small && (
        <g fill={INK} opacity="0.75">
          <ellipse cx="-0.1" cy="0.32" rx="0.032" ry="0.045" transform="rotate(20 -0.1 0.32)" />
          <ellipse cx="0.1" cy="0.32" rx="0.032" ry="0.045" transform="rotate(-20 0.1 0.32)" />
        </g>
      )}
      <Eyes id={id} eyes={eyes} mood={mood} small={small} />
      <Mouth id={id} mood={mood} small={small} />
    </>
  );
}

/** useId, without the characters that break url(#...) */
const usePaintId = () => `pip${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

/** How long the lids take to shut on a change of mood; the same as pip-shut in app.css. */
const SHUT_MS = 110;

/** Poses whose picture is here. Pip's face is drawn at once, so without this it could float for a moment with no head. */
const here = new Set<string>();
let fetching = false;
/** Once the first Pip is up, get his other poses, so he never has to wait to change. */
const fetchPoses = () => {
  if (fetching) return;
  fetching = true;
  for (const p of new Set(Object.values(POSE))) {
    const img = new Image();
    img.onload = () => here.add(p);
    img.src = `/pip/${p}.webp`;
  }
};

/** `size` is Pip's height; he is four fifths as wide. */
export function Pip({ mood = 'idle', size = 96, className = '', label }: { mood?: PipMood; size?: number; className?: string; /** read out to screen readers; without it Pip is decoration */ label?: string }) {
  const id = usePaintId();
  const faceRef = useRef<SVGSVGElement>(null);
  // A new mood goes through a blink: the lids shut on the old face, and open on the new one.
  const [face, setFace] = useState<{ mood: PipMood; lids?: 'opening'; swapped?: boolean }>({ mood });
  const shown = face.mood;
  useEffect(() => {
    if (mood === shown) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    new Image().src = `/pip/${POSE[mood]}.webp`; // so the new pose is there when the eyes open
    const t = window.setTimeout(() => setFace((f) => ({ mood, lids: 'opening', swapped: f.swapped || POSE[mood] !== POSE[f.mood] })), still ? 0 : SHUT_MS);
    return () => window.clearTimeout(t);
  }, [mood, shown]);
  // With a mouse, a smiling Pip watches where the pointer goes: both pupils move that way, and the face leans a hair.
  const watches = shown === 'idle' || shown === 'wave' || shown === 'cheer';
  useEffect(() => {
    if (!watches || !window.matchMedia?.('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = faceRef.current;
        const look = el?.querySelector<SVGGElement>('.pip-look');
        if (!el || !look) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.3);
        const far = Math.max(1, Math.hypot(dx, dy));
        const reach = Math.min(1, far / 260);
        const [x, y] = [(dx / far) * reach, (dy / far) * reach];
        // the bigger the pupils, the less room they have
        const room = Math.min(0.24, (1 - LOOK[shown].pupil) * 0.8);
        look.style.translate = `${(x * room).toFixed(3)}px ${(y * room * 0.85).toFixed(3)}px`;
        el.style.translate = `${(x * 0.7).toFixed(2)}% ${(y * 0.4).toFixed(2)}%`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [watches, shown]);
  const pose = POSE[shown];
  const [, redraw] = useState(0);
  const arrived = () => {
    here.add(pose);
    redraw((n) => n + 1);
    fetchPoses();
  };
  const up = here.has(pose);
  const h = poses[pose];
  const seat = SEAT[pose];
  return (
    <span className={`pip pip-${shown} ${className}`} style={{ width: size * 0.8, height: size }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-mood={mood}>
      <span className="pip-shadow" />
      {/* he pops in once; after that a new pose arrives behind the blink, with a small bounce */}
      <span key={pose} className={!up ? 'pip-wait' : face.swapped ? 'pip-swap' : 'pip-pop'}>
        <span className="pip-body">
          <img src={`/pip/${pose}.webp`} alt="" draggable={false} width={size * 0.8} height={size} decoding="async" onLoad={arrived} onError={arrived} />
          <svg ref={faceRef} className="pip-face" data-lids={mood === shown ? face.lids : 'shutting'} viewBox="0 0 0.8 1" aria-hidden="true">
            <g transform={`translate(${h.cx + seat.x * h.r} ${h.cy + seat.y * h.r}) rotate(${h.tilt + seat.tilt}) scale(${h.r})`}>
              <Face id={id} mood={shown} small={size < 64} neck={seat.neck} tilt={seat.tilt} />
              {shown === 'sleep' && (
                <g fill="currentColor" fontFamily="var(--font-ui)" fontWeight={700} aria-hidden="true">
                  <text className="pip-z" x={0.87} y={-0.87} fontSize={0.4}>
                    z
                  </text>
                  <text className="pip-z pip-z2" x={0.87} y={-0.87} fontSize={0.4}>
                    z
                  </text>
                </g>
              )}
            </g>
            {pose === 'think' && (
              // the tail's tip taps his chin: the same picture again, only that bit, in front of the jaw
              <>
                <clipPath id={`${id}-tip`}>
                  <path d={TAIL_TIP} />
                </clipPath>
                <ellipse cx="0.5" cy="0.412" rx="0.045" ry="0.045" fill={`url(#${id}-shade)`} />
                <image href="/pip/think.webp" width="0.8" height="1" clipPath={`url(#${id}-tip)`} />
              </>
            )}
          </svg>
        </span>
      </span>
    </span>
  );
}

/** Just Pip's face on a round violet chip, for a chat bubble or a small label. */
export function PipFace({ size = 28, className = '' }: { size?: number; className?: string }) {
  const id = usePaintId();
  return (
    <svg viewBox="-1 -1 2 2" width={size} height={size} className={`pip-chip shrink-0 rounded-full ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-chip`} cx="0.38" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#B57BFF" />
          <stop offset="0.5" stopColor="#8345EA" />
          <stop offset="1" stopColor="#5B28B4" />
        </radialGradient>
      </defs>
      <circle r="1" fill={`url(#${id}-chip)`} />
      <g transform="translate(0 -0.08) scale(0.94)">
        <Face id={id} mood="idle" small />
      </g>
    </svg>
  );
}
