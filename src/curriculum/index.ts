import type { Concept, ConceptId } from '../types';
import { CONCEPT_IDS } from './ids';
import { basics } from './basics';
import { stringsLists } from './strings-lists';
import { branching } from './branching';
import { forLoops } from './for-loops';
import { functions } from './functions';
import { strMethods } from './str-methods';
import { whileLoops } from './while-loops';
import { dictionaries } from './dictionaries';
import { files } from './files';
import { classes } from './classes';
import { exceptions } from './exceptions';

export const concepts: Partial<Record<ConceptId, Concept>> = {
  basics, 'strings-lists': stringsLists, branching, 'for-loops': forLoops, functions, 'str-methods': strMethods, 'while-loops': whileLoops,
  dictionaries,
  files,
  classes,
  exceptions,
};
/**
 * The order the app walks through: course order, from variables to exceptions. Topics without lessons yet are
 * left out.
 */
export const conceptOrder: ConceptId[] = CONCEPT_IDS.filter((id) => (concepts[id]?.lessons.length ?? 0) > 0);
