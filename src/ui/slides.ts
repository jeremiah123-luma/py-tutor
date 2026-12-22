// A lesson's Learn text cut into slides. Kept apart from the slide deck itself so the lesson logic can use it.

/**
 * A lesson's Learn text as slides. Written as one slide per line, it is used exactly as written (each lesson is a
 * short sequence: why it exists, a picture from everyday life, the picture mapped onto the code, the catch, then the
 * official wording). Older one-paragraph text is split a sentence per slide, merging very short ones.
 */
export function toSlides(text: string): string[] {
  if (text.includes('\n')) {
    const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
    if (lines.length) return lines;
  }
  const sentences = text
    // a new sentence can also start with code (dict[key], del, self, __init__), so don't require a capital
    .split(/(?<=[.!?])\s+(?=[A-Za-z_"'(])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    // merge very short pieces, but never into a slide that would get too long to fit a phone screen
    if (out.length && (out[out.length - 1].length < 45 || s.length < 30) && out[out.length - 1].length + s.length < 150) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out.length ? out : [text];
}
