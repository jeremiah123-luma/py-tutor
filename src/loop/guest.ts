// Try it before signing up: a new visitor tells Pip their name, picks where to start and does the first short part
// with no account. What they did waits on this device and moves into the account they make (or sign in to) next.
import type { ConceptId, Progress } from '../types';
import { withPart } from './bites';
import { dayKey } from './daily';
import { earn, PTS } from './points';
import { withDay, withLast } from './progress';

export interface Guest {
  name: string;
  concept: ConceptId;
  subskill: string;
  /** the first part was finished */
  done: boolean;
  day: string;
  /** first parts of other lessons they finished before this one */
  also?: { concept: ConceptId; subskill: string }[];
}

const KEY = 'py-tutor.guest';

export function saveGuest(g: Guest): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* storage blocked: the lesson still works, it just can't be carried over */
  }
}

export function loadGuest(): Guest | null {
  try {
    const g = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Guest | null;
    return g && typeof g.name === 'string' && typeof g.concept === 'string' && typeof g.subskill === 'string' && typeof g.day === 'string' ? g : null;
  } catch {
    return null;
  }
}

export function clearGuest(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Put the finished part into an account's progress. Someone who already had progress keeps their own place. */
export function withGuest(p: Progress, g: Guest): Progress {
  const place = p.updatedAt ? p : withLast(p, g.concept, g.subskill, 'define');
  if (!g.done) return place;
  const kept = (Array.isArray(g.also) ? g.also : []).reduce((q, x) => withPart(q, x.concept, x.subskill, 1), place);
  const day = /^\d{4}-\d\d-\d\d$/.test(g.day) ? g.day : dayKey();
  const out = withPart(withDay(kept, day, `${g.concept}/${g.subskill}`), g.concept, g.subskill, 1);
  // the points its last screen showed, unless this account had already done that part
  return out.parts?.[`${g.concept}/${g.subskill}`] !== p.parts?.[`${g.concept}/${g.subskill}`] ? earn(out, { pts: PTS.part, parts: 1 }, day) : out;
}
