// Pip's outfits. Each belongs to a unit, and says something true about what the unit teaches; the crown is a week's streak.
import type { ConceptId, Progress } from '../types';
import { unitDone } from '../moments/rules';
import type { Concept } from '../types';
import { beanie, bow, chef, crown, glasses, gradcap, hardhat, phones, propeller, shades, sleuth, tophat } from './props';
import type { Ctx } from './rig';

export type HatId = 'beanie' | 'bow' | 'shades' | 'phones' | 'chef' | 'tophat' | 'propeller' | 'glasses' | 'sleuth' | 'gradcap' | 'hardhat' | 'crown';
export interface Hat {
  id: HatId;
  /** the unit that earns it; none for the crown */
  unit?: ConceptId;
  name: string;
  says: string;
  draw: (t: number) => (c: Ctx) => void;
}
const plain = beanie();
export const HATS: Hat[] = [
  { id: 'beanie', unit: 'basics', name: 'Beanie', says: 'His first hat, from your first unit.', draw: () => plain },
  { id: 'bow', unit: 'strings-lists', name: 'Bow', says: 'A bow, tied from your strings.', draw: () => bow },
  { id: 'shades', unit: 'branching', name: 'Shades', says: 'if sunny, he wears these. else, he doesn’t.', draw: () => shades },
  { id: 'phones', unit: 'for-loops', name: 'Headphones', says: 'For songs on repeat.', draw: () => phones },
  { id: 'chef', unit: 'functions', name: 'Chef hat', says: 'A function is a recipe, so he cooks.', draw: () => chef },
  { id: 'tophat', unit: 'str-methods', name: 'Top hat', says: 'One word in, a new word out. Ta-da.', draw: () => tophat },
  { id: 'propeller', unit: 'while-loops', name: 'Propeller', says: 'It spins while he’s wearing it.', draw: (t) => propeller(t) },
  { id: 'glasses', unit: 'files', name: 'Glasses', says: 'For all that reading and writing.', draw: () => glasses },
  { id: 'sleuth', unit: 'dictionaries', name: 'Detective hat', says: 'He looks things up by their clue.', draw: () => sleuth },
  { id: 'gradcap', unit: 'classes', name: 'Grad cap', says: 'He finally has class.', draw: () => gradcap },
  { id: 'hardhat', unit: 'exceptions', name: 'Hard hat', says: 'Ready when things crash.', draw: () => hardhat },
  { id: 'crown', name: 'Crown', says: 'A whole week in a row.', draw: () => crown },
];
export const hatOf = (id?: string) => HATS.find((h) => h.id === id);
/** The crown stays earned after the streak ends: day 7's picture, or a longer streak's screen, says it happened. */
const weekDone = (p: Progress, streak: number) => streak >= 7 || Object.keys(p.shown ?? {}).some((k) => k === 'pic-7' || k.startsWith('days-'));
export const hasHat = (h: Hat, p: Progress, course: readonly Concept[], streak: number) => (h.unit ? unitDone(p, course as Concept[], h.unit) : weekDone(p, streak));
export const withHat = (p: Progress, id?: HatId): Progress => ({ ...p, wear: { hat: id ?? '', at: Date.now() }, updatedAt: Date.now() });

// What he is wearing now, for the pictures that have him in them. The app keeps it up to date.
let on: Hat | undefined;
export const wear = (id?: string) => void (on = hatOf(id));
export const worn = (t: number) => on?.draw(t);
