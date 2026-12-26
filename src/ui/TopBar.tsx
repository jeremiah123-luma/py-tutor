import type { ReactNode } from 'react';
import { ProfileMenu } from './Profile';

export function Logo({ onClick }: { onClick?: () => void }) {
  const mark = (
    <span className="flex shrink-0 items-center gap-2">
      <img src="/art/o-logo.webp" alt="" aria-hidden="true" draggable={false} className="logo-mark h-7 w-auto" />
      <span className="text-[1.0625rem] font-bold tracking-[-0.04em] whitespace-nowrap max-[420px]:sr-only">py-tutor</span>
    </span>
  );
  return onClick ? (
    <button onClick={onClick} aria-label="py-tutor home" className="press -m-2 shrink-0 rounded-md p-2">
      {mark}
    </button>
  ) : (
    mark
  );
}

/** Logo, breadcrumbs, and actions on the right. */
export function TopBar({ crumbs = [], right, onHome, pickerNames }: { crumbs?: string[]; right?: ReactNode; onHome?: () => void; /** a picker on the right already shows the last crumb */ pickerNames?: boolean }) {
  return (
    // On iPhone (home-screen app) the page draws under the status bar, so leave room for it.
    <div className="flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-3 border-b border-line pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] md:pr-[max(1.25rem,env(safe-area-inset-right))] md:pl-[max(1.25rem,env(safe-area-inset-left))]">
      <Logo onClick={onHome} />
      {crumbs.map((c, i) => (
        <span key={i} className={`flex min-w-0 items-center gap-3 text-sm ${i === crumbs.length - 1 ? 'text-ink' : 'text-ink-2'} ${i < crumbs.length - 1 || pickerNames ? 'max-sm:hidden' : ''}`}>
          <span className="text-ink-3" aria-hidden="true">
            /
          </span>
          <span className="truncate">{c}</span>
        </span>
      ))}
      <div className="ml-auto flex items-center gap-2">
        {right}
        <div data-tour="profile">
          <ProfileMenu />
        </div>
      </div>
    </div>
  );
}
