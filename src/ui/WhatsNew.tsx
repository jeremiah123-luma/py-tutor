// "What's new": a banner on Home (shown once per account) and the full list it opens, with a picture of each change.
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, X } from 'lucide-react';
import { Button } from './primitives';
import { HaloCard } from './Halo';
import { Pip } from './Pip';
import { NEWS, type NewsGo, type NewsItem } from '../news/items';

export function WhatsNewBanner({ onOpen, onDismiss }: { onOpen: () => void; onDismiss: () => void }) {
  return (
    <section aria-label="What’s new" className="mt-5">
      <HaloCard>
        {/* a phone: Pip beside the title, the rest under them, so Continue stays in reach; wider, one row */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-6 sm:gap-y-1.5 sm:pr-9">
          <Pip pose="hello" size={104} className="-ml-2 sm:row-span-2 sm:ml-0" />
          <div className="min-w-0 pr-6 sm:self-end sm:pr-0">
            <p className="text-xs font-semibold tracking-wide text-accent sm:text-sm">PY-TUTOR GOT UPDATES BABBYYYY 🤔</p>
            <p className="mt-1.5 font-voice text-lg leading-[1.2] font-medium tracking-[-0.02em] text-balance sm:text-xl md:text-2xl">{NEWS.headline}</p>
          </div>
          <p className="max-w-[58ch] text-[0.9375rem] text-ink-2 max-sm:hidden sm:col-start-2 sm:self-start">{NEWS.summary}</p>
          <Button variant="primary" onClick={onOpen} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />} className="col-span-2 justify-self-start sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1">
            See what’s new
          </Button>
        </div>
        <button type="button" onClick={onDismiss} aria-label="Hide what’s new" className="press absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink">
          <X className="size-4" strokeWidth={2} />
        </button>
      </HaloCard>
    </section>
  );
}

function How({ it, onGo }: { it: NewsItem; onGo?: (to: NewsGo) => void }) {
  return (
    <>
      <p className="mt-2.5 rounded-lg bg-surface-2 px-3 py-2 text-[0.9375rem]">
        <span className="font-medium text-accent">How: </span>
        {it.how}
      </p>
      {it.go && onGo && (
        <Button size="sm" variant="secondary" onClick={() => onGo(it.go!.to)} iconEnd={<ArrowRight className="size-3.5" strokeWidth={2} />} className="mt-2.5">
          {it.go.label}
        </Button>
      )}
    </>
  );
}

export function WhatsNewDialog({ open, onClose, onGo }: { open: boolean; onClose: () => void; /** Open the feature an item is about. */ onGo?: (to: NewsGo) => void }) {
  const fresh = NEWS.items.slice(0, NEWS.fresh);
  const earlier = NEWS.items.slice(NEWS.fresh);
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        {/* a phone gets a sheet that stays clear of the status bar and the home indicator; bigger screens, a centred card */}
        <Dialog.Content className="news-dialog fixed z-50 flex flex-col rounded-[28px] border border-line-strong bg-surface shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] data-[state=open]:animate-[pop-in_220ms_var(--ease-out)]">
          {/* everything above the button scrolls together, the heading card too, so the changes get the whole screen */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-t-[28px] outline-none" tabIndex={0} aria-label="Changes">
          <header className="news-head relative p-2.5 pb-0">
            {/* the cheering clip leads, then the words beside it; the close button keeps the right edge to itself */}
            <HaloCard>
              <div className="flex items-center gap-4 pr-10 sm:gap-5">
                <img src="/whats-new/yay.gif" alt="" aria-hidden="true" draggable={false} width={224} height={224} className="news-clip" />
                <div className="min-w-0">
                  <Dialog.Description className="text-xs font-semibold tracking-[0.08em] text-accent sm:text-[0.8125rem]">
                    PY-TUTORRR GOT UPDATESSSS BABYYYY
                  </Dialog.Description>
                  <Dialog.Title className="mt-1 font-voice text-xl leading-tight font-medium tracking-[-0.02em] whitespace-nowrap sm:text-3xl">{NEWS.title}</Dialog.Title>
                </div>
              </div>
            </HaloCard>
            <Dialog.Close aria-label="Close" className="press absolute top-6 right-6 grid size-9 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink">
              <X className="size-4.5" strokeWidth={2} />
            </Dialog.Close>
          </header>
          <div className="flex flex-col gap-7 px-5 py-5 sm:px-6">
            {/* this round's changes, big */}
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fresh.map((it) => (
                <li key={it.id} className="flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface-2/40">
                  <img src={it.image} alt={it.alt} width={1200} height={750} className="aspect-[8/5] w-full bg-code-bg object-cover" />
                  <div className="p-4">
                    <p className="text-xs font-medium tracking-wide text-accent uppercase">New</p>
                    <h3 className="mt-1 text-md leading-snug font-semibold">{it.title}</h3>
                    <p className="mt-1.5 text-[0.9375rem] text-ink-2">{it.body}</p>
                    <How it={it} onGo={onGo} />
                  </div>
                </li>
              ))}
            </ol>
            {earlier.length > 0 && (
              <>
                <h2 className="-mb-2 text-sm font-medium tracking-wide text-ink-3 uppercase">{NEWS.earlier}</h2>
                <ol className="flex flex-col gap-6">
                  {earlier.map((it) => (
                    <li key={it.id} className="flex flex-col gap-3.5 sm:flex-row sm:gap-5">
                      <img
                        src={it.image}
                        alt={it.alt}
                        loading="lazy"
                        width={1200}
                        height={750}
                        className="aspect-[8/5] w-full shrink-0 self-start rounded-xl border border-line-strong bg-code-bg object-cover sm:w-60"
                      />
                      <div className="min-w-0">
                        <h3 className="text-md leading-snug font-semibold">{it.title}</h3>
                        <p className="mt-1.5 text-[0.9375rem] text-ink-2">{it.body}</p>
                        <How it={it} onGo={onGo} />
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <p className="border-t border-line pt-5 text-[0.9375rem] text-ink-2">We also fixed bugs. Spot one we missed? Tell us with Send feedback in your profile menu.</p>
          </div>
          </div>
          <footer className="flex shrink-0 justify-end border-t border-line px-5 py-3.5 sm:px-6">
            <Dialog.Close asChild>
              <Button variant="primary">Got it</Button>
            </Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
