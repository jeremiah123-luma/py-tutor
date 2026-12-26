/** Bring something into place on a screen that is still opening. It can't scroll until it has opened, and what is above
 *  can still grow, so `place` runs (true: it is where it should be) until it has stayed put, which takes a slow phone
 *  seconds, or until they touch the page themselves. Returns a stop. */
export function settleAt(place: () => boolean): () => void {
  const from = performance.now();
  let still = 0;
  const theirs = ['pointerdown', 'wheel', 'keydown'] as const;
  const stop = () => {
    clearInterval(timer);
    theirs.forEach((k) => window.removeEventListener(k, stop));
  };
  const look = () => {
    const spent = performance.now() - from;
    // while it opens, the screen is a fixed box of its own (pageTransition): scrolling inside that is lost when it ends
    const opening = [...document.querySelectorAll<HTMLElement>('[data-screen]')].some((s) => s.style.position === 'fixed' && !s.inert);
    still = !opening && place() ? still + 1 : 0;
    if ((still > 3 && spent > 1500) || spent > 10_000) stop();
  };
  const timer = window.setInterval(look, 120);
  theirs.forEach((k) => window.addEventListener(k, stop, { passive: true }));
  look();
  return stop;
}
