// If a screen breaks, say so and offer a way back in, instead of leaving an empty page. Work is saved as it is typed.
import { Component, type ReactNode } from 'react';
import { trackError } from '../loop/track';
import { Pip } from './Pip';
import { hideSplash } from './splash';

export class Oops extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError = () => ({ broke: true });
  componentDidCatch(e: Error) {
    trackError('screen', e.message);
    hideSplash();
  }
  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center text-ink">
        <div className="flex max-w-sm flex-col items-center">
          <Pip pose="oops" size={150} />
          <h1 className="mt-5 text-2xl font-semibold tracking-[-0.03em]">That screen broke</h1>
          <p className="mt-2 text-ink-2">It’s our mistake, not yours. Your work is saved.</p>
          <button type="button" onClick={() => location.reload()} className="chunky mt-6 h-12 rounded-xl px-6 font-semibold">
            Reload
          </button>
        </div>
      </main>
    );
  }
}
