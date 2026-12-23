// The server couldn't be reached when the app opened. Without this, someone who is signed in would land on the front
// page as if they had been signed out. It tries again by itself when the connection comes back.
import { useEffect } from 'react';
import { PipSpot } from '../pip/PipSpot';

export function Unreached({ busy, onRetry }: { busy: boolean; onRetry: () => void }) {
  useEffect(() => {
    window.addEventListener('online', onRetry);
    return () => window.removeEventListener('online', onRetry);
  }, [onRetry]);
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center text-ink">
      <div className="flex max-w-sm flex-col items-center">
        <PipSpot id="unplugged" size={170} />
        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.03em]">I can’t connect</h1>
        <p className="mt-2 text-ink-2">Check your internet, then try again. Your work is saved.</p>
        <button type="button" disabled={busy} onClick={onRetry} className="chunky mt-6 h-12 rounded-xl px-6 font-semibold">
          {busy ? 'Trying' : 'Try again'}
        </button>
      </div>
    </main>
  );
}
