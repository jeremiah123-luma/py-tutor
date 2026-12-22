// The card at the top of a page: its name, one line about it, and one of our chrome pictures.
import type { ReactNode } from 'react';
import { HaloCard } from './Halo';

export function Masthead({ title, kicker, children, art }: { title: ReactNode; kicker?: ReactNode; children?: ReactNode; art?: string | null }) {
  return (
    <HaloCard art={art}>
      {kicker && <p className="mb-1.5 text-sm font-medium text-ink-2">{kicker}</p>}
      <h1 className="font-voice text-2xl font-medium md:text-3xl">{title}</h1>
      {children && <p className="mt-2.5 max-w-[46ch] text-md text-ink-2">{children}</p>}
    </HaloCard>
  );
}
