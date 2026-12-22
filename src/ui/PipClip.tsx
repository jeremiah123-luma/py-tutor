// Pip acting out a unit's idea: a short 3D loop, one per unit (scripts/art/pip3d renders them).
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type { ConceptId } from '../types';

/** What each clip shows, for anyone who can't see it. */
export const CLIPS: Partial<Record<ConceptId, string>> = {
  basics: 'Pip watches balls hop in and out of a box labelled score.',
  'strings-lists': 'Pip looks along a row of blocks numbered 0 to 4, and each one jumps as he gets to it.',
  branching: 'A road splits at a sign that says if and else. Pip takes one side, then the other.',
  'for-loops': 'Pip does lap after lap round a bowl.',
  functions: 'A ball drops into a machine labelled def, and a gold cube comes out.',
  'str-methods': 'Pip slithers through an arch labelled upper and comes out gold.',
  'while-loops': 'Pip keeps going on a treadmill under a sign that says True.',
  files: 'A drawer labelled notes.txt opens and Pip comes up with a page.',
  dictionaries: 'Four little doors say tea, pie, jam and egg. One opens at a time, with Pip behind it.',
  classes: 'A press stamps out one little Pip after another.',
  exceptions: 'Pip falls, and a trampoline labelled except bounces him back up.',
};

export function PipClip({ concept, className = '', lazy = false }: { concept: ConceptId; className?: string; /** one of many on the page: load it only once it is on screen */ lazy?: boolean }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  // only runs while it is on screen; phones on low power refuse to autoplay, and then the still picture stays
  useEffect(() => {
    const v = ref.current;
    if (!v || reduce) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduce, concept]);
  const said = CLIPS[concept];
  if (!said) return null;
  const at = `/pip/clips/${concept}`;
  return (
    <div className={`pip-clip ${className}`}>
      <video key={concept} ref={ref} poster={`${at}.webp`} muted loop playsInline preload={lazy ? 'none' : 'auto'} width={960} height={720} role="img" aria-label={said} disablePictureInPicture>
        <source src={`${at}.webm`} type="video/webm" />
        <source src={`${at}.mp4`} type="video/mp4" />
      </video>
    </div>
  );
}
