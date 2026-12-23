// Sign in / create account. Real <form>s with the right autocomplete fields so iPhone and Chrome
// offer to save the username and password, plus passkeys (Face ID / Touch ID).
import { useEffect, useRef, useState } from 'react';
import { arrowKeys } from '../ui/focus';
import { PipSpot } from '../pip/PipSpot';
import { ArrowLeft, Fingerprint } from 'lucide-react';
import { Button } from '../ui/primitives';
import { Logo } from '../ui/TopBar';
import { Aurora } from '../ui/Aurora';
import { Intro } from '../ui/Intro';
import { introSeen, markIntroSeen } from '../intro/state';
import { distortionWave, recentTap } from '../ui/wave';
import { useScreenReveal } from '../ui/pageTransition';
import { addPasskey, passkeysSupported, restorableUntil, restoreAccount, signIn, signInWithGoogle, signInWithPasskey, checkSignUp, friendFrom, signUp, type Account } from '../loop/api';
import { GoogleButton } from '../ui/GoogleButton';
import { toast } from 'sonner';
import { Pip } from '../ui/Pip';
import { Field, inputCls, RecoveryCode, ResetPanel } from '../ui/Recovery';
import { dropFriendLink, friendLink } from '../loop/links';
import { loadGuest, type Guest } from '../loop/guest';
import type { RunResult } from '../types';
import { stillTrying, Welcome } from './Welcome';

type Tab = 'signin' | 'signup';

const passkeyCancelled = (e: unknown) => ['NotAllowedError', 'AbortError'].includes((e as Error)?.name);

export function AuthScreen({ onSignedIn, run, warm, resetToken, onResetClosed }: { /** opened from a reset link */ resetToken?: string | null; onResetClosed?: () => void; onSignedIn: (u: Account) => void | Promise<void>; /** for the first short lesson, before there is an account */ run: (code: string, files?: Record<string, string>) => Promise<RunResult>; warm: () => void }) {
  // a short part finished before signing up (now, or on an earlier visit): the account they make keeps it
  const [guest, setGuest] = useState<Guest | null>(loadGuest);
  const [trying, setTrying] = useState(() => !resetToken && stillTrying());
  const [forgot, setForgot] = useState(!!resetToken);
  // opened from a friend's link: say who sent it
  const [friend, setFriend] = useState('');
  useEffect(() => {
    const token = friendLink();
    if (token) friendFrom(token).then((x) => setFriend(x.name), (e: Error & { status?: number }) => {
      if (!e.status) return; // couldn't connect: the link may still be good
      dropFriendLink();
      toast.message('That friend link doesn’t work any more.', { description: 'Ask them for a new one. You can still start a lesson here.' });
    });
  }, []);
  const [about, setAbout] = useState(false);
  const [tab, setTab] = useState<Tab>(() => (loadGuest() ? 'signup' : 'signin'));
  const [busy, setBusy] = useState<'' | 'form' | 'passkey' | 'google'>('');
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [offer, setOffer] = useState<{ user: Account; recovery: string; again: boolean } | null>(null); // just signed up, or reset
  const [f, setF] = useState(() => ({ name: loadGuest()?.name ?? '', username: '', password: '' }));
  // Create account is two pages: username and password, then the name
  const [page, setPage] = useState<'account' | 'name'>('account');
  const naming = tab === 'signup' && page === 'name';
  const canPasskey = passkeysSupported();
  const [intro, setIntro] = useState<'' | 'first' | 'asked'>(() => (!introSeen() && !stillTrying() && !resetToken ? 'first' : ''));
  const cardRef = useRef<HTMLDivElement>(null);
  const revealRef = useScreenReveal<HTMLElement>();
  // Signing in opens the app out of the button that was tapped (Home's page transition).
  const welcome = async (u: Account) => {
    await onSignedIn(u);
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF({ ...f, [k]: e.target.value });
    setError(null);
  };
  const err = (field: string) => (error?.field === field ? error.text : undefined);

  const create = async () => {
    const { user, recovery } = await signUp(f);
    void distortionWave(cardRef.current, { origin: recentTap(), tone: 'success' });
    setOffer({ user, recovery, again: false });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy('form');
    setError(null);
    try {
      if (tab === 'signin') await welcome((await signIn({ username: f.username, password: f.password })).user);
      else if (page === 'account') {
        await checkSignUp({ username: f.username, password: f.password });
        // Pip already asked their name
        if (guest?.name) await create();
        else setPage('name');
      } else {
        await create();
      }
    } catch (x) {
      const field = (x as { field?: string }).field;
      // taken in the moment between the two pages: back to the first one, with the reason under the box
      if (field === 'username' || field === 'password') setPage('account');
      setError({ text: (x as Error).message, field });
    }
    setBusy('');
  }

  async function googleSignIn(credential: string, from: { x: number; y: number }) {
    setBusy('google');
    setError(null);
    try {
      const { user, created } = await signInWithGoogle(credential);
      // signed in: the iridescent wave runs out from the Google button, then the app opens
      await distortionWave(cardRef.current, { origin: from, tone: 'iridescent' });
      // A new account, made just now. Someone who already had a password account would otherwise wonder where
      // their progress went.
      if (created)
        toast('New account made with Google.', {
          description: 'Already had one? Sign out, sign in with your password, then choose Connect Google sign-in in your profile.',
          duration: 12000,
        });
      await welcome(user);
    } catch (x) {
      setError({ text: (x as Error).message });
    }
    setBusy('');
  }

  async function passkeySignIn() {
    setBusy('passkey');
    setError(null);
    try {
      await welcome(await signInWithPasskey());
    } catch (x) {
      if (!passkeyCancelled(x)) setError({ text: (x as Error).message || 'That passkey didn’t work. Sign in with your password.' });
    }
    setBusy('');
  }

  if (trying)
    return (
      <Welcome
        run={run}
        warm={warm}
        onSignIn={(hasAccount) => {
          // a part finished before they backed out still counts
          const g = loadGuest();
          setGuest(g);
          if (g?.name) setF((x) => ({ ...x, name: x.name || g.name }));
          setTrying(false);
          setTab(g?.done && !hasAccount ? 'signup' : 'signin');
          window.scrollTo(0, 0);
        }}
        onSave={(g) => {
          setGuest(g);
          setF((x) => ({ ...x, name: g.name }));
          setTab('signup');
          setPage('account');
          setTrying(false);
          window.scrollTo(0, 0);
        }}
      />
    );

  return (
    <main ref={revealRef} className="flex min-h-dvh flex-col">
      <div className="flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center border-b border-line pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
        <Logo />
      </div>
      <Aurora className="px-5 pt-16 pb-32 text-center md:pt-24">
        <div className="auth-art" aria-hidden="true">
          {(['key', 'loop', 'gear', 'sparkle', 'folder', 'star'] as const).map((name) => (
            <img key={name} src={`/art/o-${name}.webp`} alt="" draggable={false} />
          ))}
        </div>
        {forgot && !offer ? <PipSpot id="search" size={128} className="mx-auto mb-3" /> : offer ? <PipSpot id="keep" size={128} className="mx-auto mb-3" /> : naming ? <PipSpot id="tag" name={f.name} size={128} className="mx-auto mb-3" /> : <Pip pose={guest?.done ? 'proud' : 'hello'} size={112} className="mx-auto mb-3" />}
        <h1 className="font-voice text-[2.5rem] leading-[1.02] md:text-[4rem]">{guest?.done ? `Keep it going${guest.name ? `, ${guest.name.split(/\s+/)[0]}` : ''}!` : 'Learn Python.'}</h1>
        <p className="mx-auto mt-3 max-w-[40ch] text-base text-[#231c2a]">{offer ? 'You’re signed in. Save the code below, then carry on.' : guest?.done ? 'Part 1 is done and your streak is at 1. Make an account and it’s saved.' : friend ? `${friend} wants to keep a streak with you. Try a lesson or make an account to start it.` : 'A few minutes a day, from your first variable to classes. You write the code, and Pip coaches you.'}</p>
        {!offer && (
        <>
        <button type="button" onClick={() => setTrying(true)} className="sun-go mx-auto mt-5 flex h-[3.25rem] items-center justify-center rounded-xl px-7 text-base font-semibold">
          {guest?.done ? 'Try another lesson' : 'Try a lesson, no account'}
        </button>
        <button type="button" aria-expanded={about} onClick={() => setAbout((x) => !x)} className="mt-4 text-sm font-medium text-[#111] underline underline-offset-4 hover:no-underline">
          What is py-tutor?
        </button>
        {about && (
          <div className="mx-auto mt-3 max-w-[46ch] rounded-2xl bg-white/45 px-5 py-4 text-left text-[0.9375rem] leading-relaxed text-[#1d1530] animate-[stage-in_220ms_var(--ease-out)]">
            <p>Python is the language behind a lot of websites, data work, games and AI, and it reads almost like English. py-tutor teaches it from zero in short parts, about five minutes each. You write the code, it runs right here, and I help when you’re stuck. It’s free.</p>
            <button type="button" onClick={() => setIntro('asked')} className="mt-2 font-semibold underline underline-offset-4 hover:no-underline">
              Watch the short intro
            </button>
          </div>
        )}
        </>
        )}
      </Aurora>

      <div ref={cardRef} className="glow-ring relative z-10 mx-auto -mt-20 mb-12 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface p-5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.6)] animate-[rise-in_700ms_var(--ease-out)_both]">
        {offer ? (
          <Ready user={offer.user} code={offer.recovery} again={offer.again} onDone={(u) => void welcome(u)} />
        ) : forgot ? (
          <ResetPanel
            token={resetToken}
            username={f.username}
            onBack={() => {
              setForgot(false);
              onResetClosed?.();
            }}
            onDone={(x) => {
              void distortionWave(cardRef.current, { origin: recentTap(), tone: 'success' });
              setOffer({ ...x, again: true });
            }}
          />
        ) : (
          <>
            {!naming && (
            <div role="tablist" aria-label="Account" onKeyDown={arrowKeys} className="mb-5 grid grid-cols-2 rounded-lg bg-surface-2 p-1">
              {(['signin', 'signup'] as Tab[]).map((t) => (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={tab === t}
                  onClick={() => {
                    setTab(t);
                    setPage('account');
                    setError(null);
                  }}
                  className="press h-10 rounded-md text-[0.9375rem] font-medium text-ink-2 outline-none aria-selected:bg-seg-on aria-selected:text-ink focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {t === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>
            )}

            <RestoreOffer />
            <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
              {naming && (
                <div className="flex flex-col gap-4 animate-[stage-in_220ms_var(--ease-out)]">
                  <div>
                    <p className="text-sm text-ink-3">
                      Step 2 of 2 · <span className="text-ink-2">@{f.username.trim().toLowerCase()}</span>
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <h2 className="text-xl leading-tight font-semibold tracking-[-0.02em]">Hi, I’m Pip. What should I call you?</h2>
                    </div>
                  </div>
                  <Field id="name" label="Your name or nickname" hint="A first name or a nickname is perfect. I’ll use it when we talk." error={err('name')}>
                    <input id="name" name="name" autoComplete="name" autoFocus value={f.name} onChange={set('name')} aria-invalid={!!err('name')} className={inputCls} />
                  </Field>
                </div>
              )}
              {/* on the name page the username and password stay in the form, out of sight, so the phone can save them */}
              <div className={naming ? 'sr-only' : 'flex flex-col gap-4'} aria-hidden={naming || undefined}>
              <Field id="username" label="Username" error={err('username')} hint={tab === 'signup' ? '3 to 24 letters, numbers, dots, dashes, or underscores. You’ll sign in with this.' : undefined}>
                <input
                  id="username"
                  name="username"
                  autoComplete={tab === 'signin' ? 'username webauthn' : 'username'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={f.username}
                  onChange={set('username')}
                  aria-invalid={!!err('username')}
                  tabIndex={naming ? -1 : undefined}
                  className={inputCls}
                />
              </Field>
              <Field id="password" label="Password" error={err('password')} hint={tab === 'signup' ? 'At least 8 characters. Next you’ll get a recovery code, in case you forget it.' : undefined}>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                  minLength={tab === 'signup' ? 8 : undefined}
                  value={f.password}
                  onChange={set('password')}
                  aria-invalid={!!err('password')}
                  tabIndex={naming ? -1 : undefined}
                  className={inputCls}
                />
              </Field>
              </div>

              {tab === 'signin' && (
                <div className="-mt-1 text-sm">
                  <button type="button" onClick={() => setForgot(true)} className="rounded text-ink-2 underline underline-offset-4 hover:text-ink">
                    Forgot your password?
                  </button>
                </div>
              )}

              {error && !error.field && (
                <p role="alert" className="text-sm text-err">
                  {error.text}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={busy === 'form'}
                disabled={(!!busy && busy !== 'form') || !f.username.trim() || !f.password || (naming && !f.name.trim())}
                className="justify-center"
              >
                {tab === 'signin' ? 'Sign in' : naming || guest?.name ? 'Create account' : 'Continue'}
              </Button>
              {naming && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="-mt-1 justify-center"
                  disabled={!!busy}
                  onClick={() => {
                    setPage('account');
                    setError(null);
                  }}
                  icon={<ArrowLeft className="size-4" strokeWidth={2} />}
                >
                  Back
                </Button>
              )}
            </form>

            {!naming && (
            <>
            <div className="my-4 flex items-center gap-3 text-sm text-ink-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
            </div>
            <GoogleButton text={tab === 'signin' ? 'signin_with' : 'signup_with'} busy={busy === 'google'} onCredential={(cred, from) => void googleSignIn(cred, from)} />
            {tab === 'signin' && canPasskey && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={passkeySignIn}
                  loading={busy === 'passkey'}
                  disabled={!!busy}
                  icon={<Fingerprint className="size-5" strokeWidth={1.75} />}
                  className="mt-3 w-full justify-center"
                >
                  Sign in with a passkey
                </Button>
              </>
            )}
            {tab === 'signin' && (
              <p className="mt-4 text-center text-sm text-ink-3">
                New here?{' '}
                <button type="button" onClick={() => setTab('signup')} className="text-ink underline underline-offset-4 hover:text-accent">
                  Create an account
                </button>
                . It takes ten seconds.
              </p>
            )}
            </>
            )}
          </>
        )}
      </div>

      {intro && (
        <Intro
          asked={intro === 'asked'}
          onDone={() => {
            markIntroSeen();
            setIntro('');
          }}
        />
      )}
    </main>
  );
}

/** Right after sign-up (or a reset): the recovery code, and one tap to add a passkey so next time it's just Face ID. */
function Ready({ user, code, again, onDone }: { user: Account; code: string; /** they already had an account */ again: boolean; onDone: (u: Account) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const first = user.name.split(/\s+/)[0];
  const passkey = passkeysSupported() && !user.passkeys;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div>
          <h2 ref={(el) => { if (el && !el.dataset.read) { el.dataset.read = '1'; el.focus({ preventScroll: true }); } }} tabIndex={-1} className="text-lg font-semibold outline-none">{again ? `You’re back in, ${first}.` : `You’re in, ${first}.`}</h2>
          <p className="text-sm text-ink-2">{again ? 'Your new password is saved, and there’s a new recovery code.' : 'Your account is ready. One thing to save first.'}</p>
        </div>
      </div>
      <RecoveryCode code={code} />
      {error && (
        <p role="alert" className="text-sm text-err">
          {error}
        </p>
      )}
      <Button variant="primary" size="lg" className="justify-center" disabled={busy} onClick={() => onDone(user)}>
        I saved it, let’s go
      </Button>
      {passkey && (
        <Button
          size="lg"
          loading={busy}
          className="justify-center"
          icon={<Fingerprint className="size-5" strokeWidth={1.75} />}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              onDone(await addPasskey());
            } catch (x) {
              if (!passkeyCancelled(x)) setError('The passkey couldn’t be added. You can add one later from your profile.');
            }
            setBusy(false);
          }}
        >
          Add a passkey (face, fingerprint or PIN)
        </Button>
      )}
    </div>
  );
}

/**
 * On a device that deleted an account in the last few minutes: one more chance to bring it back, here on the
 * sign-in screen too (the delete screen offers it first; this covers a reload or coming back to the tab).
 */
function RestoreOffer() {
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [state, setState] = useState<'idle' | 'busy' | 'late'>('idle');
  useEffect(() => {
    let live = true;
    void restorableUntil().then((u) => live && setUntil(u));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until]);
  const left = until ? Math.max(0, Math.floor((until - now) / 1000)) : 0;
  if (state === 'late')
    return (
      <p role="alert" className="mb-4 rounded-xl bg-surface-2 p-3 text-sm text-ink-2">
        It’s too late to restore that account. It has been erased.
      </p>
    );
  if (!until || left <= 0) return null;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-xl border border-line-strong bg-surface-2 p-3 text-sm">
      <p className="tnum min-w-0 flex-1 text-ink-2">
        You deleted an account on this device. You can restore it for {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}.
      </p>
      <button
        type="button"
        disabled={state === 'busy'}
        onClick={() => {
          setState('busy');
          restoreAccount().then(
            () => window.location.replace('/'),
            () => setState('late'),
          );
        }}
        className="press h-10 shrink-0 rounded-lg bg-ink px-3.5 font-medium text-[#111] disabled:opacity-60"
      >
        {state === 'busy' ? 'Restoring…' : 'Restore it'}
      </button>
    </div>
  );
}
