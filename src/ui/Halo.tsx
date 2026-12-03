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

export function HaloCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`halo-card ${className}`}>
      <div className="halo" aria-hidden="true">
        <Bands />
      </div>
      <div className="halo-card-body halo-rim">
        <span className="halftone halftone-card" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
