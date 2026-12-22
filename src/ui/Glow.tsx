// What the chat shows before anything is said, and while Pip is working on an answer.
import type { ReactNode } from 'react';
import { Pip, PipFace } from './Pip';

export function ChatHello({ children }: { children: ReactNode }) {
  return (
    <div className="chat-hello">
      <Pip pose="code" size={112} />
      <p className="max-w-[30ch] text-center text-[0.9375rem] leading-snug text-balance text-ink-2">{children}</p>
    </div>
  );
}

export function ChatThinking() {
  return (
    <div className="chat-thinking" role="status">
      <PipFace size={24} />
      Pip is thinking
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
    </div>
  );
}
