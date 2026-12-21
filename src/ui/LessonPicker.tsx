// The lesson dropdown in the lesson's top bar: any lesson of the topic, with a check on the mastered ones.
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';

export function LessonPicker({ titles, done, current, onOpen }: { titles: string[]; done: boolean[]; current: number; onOpen: (i: number) => void }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label="Go to a lesson in this topic"
        className="press inline-flex h-9 max-w-[9.5rem] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink hover:bg-surface-2 data-[state=open]:border-line-strong sm:max-w-[16rem]"
      >
        <span className="truncate">{current + 1}. {titles[current]}</span>
        <ChevronDown className="size-3.5 shrink-0 text-ink-3" strokeWidth={2} aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-line-strong bg-[#161616] p-1.5 text-ink shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] data-[state=open]:animate-[pop-in_220ms_var(--ease-out)]"
        >
          {titles.map((t, i) => (
            <Menu.Item
              key={t}
              onSelect={() => i !== current && onOpen(i)}
              aria-current={i === current ? 'page' : undefined}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-surface-2 ${i === current ? 'bg-surface-2' : ''}`}
            >
              <span className={`tnum w-5 shrink-0 ${i === current ? 'text-accent' : 'text-ink-3'}`}>{i + 1}</span>
              <span className="min-w-0 flex-1">{t}</span>
              {done[i] && <Check className="size-4 shrink-0 text-ok" strokeWidth={2.5} aria-label="Mastered" />}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
