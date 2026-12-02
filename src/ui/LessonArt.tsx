// The lesson's picture beside the Learn slides: a chrome object and a code glyph that float, lean a little
// toward the pointer, and shift each time the slide changes. Decoration only, so it is hidden from screen readers.
import type { CSSProperties } from 'react';
import type { LessonArt as Art } from '../curriculum/art';

export function LessonArt({ art, beat }: { art: Art; beat: number }) {
  // each slide nudges the two pieces a different way, so the picture feels like it moves with the story
  const turn = (k: number) => ({ '--turn': `${(((beat + k) % 3) - 1) * 5}deg`, '--lift': `${((beat + k) % 2 ? -1 : 1) * 6}px` }) as CSSProperties;
  return (
    <div className="lesson-art" aria-hidden="true">
      <div className="la-piece la-object">
        <div className="la-nudge" style={turn(0)}>
          <img src={art.object} alt="" draggable={false} decoding="async" />
        </div>
      </div>
      <div className="la-piece la-glyph">
        <div className="la-nudge" style={turn(1)}>
          <img src={art.glyph} alt="" draggable={false} decoding="async" />
        </div>
      </div>
    </div>
  );
}
