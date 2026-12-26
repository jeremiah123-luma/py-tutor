// The intro: about 14 seconds. A computer on a desk at dusk, `import py_tutor` types itself and becomes the logo, we go
// through the glass, one tiny program goes through guess, write, hint and pass, and the path opens onto the real page.
// The picture is drawn live (intro/film, intro/shot) at the screen's own size; only the computer itself is filmed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { AT, ready } from '../intro/film';
import { draw, putAway, SHOT } from '../intro/shot';
import { IntroSound, rememberSound, soundWanted } from '../intro/sound';
import { whenSplashGone } from './splash';

const MARKS = [0, AT.app, AT.write, AT.wrong, AT.fix, AT.path, AT.front]; // where the arrow keys land
const OVER = AT.front + 0.6;
const MAX_PIXELS = 2.4e6; // sharp on every screen without asking too much of a small laptop
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The filmed shot, whole, from memory: iPhones refuse a video from a server that can't send it in pieces. */
async function loadShot(name: string): Promise<HTMLVideoElement | null> {
  try {
    const r = await fetch(`/intro/${name}.mp4`);
    if (!r.ok) return null;
    const v = document.createElement('video');
    v.muted = v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.src = URL.createObjectURL(await r.blob());
    return await new Promise((ok) => {
      v.onloadeddata = () => ok(v);
      v.onerror = () => ok(null);
      v.load();
    });
  } catch {
    return null;
  }
}

/** asked: someone pressed "Watch the short intro", so it plays even where motion is turned down. */
export function Intro({ onDone, asked = false }: { onDone: () => void; asked?: boolean }) {
  const reduce = (useReducedMotion() ?? false) && !asked;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tall] = useState(() => window.innerHeight > window.innerWidth);
  const name = tall ? 'desk-tall' : 'desk-wide';
  const [rolling, setRolling] = useState(false);
  const [light, setLight] = useState(false); // the grounds turn pale once we're through the glass
  const [ending, setEnding] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedNow = useRef(false);
  pausedNow.current = paused;

  const at = useRef(0); // where the film is, in seconds
  const started = useRef(false); // the film is running (not still waiting for its pieces)
  const video = useRef<HTMLVideoElement | null>(null);
  const soundRef = useRef<IntroSound | null>(null);
  soundRef.current ??= new IntroSound();
  const sound = soundRef.current;
  const [soundOn, setSoundOn] = useState(soundWanted);
  const [live, setLive] = useState(false);
  const firstTap = useRef(false);

  const done = useRef(onDone);
  done.current = onDone;
  const closed = useRef(false);
  const finish = useCallback(
    (fade: number) => {
      if (closed.current) return;
      closed.current = true;
      sound.end(fade);
      done.current();
    },
    [sound],
  );
  const skip = useCallback(() => {
    if (closed.current) return;
    video.current?.pause();
    const el = root.current;
    sound.end(0.3);
    closed.current = true;
    const a = el?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    if (!a) return done.current();
    // a phone too busy to draw the fade still gets out: whichever comes first
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      clearTimeout(late);
      done.current();
    };
    const late = setTimeout(leave, 400);
    a.onfinish = leave;
  }, [sound]);

  useEffect(() => {
    if (reduce) finish(0);
  }, [reduce, finish]);

  // The player: wait for the start-up screen to lift and the pieces to arrive, then draw every frame.
  useEffect(() => {
    if (reduce) return;
    let stop = false, raf = 0, before = 0, seen = 0, shown = -1;
    const cv = canvas.current!, c = cv.getContext('2d')!;
    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      shown = -1;
    };
    size();
    window.addEventListener('resize', size);
    const frame = (now: number) => {
      if (stop || closed.current) return;
      raf = requestAnimationFrame(frame);
      const v = video.current, dt = Math.min(0.1, (now - before) / 1000);
      before = now;
      if (!pausedNow.current) {
        // the sound leads; the picture never steps backwards to wait for it, and a sound left far behind catches up
        const heard = sound.time(), on = at.current + dt;
        if (heard !== null && heard < on - 0.3) sound.seek(on);
        at.current = heard === null || heard < on - 0.3 ? on : Math.max(at.current, heard);
      }
      let t = at.current;
      if (v && t < SHOT) {
        // on the glass the picture follows the filmed frame on show, so the two never slide apart
        if (!v.seeking && Math.abs(v.currentTime - t) > 0.15) v.currentTime = t;
        if (v.paused && !pausedNow.current && !v.ended) void v.play().catch((e: Error) => e.name !== 'AbortError' && (video.current = null)); // Low Power Mode says no
        if (typeof v.requestVideoFrameCallback !== 'function') seen = v.currentTime;
        if (t < AT.app) t = Math.min(seen, AT.app - 0.001);
      } else if (v && !v.paused) v.pause();
      if (t !== shown) {
        shown = t;
        try {
          draw(c, cv.width, cv.height, t, v, v?.videoWidth, v?.videoHeight);
        } catch {
          return finish(0.2); // an old browser that can't draw it goes straight to the page
        }
        if (root.current) root.current.dataset.at = t.toFixed(2);
      }
      setLight(at.current > AT.app + 0.12);
      setEnding(at.current > AT.front);
      if (at.current >= OVER) finish(1.9); // the last chord rings on over the page
    };
    void (async () => {
      if (soundWanted()) sound.load();
      const shot = loadShot(name);
      // a font or picture that won't load is no reason to hold anyone up
      const [v] = await Promise.all([Promise.race([shot, wait(6000).then(() => null)]), Promise.race([ready().catch(() => undefined), wait(6000)]), whenSplashGone()]);
      if (!v || stop || closed.current) void shot.then((late) => late && URL.revokeObjectURL(late.src));
      if (stop || closed.current) return;
      video.current = v;
      if (v && 'requestVideoFrameCallback' in v) {
        const next = (_: number, m: { mediaTime: number }) => {
          seen = m.mediaTime;
          if (!stop) v.requestVideoFrameCallback(next);
        };
        v.requestVideoFrameCallback(next);
      }
      started.current = true;
      if (document.visibilityState === 'hidden') setPaused(true); // opened in a tab behind this one
      else if (sound.on) sound.seek(0); // they tapped while it was loading
      else if (soundWanted()) void sound.tryAutostart(() => at.current).then((ok) => ok && !stop && setLive(true));
      before = performance.now();
      raf = requestAnimationFrame(frame);
      setRolling(true);
    })();
    return () => {
      stop = true;
      started.current = false;
      putAway();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      const v = video.current;
      v?.pause();
      if (v) URL.revokeObjectURL(v.src);
      if (!closed.current) sound.end(0.2);
    };
  }, [reduce, name, sound, finish]);

  const seek = useCallback(
    (t: number) => {
      if (!started.current || closed.current) return;
      at.current = t;
      if (video.current && t < SHOT) video.current.currentTime = t;
      sound.seek(t);
      setPaused(false);
    },
    [sound],
  );
  const toggle = useCallback(() => {
    const only = firstTap.current && !pausedNow.current; // that press just turned the sound on
    firstTap.current = false;
    if (!only && started.current && !closed.current && at.current < AT.front) setPaused((v) => !v);
  }, []);
  const next = useCallback(() => seek(MARKS.find((m) => m > at.current + 0.05) ?? OVER), [seek]);
  const back = useCallback(() => seek([...MARKS].reverse().find((m) => m < at.current - 0.7) ?? 0), [seek]);

  useEffect(() => {
    if (paused) {
      sound.pause();
      video.current?.pause();
    } else sound.resume();
  }, [paused, sound]);
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && started.current && at.current < AT.front && setPaused(true);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
    };
  }, []);

  // Sound is on by default, but browsers wait for a touch: the first tap or key only starts it, and doesn't pause.
  const startSound = useCallback(() => {
    if (!sound.enable(() => (started.current ? at.current : null))) return false;
    setLive(true);
    if (pausedNow.current) sound.pause();
    return true;
  }, [sound]);
  useEffect(() => {
    if (!soundOn || live || reduce) return;
    const touch = (e: Event) => {
      if ((e.target as HTMLElement | null)?.closest?.('button') || closed.current) return;
      const key = (e as KeyboardEvent).key;
      if (key && /^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock)$/.test(key)) return; // finding their way around, or leaving
      const space = key === ' ';
      if (!startSound() || (e.type === 'keydown' && !space)) return;
      firstTap.current = true;
      setTimeout(() => (firstTap.current = false), 500); // a drag never becomes a click, and mustn't eat the next tap
    };
    const kinds = ['pointerup', 'touchend', 'keydown'];
    for (const k of kinds) window.addEventListener(k, touch, { capture: true });
    return () => {
      for (const k of kinds) window.removeEventListener(k, touch, { capture: true });
    };
  }, [soundOn, live, reduce, startSound]);
  const toggleSound = () => {
    if (soundOn && live) {
      sound.disable();
      setLive(false);
      setSoundOn(false);
      rememberSound(false);
    } else if (startSound()) {
      setSoundOn(true);
      rememberSound(true);
    }
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const onButton = (e.target as HTMLElement | null)?.closest('button');
      if (e.key === 'Escape') skip();
      else if ((e.key === ' ' || e.key === 'k') && !onButton) toggle();
      else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !onButton)) next();
      else if (e.key === 'ArrowLeft') back();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [next, back, skip, toggle]);

  // A real modal: focus moves in, the app behind it can't be reached, and focus goes back when it closes.
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    const app = document.getElementById('root');
    app?.setAttribute('inert', '');
    root.current?.focus({ preventScroll: true });
    // a menu that opened it (the profile menu) hands focus back to its button as it closes; take it again after
    const again = setTimeout(() => {
      if (!root.current?.contains(document.activeElement)) root.current?.focus({ preventScroll: true });
    }, 120);
    return () => {
      clearTimeout(again);
      app?.removeAttribute('inert');
      try {
        was?.focus?.({ preventScroll: true });
      } catch {
        /* gone */
      }
    };
  }, []);

  if (reduce) return null;
  return createPortal(
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="What py-tutor is"
      className="fixed inset-0 z-[110] cursor-pointer touch-manipulation select-none overflow-hidden outline-none"
      style={rolling ? undefined : { background: `#8a94bb url(/intro/${name}.jpg) center / cover` }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        toggle();
      }}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <p className="sr-only">
        py-tutor teaches Python by having you write it. You guess what a line does, then write your own. When it breaks, Pip the snake gives a hint and not the answer, and you make it pass. 74 short lessons on one path.
      </p>
      <p className="sr-only" aria-live="polite">{paused ? 'Paused.' : ''}</p>
      {paused && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))]" aria-hidden="true">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#111111]/80 px-4 py-2 text-sm font-medium text-[#F5F5F5]">
            <Play className="size-3.5" strokeWidth={2.25} fill="currentColor" /> Paused · tap to keep going
          </span>
        </div>
      )}
      <div
        className={`absolute inset-x-0 top-0 flex items-center justify-end gap-2 px-[max(1.25rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))] transition-[color,opacity] duration-200 ${ending ? 'pointer-events-none opacity-0' : ''}`}
        style={{ color: light ? '#111111' : '#FFFFFF' }}
      >
        <button
          type="button"
          data-sound-toggle=""
          onClick={toggleSound}
          aria-pressed={soundOn && live}
          aria-label={soundOn && live ? 'Sound on. Tap to mute.' : 'Turn sound on'}
          className={`press inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium focus-visible:outline-current ${soundOn && !live ? 'intro-sound-hint' : ''}`}
          style={{ background: light ? 'rgb(255 255 255 / 0.55)' : 'rgb(17 17 17 / 0.62)' }}
        >
          {soundOn ? <Volume2 className="size-4" strokeWidth={2} aria-hidden="true" /> : <VolumeX className="size-4" strokeWidth={2} aria-hidden="true" />}
          {/* a phone on its side has no room beside the headline for the word */}
          <span className="[@media(max-height:500px)]:hidden">{soundOn && !live ? 'Tap for sound' : 'Sound'}</span>
        </button>
        <button type="button" onClick={skip} className="press h-11 rounded-full px-4 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-current" style={{ background: light ? 'rgb(255 255 255 / 0.55)' : 'rgb(17 17 17 / 0.62)' }}>
          Skip intro
        </button>
      </div>
    </div>,
    document.body,
  );
}
