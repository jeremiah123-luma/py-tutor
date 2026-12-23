// The opening shot: a filmed computer on a desk at dusk (public/intro, made in scripts/intro/scene.py) with the live
// film playing on its glass. The sums below repeat the filmed camera's own, so the picture sits on the glass exactly.
import { clamp, mix, type Ctx } from '../pip/rig';
import { AT, film, io, out, span } from './film';

export const FPS = 30, SHOT = 138 / FPS; // how long the filmed part runs; by its end the glass has filled the view
const LAST = 159, LENS = 35 / 36, GLASS = 10.58, GW = 2.86, GH = 2.16;

/** Where the camera stood at this moment: distance, height, and how far the picture is shifted. */
function camera(t: number, tall: boolean) {
  const p = Math.min(Math.round(t * FPS), LAST) / LAST, k = p * p * (3 - 2 * p), [a, z] = tall ? [22, 1.45] : [34, 2.1];
  return { d: a * (z / a) ** k, h: mix(8, GLASS, 1 - (1 - k) ** 1.6), shift: mix(0.155, 0, Math.min(1, k * 1.25)) };
}
/** The edge of the glass: a rounded rectangle whose sides bow out a little, like an old tube. */
const RIM = (() => {
  const w = 2.8, h = 2.1, r = 0.22, bow = 0.016, n = 10, pts: [number, number][] = [];
  for (const [cx, cz, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]] as const)
    for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return pts.flatMap(([x, z], i) => { const [X, Z] = pts[(i + 1) % pts.length]!, m = Math.hypot(X - x, Z - z) > r ? 10 : 1; return Array.from({ length: m }, (_, j) => [x + ((X - x) * j) / m, z + ((Z - z) * j) / m] as const); })
    .map(([x, z]) => [x * (1 + bow * (1 - ((2 * z) / h) ** 2)), z * (1 + bow * (1 - ((2 * x) / w) ** 2))] as const);
})();

const sheet = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let page: HTMLCanvasElement | null = null, tiny: HTMLCanvasElement | null = null;

/** Give the memory back once the intro closes. */
export const putAway = () => {
  page = tiny = null;
};

/** Draws the opening at t. src is the filmed shot, already showing the frame for t. */
export function shot(c: Ctx, W: number, H: number, t: number, src: CanvasImageSource, vw: number, vh: number) {
  const cover = Math.max(W / vw, H / vh), long = Math.max(vw, vh) * cover, { d, h, shift } = camera(t, vh > vw), tall = H > W;
  const F = LENS * long, z = d + 0.27, X = W / 2, end = io(span(t, 4.35, 0.35)), Y = mix(H / 2 + shift * long - ((GLASS - h) * F) / z, H / 2, end);
  const gw = (F * GW) / z, gh = (F * GH) / z, scale = Math.min(1, 1.05 * (tall ? gw / W : gh / H)), grow = (F / z) * (1 + 0.5 * end);
  const low = Math.max(Y, Math.min(H, Y + gh / 2 + 4) - (scale * H) / 2); // near the end the picture slides down to keep the glass covered
  c.drawImage(src, X - (vw * cover) / 2, H / 2 - (vh * cover) / 2, vw * cover, vh * cover);

  if (!page || page.width !== W || page.height !== H) (page = sheet(W, H)), (tiny = sheet(Math.ceil(W / 24), Math.ceil(H / 24)));
  film(page.getContext('2d')!, W, H, t, Math.min(H, gh / scale));
  const night = t > AT.enter + 0.3 ? out(span(t, AT.enter + 0.3, 0.3)) : 0, tube = 1 - scale;

  c.save();
  c.beginPath(); RIM.forEach(([x, y], i) => (i ? c.lineTo(X + x * grow, Y - y * grow) : c.moveTo(X + x * grow, Y - y * grow))); c.closePath(); c.clip();
  if (night) { c.fillStyle = `rgb(0 0 0 / ${night * (1 - 0.3 * tube)})`; c.fillRect(0, 0, W, H); } // the picture covers most of the reflection
  c.translate(X, low); c.scale(scale, scale); c.translate(-W / 2, -H / 2);
  c.globalCompositeOperation = 'screen';
  if (night < 1) {
    // letters bloom on the glass: the same picture, very small, drawn back large and soft
    const s = tiny!.getContext('2d')!; s.clearRect(0, 0, tiny!.width, tiny!.height); s.drawImage(page, 0, 0, tiny!.width, tiny!.height);
    c.globalAlpha = 0.55 * tube * (1 - night); c.imageSmoothingQuality = 'high'; c.drawImage(tiny!, 0, 0, W, H); c.globalAlpha = 1;
  }
  c.drawImage(page, 0, 0);
  const w = (t - 0.15) / 0.2; // the tube waking: a bright line that opens
  if (w > 0 && w < 1) { const v = (H * gh) / (H * scale) / 2, b = v * (0.03 + 0.9 * w), g = c.createLinearGradient(0, H / 2 - b * 1.6, 0, H / 2 + b * 1.6); g.addColorStop(0, 'rgb(255 230 235 / 0)'); g.addColorStop(0.5, `rgb(255 230 235 / ${0.8 * (1 - w)})`); g.addColorStop(1, 'rgb(255 230 235 / 0)'); c.fillStyle = g; c.fillRect(-W * 4, H / 2 - b * 1.6, W * 9, b * 3.2); }
  c.restore();
}

/** Everything, at any moment. Without the filmed shot (it didn't load, or can't play) the terminal fills the screen. */
export function draw(c: Ctx, W: number, H: number, t: number, src: CanvasImageSource | null, vw = 0, vh = 0) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (src && t < AT.app) shot(c, W, H, t, src, vw, vh);
  else {
    film(c, W, H, t);
    if (t < AT.app) { c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#111111'; c.fillRect(0, 0, W, H); c.restore(); }
  }
  const q = clamp((t - AT.front) / 0.55); // a circle opens onto the real page underneath
  if (q > 0) { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(W / 2, H / 2, (1 - (1 - q) ** 3) * Math.hypot(W, H) * 0.52, 0, 7); c.fill(); c.restore(); }
}
