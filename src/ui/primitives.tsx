import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-white disabled:opacity-40 aria-disabled:opacity-40',
  secondary: 'bg-surface-2 text-ink border border-line-strong hover:border-ink-3 hover:bg-seg-on disabled:text-ink-3 aria-disabled:text-ink-3',
  ghost: 'text-ink-2 hover:text-ink hover:bg-surface-2 disabled:text-ink-3 aria-disabled:text-ink-3',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-md',
  md: 'h-11 px-4 text-[0.9375rem] gap-2 rounded-md',
  lg: 'min-h-12 px-5 py-2.5 text-base gap-2.5 rounded-md whitespace-normal text-left',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  /** Icon after the label (use for forward actions). */
  iconEnd?: ReactNode;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({ variant = 'secondary', size = 'md', icon, iconEnd, loading, children, className = '', disabled, onClick, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled && !loading}
      // still busy: it ignores a press but keeps focus, so a keyboard user isn't thrown to the top of the page
      aria-disabled={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      aria-busy={loading || undefined}
      className={`press inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading ? <Spinner /> : icon}
      {children}
      {iconEnd}
    </button>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 animate-spin ${className}`} aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
