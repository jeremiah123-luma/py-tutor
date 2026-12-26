// "Name and picture", opened from Your profile: what py-tutor calls them, and the picture in the corner. The picture is cut to
// a small square here, in the browser, so the original (and where it was taken) never leaves their device.
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { saveName, savePicture, type Account } from '../loop/api';
import { Button } from './primitives';
import { Face } from './Face';
import { Field, inputCls } from './Recovery';
import { Sheet } from './Sheet';
import { squareFrom } from './shots';

export function NameSheet({ open, account, onClose, onChanged }: { open: boolean; account: Account | null; onClose: () => void; onChanged: (u: Account) => void }) {
  const [name, setName] = useState('');
  /** undefined: as it is; null: taken off; otherwise the new one */
  const [pic, setPic] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field: 'name' | 'picture' } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setName(account?.name ?? '');
    setPic(undefined);
    setError(null);
    // only when it opens: typing must survive the account refreshing behind it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!account) return null;
  const shown = pic === undefined ? account.picture : pic;
  const same = name.trim() === account.name && pic === undefined;
  const choose = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try {
      setPic(await squareFrom(f));
    } catch {
      setError({ text: 'That picture didn’t open. Try a JPG or PNG.', field: 'picture' });
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) return setError({ text: 'Type a name.', field: 'name' });
    setBusy(true);
    setError(null);
    let part: 'name' | 'picture' = 'name';
    try {
      if (name.trim() !== account.name) onChanged(await saveName(name.trim()));
      part = 'picture';
      if (pic !== undefined) onChanged(await savePicture(pic));
      onClose();
    } catch (x) {
      setError({ text: (x as Error).message || 'That didn’t save. Try again.', field: part });
    }
    setBusy(false);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Name and picture" about="Friends you share a streak with see your first name. Only you see your picture.">
      <form onSubmit={save} noValidate className="flex flex-col gap-5">
        <div>
          <div className="flex items-center gap-4">
            <Face name={name || account.name} picture={shown} className="size-20 text-3xl" />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => picker.current?.click()} icon={<ImagePlus className="size-4" strokeWidth={1.75} />}>
                {shown ? 'Change picture' : 'Add a picture'}
              </Button>
              {shown && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setPic(null)} icon={<Trash2 className="size-4" strokeWidth={1.75} />}>
                  Remove
                </Button>
              )}
            </div>
          </div>
          <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Choose a picture" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
          {error?.field === 'picture' && <p role="alert" className="mt-2 text-sm text-err">{error.text}</p>}
        </div>
        <Field id="your-name" label="Your name" error={error?.field === 'name' ? error.text : undefined}>
          <input id="your-name" autoComplete="name" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setError(null); }} aria-invalid={error?.field === 'name'} className={inputCls} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="justify-center" loading={busy} disabled={same}>
          Save
        </Button>
      </form>
    </Sheet>
  );
}
