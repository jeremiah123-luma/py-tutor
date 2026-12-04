// The empty Ask box types real questions a student asks, then erases them, so you can see what's worth asking.
// It starts on the plain placeholder, waits, then cycles. Off while you type, and off with reduced motion.
import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

export const PLAIN = 'Ask the tutor anything…';

export const QUESTIONS = [
  'what does .get() do if the key isn’t there?',
  'why does my loop print one extra time?',
  'what’s the difference between return and print?',
  'how do I read a file one line at a time?',
  'what is self in a class?',
  'why is my output missing a space?',
];

export function useTypedQuestions(active: boolean) {
  const reduce = useReducedMotion();
  const [text, setText] = useState(PLAIN);

  useEffect(() => {
    if (!active || reduce) {
      setText(PLAIN);
      return;
    }
    let q = 0, i = 0, phase: 'wait' | 'type' | 'hold' | 'erase' = 'wait';
    let t = 0;
    const step = () => {
      const s = QUESTIONS[q];
      if (phase === 'wait') {
        phase = 'type';
        t = window.setTimeout(step, 2200);
        return;
      }
      if (phase === 'type') {
        i++;
        setText(s.slice(0, i));
        if (i >= s.length) phase = 'hold';
        t = window.setTimeout(step, phase === 'hold' ? 1900 : 38 + Math.random() * 40);
        return;
      }
      if (phase === 'hold') {
        phase = 'erase';
        t = window.setTimeout(step, 18);
        return;
      }
      i--;
      setText(i > 0 ? s.slice(0, i) : PLAIN);
      if (i <= 0) {
        q = (q + 1) % QUESTIONS.length;
        phase = 'wait';
        t = window.setTimeout(step, 400);
        return;
      }
      t = window.setTimeout(step, 16);
    };
    t = window.setTimeout(step, 0);
    return () => window.clearTimeout(t);
  }, [active, reduce]);

  return text;
}
