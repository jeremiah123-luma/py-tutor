// Screenshots for the tutor: a pasted, dropped or chosen picture, or a fresh capture of a window or screen.
// Every picture is shrunk before it is sent (screenshots are big; the tutor reads them fine at this size).
import type { Shot } from '../types';

const MAX_EDGE = 1568;
const THUMB_EDGE = 360;

function draw(src: CanvasImageSource, w: number, h: number, edge: number, quality: number) {
  const k = Math.min(1, edge / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.fillStyle = '#fff'; // a see-through PNG would turn black as a JPEG
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

function shotFrom(src: CanvasImageSource, w: number, h: number): Shot {
  if (!w || !h) throw new Error('empty picture');
  const full = draw(src, w, h, MAX_EDGE, 0.85);
  return { mediaType: 'image/jpeg', data: full.slice(full.indexOf(',') + 1), thumb: draw(src, w, h, THUMB_EDGE, 0.7) };
}

/** A picture file (pasted, dropped, or picked) made ready to send. */
export async function shotFromFile(file: Blob): Promise<Shot> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return shotFrom(img, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The middle of a picture, cut to a small square: a face for the account button. */
export async function squareFrom(file: Blob, edge = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw new Error('empty picture');
    const c = document.createElement('canvas');
    c.width = c.height = edge;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, edge, edge);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, edge, edge);
    return c.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Whether this browser can capture a window or screen (laptops can; phones can't). */
export function canCaptureScreen() {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;
}

/** How long a shared window gets to send its first picture. One that closed or was minimized never does. */
const PICTURE_MS = 5000;

/** Ask the browser for a window, tab or screen, and take one picture of it. Null if he cancels. */
export async function captureScreen(): Promise<Shot | null> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  } catch {
    return null; // cancelled, or not allowed
  }
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    const late = new Promise<false>((res) => setTimeout(() => res(false), PICTURE_MS));
    if ((await Promise.race([video.play().then(() => true), late])) === false) throw new Error('no picture arrived');
    // the first frames of a capture can be blank: wait for a real one
    const frame = new Promise<void>((res) => {
      const v = video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => void };
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => res());
      else setTimeout(res, 250);
    });
    await Promise.race([frame, late]);
    if (!video.videoWidth) throw new Error('no picture arrived');
    await new Promise((res) => setTimeout(res, 150));
    return shotFrom(video, video.videoWidth, video.videoHeight);
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

/** The first picture in a paste or a drop, if there is one. */
export function pictureIn(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const f of Array.from(data.files)) if (f.type.startsWith('image/')) return f;
  for (const it of Array.from(data.items)) {
    if (it.kind === 'file' && it.type.startsWith('image/')) {
      const f = it.getAsFile();
      if (f) return f;
    }
  }
  return null;
}
