// Bands of our colours flowing round a dark panel with a lit rim. `Halo` fills its parent (the Learn slides);
// `HaloCard` is the same thing as a card, for the moments worth marking (a finished Quick check, exam results).
import type { ReactNode } from 'react';

function Bands() {
  return (
    <>
      <span className="halo-band" />
      <span className="halo-band" />
      <span className="halo-grain" />
    </>
  );
}

export function Halo({ className = '' }: { className?: string }) {
  return (
    <div className={`halo ${className}`} aria-hidden="true">
      <Bands />
      <span className="halo-stage halo-rim">
        <span className="halftone halftone-stage" />
      </span>
    </div>
  );
}

/** `art` is a picture from /art shown on the card's right, floating a little. */
export function HaloCard({ children, className = '', art, pip, pulse }: { children: ReactNode; className?: string; art?: string | null; /** Pip, in the picture's place */ pip?: ReactNode; /** soft rings spread through the card once, as it appears */ pulse?: boolean }) {
  return (
    <div className={`halo-card ${className}`}>
      <div className="halo" aria-hidden="true">
        <Bands />
      </div>
      <div className={`halo-card-body halo-rim ${art || pip ? 'halo-card-with-art' : ''}`}>
        <span className="halftone halftone-card" aria-hidden="true" />
        {pulse && (
          <span className="halo-pulses" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
        {art && <img src={art} alt="" aria-hidden="true" draggable={false} className="halo-card-art" />}
        {pip && <div className="halo-card-pip">{pip}</div>}
        {children}
      </div>
    </div>
  );
}
