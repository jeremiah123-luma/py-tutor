// The bright band at the top of a page: its name, one line about it, and Pip. Each page has its own colour.
import type { CSSProperties, ReactNode } from 'react';
import { Pip, type PipMood } from './Pip';

export function Masthead({ title, kicker, children, tint, mood = 'idle' }: { title: ReactNode; kicker?: ReactNode; children?: ReactNode; tint: string; mood?: PipMood }) {
  return (
    <div className="masthead ht-host relative overflow-hidden rounded-3xl px-5 py-5 sm:px-7 sm:py-6" style={{ '--unit': tint } as CSSProperties}>
      <span className="halftone halftone-corner" aria-hidden="true" />
      <div className="relative flex items-center gap-3 sm:gap-6">
        <div className="min-w-0 flex-1">
          {kicker && <p className="text-sm font-semibold opacity-75">{kicker}</p>}
          <h1 className="fun text-[1.75rem] leading-[1.1] font-semibold text-balance md:text-4xl">{title}</h1>
          {children && <p className="mt-2 max-w-[46ch] text-[0.9375rem] leading-snug font-medium">{children}</p>}
        </div>
        <Pip mood={mood} size={112} className="-my-2 shrink-0 max-sm:-mr-2 max-sm:[zoom:0.82]" />
      </div>
    </div>
  );
}
