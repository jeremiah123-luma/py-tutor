// Turning Pip's daily reminder on and off in this browser. Nothing here runs, and no service worker is installed,
// until someone taps "Remind me".
export type RemindState = 'ready' | 'on' | 'blocked' | 'install' | 'no';

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** What this browser can do: 'install' is an iPhone, where it only works from the Home Screen. */
export async function remindState(): Promise<RemindState> {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!can) return isIOS() && !matchMedia('(display-mode: standalone)').matches ? 'install' : 'no';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && (await current()) ? 'on' : 'ready';
}
async function current(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration('/').catch(() => undefined);
  return (await reg?.pushManager.getSubscription().catch(() => null)) ?? null;
}
const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function reminderInfo(): Promise<{ key: string | null; hour?: number | null; stopped?: boolean }> {
  const r = await fetch('/api/reminders');
  if (!r.ok) throw new Error('reminders');
  return r.json();
}
/** Must run straight from a tap: browsers only show their permission question then. */
export async function remindOn(key: string, hour: number): Promise<'on' | 'blocked' | 'closed'> {
  const said = await Notification.requestPermission();
  if (said !== 'granted') return said === 'denied' ? 'blocked' : 'closed';
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }));
  const r = await fetch('/api/reminders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), hour, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
  if (!r.ok) throw new Error((((await r.json().catch(() => ({}))) as { error?: string }).error) ?? 'That didn’t work. Try again.');
  return 'on';
}
/** Off on this device (signing out), without a word to the server: it finds out on its next try and forgets it. */
export async function remindOffHere(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  await (await current())?.unsubscribe().catch(() => undefined);
}
export async function remindOff(): Promise<void> {
  const r = await fetch('/api/reminders/off', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  if (!r.ok) throw new Error('That didn’t work. Try again.');
  await remindOffHere();
}
