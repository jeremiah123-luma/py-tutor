// A number that counts up to its value when it first shows (the score on a results card). People who ask for less
// motion get the number straight away.
import { useEffect, useState } from 'react';

export function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(still || to <= 0 ? to : 0);
  useEffect(() => {
    if (still || to <= 0) return setN(to);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); // fast at first, easing into the final number
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, still]);
  return <>{n}</>;
}
