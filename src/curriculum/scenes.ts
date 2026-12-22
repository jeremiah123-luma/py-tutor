// The little animated picture that acts out each lesson's idea. Made by scripts/scenes/build.py, which runs every step
// in real Python and saves the values it finds, so a picture can't disagree with Python.
import scenes from './scene-data';

export type Shape =
  /** a variable: a named box with one value in it */
  | { k: 'box'; name: string; v: string }
  /** a string or a list: cells in a row */
  | { k: 'row'; name: string; v: string[]; lit: number[]; idx: boolean; str: boolean; wide?: boolean }
  | { k: 'dict'; name: string; v: [string, string][]; lit: number[] }
  /** a yes/no question */
  | { k: 'ask'; q: string; yes: boolean }
  /** a function: what goes in, what comes out */
  | { k: 'fn'; name: string; in: string; out: string; /** written, not called yet */ idle?: boolean }
  /** a text file; null = there is no such file */
  | { k: 'file'; name: string; v: string[] | null; lit: number[] }
  /** an object; no cls = the class itself, a form nobody has filled in */
  | { k: 'obj'; name: string; cls: string; v: [string, string][]; lit: number[] };

export interface SceneStep {
  code: string;
  say: string;
  show: Shape[];
  /** what it printed */
  out?: string;
  /** the error it stopped with */
  err?: string;
}

const ALL = scenes as unknown as Record<string, SceneStep[]>;
export const sceneFor = (concept: string, subskill: string): SceneStep[] | null => ALL[`${concept}/${subskill}`] ?? null;
export const sceneKeys = Object.keys(ALL);
