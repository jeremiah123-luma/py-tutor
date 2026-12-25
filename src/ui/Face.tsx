/** Someone's picture in a circle, or the first letter of their name when there isn't one (or it won't load). */
import { useState } from 'react';

const glow = 'radial-gradient(70% 70% at 25% 20%, #C7D2FE, transparent), radial-gradient(70% 70% at 80% 85%, #F9A8D4, transparent), #A78BFA';
export function Face({ name, picture, className = '' }: { name: string; picture?: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-bold text-[#111] ${className}`} style={{ background: glow }}>
      {picture && picture !== broken ? <img src={picture} alt="" draggable={false} onError={() => setBroken(picture)} className="size-full object-cover" /> : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
