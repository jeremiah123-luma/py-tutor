// "What's new": a banner on Home (shown once per account) and the full list it opens, with a picture of each change.
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Button } from './primitives';
import { NEWS } from '../news/items';

export function WhatsNewBanner({ onOpen, onDismiss }: { onOpen: () => void; onDismiss: () => void }) {
  const first = NEWS.items.slice(0, 3);
  return (
    <section aria-label="What’s new" className="glow-ring relative mt-5 overflow-hidden rounded-2xl bg-surface">
      <div className="flex flex-col gap-4 p-4 pr-12 sm:flex-row sm:items-center sm:gap-5 sm:p-5 sm:pr-14">
        <div className="flex shrink-0 -space-x-6" aria-hidden="true">
          {first.map((it, k) => (
            <img
              key={it.id}
              src={it.image}
              alt=""
              loading="lazy"
              className="h-16 w-24 rounded-lg border border-line-strong object-cover object-left-top shadow-[0_8px_20px_-6px_rgb(0_0_0/0.7)] sm:h-[4.5rem] sm:w-28"
              style={{ transform: `rotate(${(k - 1) * 4}deg)`, zIndex: 3 - k }}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-medium text-accent">
            <Sparkles className="size-4" strokeWidth={1.75} aria-hidden="true" /> New since you were last here
          </p>
          <p className="mt-1 text-[0.9375rem] text-ink">
            {NEWS.items.length} updates: Run asks for input, ask about any line, send screenshots, your work saves itself, and more.
          </p>
        </div>
        <Button variant="primary" onClick={onOpen} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />} className="shrink-0 self-start sm:self-center">
          See what’s new
        </Button>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Hide what’s new" className="press absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
        <X className="size-4" strokeWidth={2} />
      </button>
    </section>
  );
}

export function WhatsNewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-line-strong bg-surface shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] data-[state=open]:animate-[pop-in_220ms_var(--ease-out)]">
          <header className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-xl font-semibold">{NEWS.title}</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-ink-2">
                {NEWS.items.length} changes, and how to use each one. You can open this again from your profile menu.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close" className="press grid size-9 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
              <X className="size-4.5" strokeWidth={2} />
            </Dialog.Close>
          </header>
          <ol className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-5 py-5 sm:px-6" tabIndex={0} aria-label="Changes">
            {NEWS.items.map((it, k) => (
              <li key={it.id} className="flex flex-col gap-3.5 sm:flex-row sm:gap-5">
                <img
                  src={it.image}
                  alt={it.alt}
                  loading={k < 2 ? 'eager' : 'lazy'}
                  width={1200}
                  height={750}
                  className="aspect-[8/5] w-full shrink-0 self-start rounded-xl border border-line-strong bg-code-bg object-cover sm:w-[19rem]"
                />
                <div className="min-w-0">
                  <h3 className="text-md leading-snug font-semibold">{it.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] text-ink-2">{it.body}</p>
                  <p className="mt-2.5 rounded-lg bg-surface-2 px-3 py-2 text-[0.9375rem]">
                    <span className="font-medium text-accent">How: </span>
                    {it.how}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <footer className="flex justify-end border-t border-line px-5 py-3.5 sm:px-6">
            <Dialog.Close asChild>
              <Button variant="primary">Got it</Button>
            </Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
