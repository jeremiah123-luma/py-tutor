// The pictures on the profile: Pip at the top in his outfit, each outfit on its own, and a friend's face.
import { hatOf, type Hat } from '../pip/hats';
import { alive, friend, SIT, type Coat, type Pose } from '../pip/rig';
import { put } from '../pip/scenes';
import type { Draw } from '../moments/draw';

/** Head and neck up close, his coil running off the bottom of the picture. hop: when he was last dressed. 390 by 300 */
export const me = (hat: string | undefined, hop: number): Draw => (c, t) => {
  const h = hatOf(hat), u = hop ? (performance.now() - hop) / 1000 : 9, k = u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0;
  const p: Pose = { ...SIT, eyes: k ? 'happy' : 'open', mouth: k ? 'big' : 'grin', blush: 0.7, all: [0, -k * 46, 0, 1 - k * 0.02, 1 + k * 0.03] };
  put(c, 195, 318, 0.283, alive(p, t, 0.6), { shadow: false, ...(h ? { hat: h.draw(t) } : {}) });
};

/** Where an outfit really is on the drawing board, so each one fills its tile. */
const boxes = new Map<string, [number, number, number, number]>();
function boxOf(h: Hat) {
  const was = boxes.get(h.id);
  if (was) return was;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 300;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.scale(0.3, 0.3), c.translate(50, 250), h.draw(0)(c);
  const d = c.getImageData(0, 0, 300, 300).data;
  let [x0, y0, x1, y1] = [300, 300, 0, 0];
  for (let i = 3; i < d.length; i += 4)
    if (d[i]! > 40) {
      const q = (i - 3) / 4, x = q % 300, y = (q / 300) | 0;
      (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    }
  const b: [number, number, number, number] = [x0 / 0.3 - 50, y0 / 0.3 - 250, x1 / 0.3 - 50, y1 / 0.3 - 250];
  boxes.set(h.id, b);
  return b;
}
export const hatTile = (h: Hat): Draw => (c, t) => {
  const [x0, y0, x1, y1] = boxOf(h), s = Math.min(78 / (x1 - x0), 62 / (y1 - y0));
  c.translate(57.5, 50), c.scale(s, s), c.translate(-(x0 + x1) / 2, -(y0 + y1) / 2), h.draw(t)(c);
};

// one colour each, so five friends look like five friends. Order: body, shade, spots, highlight, belly, belly shade
const COATS: (Coat | undefined)[] = [
  undefined,
  ['#34D399', '#0F9F6E', '#10B981', '#A7F3D0', '#ECFDF5', '#C5F0DD'],
  ['#FB923C', '#DB6413', '#F97316', '#FED7AA', '#FFF7ED', '#FBDDBF'],
  ['#F472B6', '#CF3F8B', '#EC4899', '#FBCFE8', '#FDF2F8', '#F8D3E6'],
  ['#FACC15', '#D19B06', '#EAB308', '#FEF08A', '#FEFCE8', '#F6EBB0'],
];
export const friendFace = (i: number): Draw => (c, t) => {
  friend(() => put(c, 32, 129, 0.133, alive({ ...SIT, mouth: 'grin', blush: 0.6 }, t + i, 0.4), { shadow: false }), COATS[i % COATS.length]);
};
