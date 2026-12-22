// What the app remembers about a short question, for whichever screen is showing it: its star, and whether it was
// answered right. Screens without a provider (none today) simply show no star.
import { createContext, useContext } from 'react';

export interface Marks {
  starred: (id: string) => boolean;
  toggle: (id: string) => void;
  answered: (id: string, correct: boolean) => void;
}

export const MarksContext = createContext<Marks | null>(null);
export const useMarks = () => useContext(MarksContext);
