// Two links open the app with something to do: #reset=<token> (a new password) and #friend=<token> (a friend streak).
// The token sits after the #, which browsers never send to a server or pass on to another site, and it is taken off
// the address bar straight away.
const FRIEND = 'py-tutor.friend';
const WEEK = 7 * 86_400_000;

function read(): { reset: string | null } {
  try {
    const m = /^#(reset|friend)=([\w-]{8,80})$/.exec(location.hash);
    if (!m) return { reset: null };
    history.replaceState(history.state, '', location.pathname + location.search);
    if (m[1] === 'reset') return { reset: m[2]! };
    // kept while they try a lesson and make an account
    localStorage.setItem(FRIEND, JSON.stringify({ token: m[2], at: Date.now() }));
  } catch {
    /* no address bar or storage to read: the app opens as usual */
  }
  return { reset: null };
}
export const openedWith = read();

export function friendLink(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(FRIEND) ?? 'null') as { token?: string; at?: number } | null;
    return v?.token && Date.now() - (v.at ?? 0) < WEEK ? v.token : null;
  } catch {
    return null;
  }
}
export function dropFriendLink(): void {
  try {
    localStorage.removeItem(FRIEND);
  } catch {
    /* ignore */
  }
}

/** The phone's own share sheet when there is one; otherwise it goes on the clipboard. */
export async function share(url: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text, url });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'failed';
    }
  }
  return (await copy(url)) ? 'copied' : 'failed';
}
export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
