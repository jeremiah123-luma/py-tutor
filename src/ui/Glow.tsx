// The light behind Pip in the chat: a slow burst of soft, chunky pixels drifting through Pip's own three colours.
// Drawn on a tiny canvas (about 40 squares wide) that CSS stretches, so it costs next to nothing to run.
import { useEffect, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Pip, PipFace } from './Pip';

const VIOLET = [109, 60, 232];
const PINK = [236, 72, 153];
const SKY = [72, 150, 250];
const WHITE = [240, 226, 255]; // the middle of the light: lilac, never plain white
const RAYS = 14;
const WIDE = 40;

/** Colours one frame. t is in seconds; `out` is the canvas's pixels. */
export function paintGlow(out: Uint8ClampedArray, w: number, h: number, t: number) {
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const reach = Math.hypot(cx, cy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const a = Math.atan2(dy, dx);
      const r = Math.hypot(dx, dy) / reach;
      // which colour this direction has right now
      const pink = (0.5 + 0.5 * Math.cos(a - t * 0.5)) ** 1.5;
      const sky = (0.5 + 0.5 * Math.cos(a - t * 0.5 - 2.6 - 0.5 * Math.sin(t * 0.23))) ** 1.5;
      const violet = 0.45;
      const sum = pink + sky + violet;
      // the points of the burst: each ray breathes a little out of step with the next
      const ray = (0.5 + 0.5 * Math.cos(a * RAYS)) ** 2;
      const edge = 0.34 + 0.12 * Math.sin(t * 0.7) + ray * (0.42 + 0.16 * Math.sin(a * 3 + t * 0.9));
      const light = Math.max(0, Math.min(1, (edge - r) / 0.45 + 0.35)) * 0.62;
      const dim = 1 - 0.42 * r;
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const base = ((PINK[c] * pink + SKY[c] * sky + VIOLET[c] * violet) / sum) * dim;
        out[i + c] = base + (WHITE[c] - base) * light;
      }
      out[i + 3] = 255;
    }
  }
}

export function Glow({ fast = false, className = '' }: { fast?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const speed = useRef(1);
  const goal = useRef(1);
  goal.current = fast ? 4 : 1;
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const box = el.getBoundingClientRect();
    const w = WIDE;
    const h = Math.max(8, Math.min(80, Math.round((WIDE * (box.height || 1)) / (box.width || 1))));
    el.width = w;
    el.height = h;
    const img = ctx.createImageData(w, h);
    let t = 2;
    const draw = () => {
      paintGlow(img.data, w, h, t);
      ctx.putImageData(img, 0, 0);
    };
    draw();
    if (reduce) return;
    let raf = 0;
    let last = 0;
    let seen = true;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (!seen || now - last < 32) return; // 30 a second is plenty for something this slow
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      speed.current += (goal.current - speed.current) * 0.06; // speeds up and settles, never jumps
      t += dt * speed.current;
      draw();
    };
    raf = requestAnimationFrame(step);
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [reduce]);
  return <canvas ref={ref} aria-hidden="true" className={`glow ${className}`} />;
}

/** What an empty chat shows: Pip in the light, saying hello. */
export function ChatHello({ children }: { children: ReactNode }) {
  return (
    <div className="chat-hello">
      <div className="chat-hello-light">
        <Glow />
        <Pip mood="wave" size={132} />
      </div>
      <p className="max-w-[30ch] text-center font-voice text-lg leading-snug font-medium text-balance text-ink">{children}</p>
    </div>
  );
}

/** Pip working on an answer: the same light, quicker. */
export function ChatThinking() {
  return (
    <div className="chat-thinking" role="status">
      <Glow fast />
      <span>
        <PipFace size={24} />
        Pip is thinking
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </span>
    </div>
  );
}
