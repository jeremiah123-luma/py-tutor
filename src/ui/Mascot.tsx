// The >_ mascot: our chrome logo as a face (renders in public/art/face-*.webp, made by scripts/art/render_mascot.mjs).
// It shows the >_ prompt, then turns into ^_^ and blinks now and then. `mood` lets other screens set its face (>_< on
// a miss). Reduced motion: the face, still.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { whenSplashGone } from './splash';

export type Mood = 'happy' | 'oops' | 'prompt';
type Face = Mood | 'blink';

const LABEL: Record<Mood, string> = { happy: '^_^', oops: '>_<', prompt: '>_' };
const src = (f: Face) => `/art/face-${f}.webp`;

// fetch every face up front so a swap never waits on the network
if (typeof window !== 'undefined') for (const f of ['prompt', 'happy', 'oops', 'blink'] as Face[]) new Image().src = src(f);

export function Mascot({ mood = 'happy', size = 72, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const reduce = useReducedMotion();
  const [face, setFace] = useState<Face>(reduce ? mood : 'prompt');
  const [booted, setBooted] = useState(!!reduce);
  const [blink, setBlink] = useState(false);

  // the boot: the >_ prompt sits a beat after the start-up screen leaves, then it smiles
  useEffect(() => {
    if (reduce) return;
    let live = true;
    let t = 0;
    whenSplashGone().then(() => {
      if (!live) return;
      t = window.setTimeout(() => {
        setBooted(true);
        setFace(mood);
      }, 1300);
    });
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // the boot runs once; later moods swap the face directly (below)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  useEffect(() => {
    if (booted) setFace(mood);
  }, [mood, booted]);

  // an idle blink every few seconds, only while happy
  useEffect(() => {
    if (reduce || !booted || mood !== 'happy') return;
    let off = 0;
    const id = window.setInterval(() => {
      setBlink(true);
      off = window.setTimeout(() => setBlink(false), 140);
    }, 3800);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(off);
    };
  }, [reduce, booted, mood]);


  return (
    <span
      role="img"
      aria-label={`py-tutor's face: ${LABEL[booted ? mood : 'prompt']}`}
      className={`relative grid place-items-center overflow-hidden rounded-[28%] bg-[#111] shadow-[0_14px_34px_-10px_rgb(29_21_48/0.7),inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-ink/10 ${className}`}
      style={{ width: size, height: size }}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={face}
          src={src(face)}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute w-[82%]"
          style={{ visibility: blink ? 'hidden' : 'visible' }}
          initial={reduce ? false : { opacity: 0, scale: 0.7, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.85, transition: { duration: 0.18 } }}
          transition={{ type: 'spring', duration: 0.4, bounce: 0.4 }}
        />
      </AnimatePresence>
      {/* the blink is a straight swap, no motion: it lasts 140 ms */}
      <img src={src('blink')} alt="" aria-hidden="true" draggable={false} className="absolute w-[82%]" style={{ visibility: blink ? 'visible' : 'hidden' }} />
    </span>
  );
}
