// Every topic, in course order. Shared by the app and the Worker, so no browser imports here.
export const CONCEPT_IDS = [
  'basics',
  'strings-lists',
  'branching',
  'for-loops',
  'functions',
  'str-methods',
  'while-loops',
  'files',
  'dictionaries',
  'classes',
  'exceptions',
] as const;

export type ConceptId = (typeof CONCEPT_IDS)[number];

/** The three deepest topics: the practice test draws most of its questions from them. */
export const FOCUS: readonly ConceptId[] = ['dictionaries', 'files', 'classes'];

export const isConceptId = (v: unknown): v is ConceptId => typeof v === 'string' && (CONCEPT_IDS as readonly string[]).includes(v);

/** A progress record with an empty entry for every topic. */
export const emptyConcepts = <T,>(): Record<ConceptId, Record<string, T>> =>
  Object.fromEntries(CONCEPT_IDS.map((c) => [c, {}])) as Record<ConceptId, Record<string, T>>;
