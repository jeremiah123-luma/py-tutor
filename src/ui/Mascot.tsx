// The >_ mascot: our logo as a face. It types its own prompt (">", then the blinking "_"), then turns into "^_^"
// and blinks now and then. `mood` lets other screens set its face (">_<" on a miss). Reduced motion: the face, still.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { whenSplashGone } from './splash';

export type Mood = 'happy' | 'oops' | 'prompt';

const FACE: Record<Mood, string> = { happy: '^_^', oops: '>_<', prompt: '>_' };

export function Mascot({ mood = 'happy', size = 72, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const reduce = useReducedMotion();
  // the boot sequence: '' -> '>' -> '>_' (caret blinks) -> the mood's face
  const [face, setFace] = useState(reduce ? FACE[mood] : '');
  const [booted, setBooted] = useState(!!reduce);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (reduce) return;
    // wait for the start-up screen to leave, or the typing plays behind it
    let live = true;
    const t: number[] = [];
    whenSplashGone().then(() => {
      if (!live) return;
      t.push(
        window.setTimeout(() => setFace('>'), 250),
        window.setTimeout(() => setFace('>_'), 500),
        window.setTimeout(() => {
          setBooted(true);
          setFace(FACE[mood]);
        }, 1900),
      );
    });
    return () => {
      live = false;
      t.forEach(window.clearTimeout);
    };
    // the boot runs once; later moods swap the face directly (below)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  useEffect(() => {
    if (booted) setFace(FACE[mood]);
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

  const shown = blink ? '-_-' : face;
  const typing = !booted;

  return (
    <span
      role="img"
      aria-label={`py-tutor's face: ${FACE[mood]}`}
      className={`relative grid place-items-center rounded-[28%] bg-[#111] font-code font-semibold text-[#C4B5FD] shadow-[0_14px_34px_-10px_rgb(29_21_48/0.7),inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-ink/10 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.3 }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={typing ? 'typing' : shown}
          aria-hidden="true"
          className="block leading-none tracking-[-0.04em] whitespace-pre"
          initial={reduce || typing ? false : { opacity: 0, scale: 0.7, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.35 }}
        >
          {typing ? (
            <>
              {face.slice(0, 1) || ' '}
              <span className={face.length > 1 ? 'caret-blink' : 'opacity-0'}>_</span>
            </>
          ) : (
            shown
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
