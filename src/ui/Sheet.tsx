// The plain dialog the smaller features share: a title, a line under it, and whatever it holds. Centred on a laptop,
// and never taller than the screen.
import { useRef, type ReactNode } from 'react';
import { refocus } from './focus';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export function Sheet({ open, onClose, title, about, children }: { open: boolean; onClose: () => void; title: string; about?: ReactNode; children: ReactNode }) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content
          onOpenAutoFocus={(e) => {
            opener.current = document.activeElement as HTMLElement | null;
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            refocus(opener.current);
          }}
          className="fixed top-1/2 left-1/2 z-[121] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[27rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line-strong bg-surface p-5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] outline-none data-[state=open]:animate-[pop-in_220ms_var(--ease-out)] sm:p-6"
        >
          <Dialog.Title className="pr-10 text-xl font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
          <Dialog.Description className={about ? 'mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2' : 'sr-only'}>{about ?? title}</Dialog.Description>
          <Dialog.Close aria-label="Close" className="press absolute top-3.5 right-3.5 grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
            <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </Dialog.Close>
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
