// Everything around a forgotten password: the recovery code card, the "Forgot your password?" page on the sign-in
// screen (with a code, or by asking for a link), the page a reset link opens, and "Password and recovery code" in the
// profile menu.
import { cloneElement, useEffect, useState, type ReactElement } from 'react';
import { ArrowLeft, Check, Copy, KeyRound } from 'lucide-react';
import { askForReset, changePassword, checkResetLink, resetWithCode, resetWithLink, type Account } from '../loop/api';
import { copy } from '../loop/links';
import { GoogleButton } from './GoogleButton';
import { Button } from './primitives';
import { Sheet } from './Sheet';

export const inputCls =
  'h-12 w-full rounded-md border border-line-strong bg-surface-2 px-4 text-md focus-visible:outline-2 focus-visible:outline-accent aria-[invalid=true]:border-err';

export function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactElement<{ 'aria-describedby'?: string }> }) {
  // told what is wrong, they land on the box to fix
  useEffect(() => {
    if (error) document.getElementById(id)?.focus();
  }, [error, id]);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9375rem] text-ink-2">
        {label}
      </label>
      {cloneElement(children, { 'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined })}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-sm text-err">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The one time a recovery code is on screen: we only keep a scrambled copy of it. */
export function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl bg-surface-2 p-4">
      <p className="flex items-center gap-2 font-medium">
        <KeyRound className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" /> Your recovery code
      </p>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">It gets you back in if you forget your password. This is the only time it’s shown, so save it in your notes or take a screenshot.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code aria-label="Recovery code" className="min-w-0 flex-1 rounded-lg border border-line-strong bg-code-bg px-3 py-2.5 text-center font-code text-[0.9375rem] tracking-[0.04em] select-all">
          {code.split('-').map((g, i) => (
            <span key={i} className="whitespace-nowrap">
              {i > 0 && '-'}
              {g}
              <wbr />
            </span>
          ))}
        </code>
        <Button
          type="button"
          onClick={() => void copy(code).then(setCopied)}
          icon={copied ? <Check className="size-4 text-ok" strokeWidth={2.5} /> : <Copy className="size-4" strokeWidth={1.75} />}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <span role="status" className="sr-only">{copied ? 'Recovery code copied.' : ''}</span>
      </div>
    </div>
  );
}

type Failed = { text: string; field?: string } | null;
const failedWith = (e: unknown): Failed => ({ text: (e as Error).message || 'That didn’t work. Try again.', field: (e as { field?: string }).field });

/** On the sign-in card, in place of the form. `token` comes from a reset link. */
export function ResetPanel({ token, username: known, onDone, onBack }: { token?: string | null; username?: string; onDone: (r: { user: Account; recovery: string }) => void; onBack: () => void }) {
  const [mode, setMode] = useState<'code' | 'ask' | 'asked' | 'link' | 'dead'>(token ? 'link' : 'code');
  const [f, setF] = useState({ username: known ?? '', code: '', password: '', contact: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failed>(null);
  const [who, setWho] = useState('');
  useEffect(() => {
    if (!token) return;
    checkResetLink(token).then(
      (r) => {
        setWho(r.username);
        setF((x) => ({ ...x, username: r.username }));
      },
      (e: Error) => {
        setError({ text: e.message });
        setMode('dead');
      },
    );
  }, [token]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF({ ...f, [k]: e.target.value });
    setError(null);
  };
  const err = (field: string) => (error?.field === field ? error.text : undefined);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'ask') {
        await askForReset({ username: f.username, contact: f.contact });
        setMode('asked');
      } else if (mode === 'link') onDone(await resetWithLink({ token: token!, password: f.password }));
      else onDone(await resetWithCode({ username: f.username, code: f.code, password: f.password }));
    } catch (x) {
      setError(failedWith(x));
    }
    setBusy(false);
  };
  const ready = mode === 'ask' ? f.username.trim() && f.contact.trim() : mode === 'link' ? who && f.password : f.username.trim() && f.code.trim() && f.password;
  const password = (
    <Field id="new-password" label="New password" hint="At least 8 characters." error={err('password')}>
      <input id="new-password" name="new-password" type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={set('password')} aria-invalid={!!err('password')} className={inputCls} />
    </Field>
  );
  const username = (
    <Field id="reset-username" label="Username" error={err('username')}>
      <input id="reset-username" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={f.username} onChange={set('username')} aria-invalid={!!err('username')} className={inputCls} />
    </Field>
  );
  if (mode === 'asked' || mode === 'dead')
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-[-0.02em]">{mode === 'asked' ? 'We’ve got it' : 'This link has run out'}</h2>
        <p className="text-[0.9375rem] leading-relaxed text-ink-2">{mode === 'asked' ? 'If that username has an account, someone will send you a link to pick a new password. A person does this, so it can take a day.' : error?.text}</p>
        {mode === 'dead' && (
          <Button variant="primary" size="lg" className="justify-center" onClick={() => { setMode('ask'); setError(null); }}>
            Ask for a new link
          </Button>
        )}
        <Button variant={mode === 'asked' ? 'primary' : 'ghost'} size="lg" className="justify-center" onClick={onBack}>
          Back to sign in
        </Button>
      </div>
    );
  return (
    <form className="flex flex-col gap-4 animate-[stage-in_220ms_var(--ease-out)]" onSubmit={go} noValidate>
      <div>
        <h2 className="text-xl font-semibold tracking-[-0.02em]">{mode === 'ask' ? 'Ask for a link' : 'Pick a new password'}</h2>
        <p className="mt-1 text-[0.9375rem] text-ink-2">
          {mode === 'link' ? (who ? <>For <span className="text-ink">@{who}</span>. You’ll be signed in right after.</> : 'Checking your link…') : mode === 'ask' ? 'Tell us where to send it.' : 'Use the recovery code you got when you made your account.'}
        </p>
      </div>
      {mode !== 'link' && username}
      {mode === 'code' && (
        <Field id="code" label="Recovery code" error={err('code')}>
          <input id="code" name="code" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={f.code} onChange={set('code')} aria-invalid={!!err('code')} className={`${inputCls} font-code`} />
        </Field>
      )}
      {mode === 'ask' ? (
        <Field id="contact" label="Your email or phone number" hint="Only used to send you the link." error={err('contact')}>
          <input id="contact" name="contact" autoComplete="email" value={f.contact} onChange={set('contact')} aria-invalid={!!err('contact')} className={inputCls} />
        </Field>
      ) : (
        password
      )}
      {error && !error.field && (
        <p role="alert" className="text-sm text-err">
          {error.text}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" loading={busy} disabled={busy || !ready} className="justify-center">
        {mode === 'ask' ? 'Ask for a link' : 'Save and sign in'}
      </Button>
      {mode !== 'link' && (
        <button type="button" onClick={() => { setMode(mode === 'code' ? 'ask' : 'code'); setError(null); }} className="self-center rounded text-[0.9375rem] text-ink-2 underline underline-offset-4 hover:text-ink">
          {mode === 'code' ? 'I don’t have my code' : 'I have my recovery code'}
        </button>
      )}
      <Button type="button" variant="ghost" size="lg" className="-mt-1 justify-center" onClick={onBack} icon={<ArrowLeft className="size-4" strokeWidth={2} />}>
        Back to sign in
      </Button>
      {mode === 'code' && <p className="border-t border-line pt-4 text-sm leading-relaxed text-ink-3">If you connected Google or added a passkey, those still get you in too.</p>}
    </form>
  );
}

/** Profile menu → "Password and recovery code". */
export function PasswordSheet({ open, account, onClose, onChanged }: { open: boolean; account: Account | null; onClose: () => void; onChanged: (u: Account) => void }) {
  const has = account?.password !== false;
  const [f, setF] = useState({ current: '', password: '' });
  const [busy, setBusy] = useState<'' | 'code' | 'password'>('');
  const [error, setError] = useState<Failed>(null);
  const [done, setDone] = useState<{ code: string; changed: boolean } | null>(null);
  useEffect(() => {
    if (!open) return;
    setF({ current: '', password: '' });
    setError(null);
    setDone(null);
  }, [open]);
  const save = async (what: 'code' | 'password', credential?: string) => {
    setBusy(what);
    setError(null);
    try {
      const r = await changePassword({ ...(credential ? { credential } : { current: f.current }), ...(what === 'password' ? { password: f.password } : {}) });
      setDone({ code: r.recovery, changed: what === 'password' });
      onChanged(r.user);
    } catch (x) {
      setError(failedWith(x));
    }
    setBusy('');
  };
  const err = (field: string) => (error?.field === field ? error.text : undefined);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={done ? (done.changed ? 'Password saved' : 'Your new code') : 'Password and recovery code'}
      about={done ? (done.changed ? 'Other devices are signed out. Your old recovery code no longer works, so here is a new one.' : 'Your old code no longer works.') : has ? 'Change your password, or get a new recovery code if you lost the first one.' : 'You sign in with Google. Add a password too, and you can get in without it.'}
    >
      {done ? (
        <div className="flex flex-col gap-4">
          <RecoveryCode code={done.code} />
          <Button variant="primary" size="lg" className="justify-center" onClick={onClose}>
            I saved it
          </Button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (has) void save(f.password ? 'password' : 'code');
          }}
        >
          <input type="text" name="username" autoComplete="username" value={account?.username ?? ''} readOnly hidden />
          {has && (
            <Field id="current-password" label="Current password" error={err('current')}>
              <input id="current-password" type="password" autoComplete="current-password" value={f.current} onChange={(e) => { setF({ ...f, current: e.target.value }); setError(null); }} aria-invalid={!!err('current')} className={inputCls} />
            </Field>
          )}
          <Field id="next-password" label={has ? 'New password (leave empty to keep yours)' : 'New password'} hint="At least 8 characters." error={err('password')}>
            <input id="next-password" type="password" autoComplete="new-password" value={f.password} onChange={(e) => { setF({ ...f, password: e.target.value }); setError(null); }} aria-invalid={!!err('password')} className={inputCls} />
          </Field>
          {error && (!error.field || (!has && error.field === 'current')) && (
            <p role="alert" className="text-sm text-err">
              {error.text}
            </p>
          )}
          {has ? (
            <Button type="submit" variant="primary" size="lg" className="justify-center" loading={!!busy} disabled={!!busy || !f.current}>
              {f.password ? 'Save new password' : 'Get a new recovery code'}
            </Button>
          ) : f.password.length < 8 ? (
            <p className="text-sm text-ink-3">Type a password first, then confirm it’s you with Google.</p>
          ) : (
            <GoogleButton busy={!!busy} onCredential={(cred) => void save('password', cred)} />
          )}
        </form>
      )}
    </Sheet>
  );
}
