// The tutor inside Quick check and topic practice: the student's own question before answering (answered without
// giving the answer away), or an explanation after a miss (the right answer is already on screen by then). Both use the student's AI help for the day.
import { askTutor, CapError, ServerError } from './api';
import type { ConceptId, DrillQuestion } from '../types';

/** ask: before answering (the answer stays hidden). explain: what went wrong, after answering. after: his own
 *  question once the answer is on screen. */
export type QuizHelpMode = 'ask' | 'explain' | 'after';
export interface QuizHelpExtra {
  /** His question, when `given` is already taken by his answer (mode after). */
  asked?: string;
  /** What was said about this question so far, so a follow-up makes sense. */
  history?: { role: 'tutor' | 'learner'; text: string }[];
}

export function quizHelpText(q: DrillQuestion, mode: QuizHelpMode, given?: string | number, asked?: string): string {
  const lines = [`[Quick check question] ${q.prompt}`];
  if (q.code) lines.push(`Code:\n${q.code}`);
  if (q.choices) lines.push(`Choices:\n${q.choices.map((c, i) => `${i + 1}. ${c}`).join('\n')}`);
  if (mode === 'ask') {
    const asked = String(given ?? '').trim();
    lines.push(
      asked
        ? `I have not answered yet. My question: ${asked}\nAnswer my question in two or three sentences so I can work it out myself. Do not tell me the answer, and do not say which choice is right.`
        : 'I have not answered yet. Give me one short nudge toward working it out myself: what to look at first, or a question to ask myself. Do not tell me the answer, and do not say which choice is right.',
    );
  } else {
    const show = (a: string | number | undefined) => (q.choices && typeof a === 'number' ? `${a + 1}. ${q.choices[a] ?? ''}` : String(a ?? ''));
    lines.push(`The right answer: ${show(q.kind === 'predict' ? q.answer : Number(q.answer))}`);
    lines.push(`I answered: ${show(given) || '(nothing, I skipped it)'}`);
    if (mode === 'after') lines.push(`The right answer is already on my screen, so you can talk about it. My question: ${String(asked ?? '').trim()}\nAnswer in two to four sentences. If I ask to see the fixed or working code for this question, show it in a code block.`);
    else lines.push('The right answer is already on my screen. In two or three sentences, explain where my thinking went wrong and how to get the right answer next time.');
  }
  return lines.join('\n').slice(0, 1900);
}

/** Streams the tutor's help through onText. Resolves with a message to show instead when it could not answer. */
export async function quizHelp(where: { concept: ConceptId; subskill: string }, q: DrillQuestion, mode: QuizHelpMode, given: string | number | undefined, onText: (all: string) => void, signal?: AbortSignal, extra?: QuizHelpExtra): Promise<string | null> {
  let all = '';
  try {
    const res = await askTutor(
      { kind: 'ask', concept: where.concept, subskill: where.subskill, step: 'quiz', learnerText: quizHelpText(q, mode, given, extra?.asked), history: extra?.history ?? [] },
      (d) => {
        all += d;
        onText(all);
      },
      signal,
    );
    onText(res.text);
    return null;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return null;
    if (e instanceof CapError) return 'You’ve used today’s AI help. The explanation under each answer is still free, and it resets tomorrow.';
    if ((e as Error).message === 'locked') return 'You were signed out. Sign in again from the home screen.';
    return e instanceof ServerError ? 'The tutor hit a problem on our side, not yours. Try again in a moment.' : 'I couldn’t reach the tutor just now. Check your connection and try again.';
  }
}
