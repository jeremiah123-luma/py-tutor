// The tutor in Extra practice: a chat on the side about the question or coding problem on screen. A "what does this
// print?" question goes the Quick check way (no answer until he has answered). A coding problem sends the problem,
// his code and his last test results, and the tutor coaches without writing the solution.
import { askTutor, CapError, ServerError } from './api';
import { quizHelpText, type QuizHelpMode } from './quizHelp';
import type { ConceptId, DrillQuestion, GradeResult, Problem } from '../types';

export type Turn = { role: 'tutor' | 'learner'; text: string };

export type PracticeAsk =
  | { kind: 'short'; q: DrillQuestion; mode: QuizHelpMode; given?: string | number; asked?: string }
  | { kind: 'code'; problem: Problem; code: string; grade: GradeResult | null; asked: string; explainTests?: boolean };

const failText = (e: unknown) => {
  if (e instanceof CapError) return 'You’ve used today’s AI help. The hints and the explanation under each answer are still free, and it resets tomorrow.';
  if ((e as Error).message === 'locked') return 'You were signed out. Sign in again from the home screen.';
  return e instanceof ServerError ? 'The tutor hit a problem on our side, not yours. Try again in a moment.' : 'I couldn’t reach the tutor just now. Check your connection and try again.';
};

/** Streams the reply through onText. Resolves with a message to show instead when it could not answer. */
export async function practiceHelp(where: { concept: ConceptId; subskill: string }, ask: PracticeAsk, history: Turn[], onText: (all: string) => void, signal?: AbortSignal): Promise<string | null> {
  let all = '';
  const stream = (d: string) => {
    all += d;
    onText(all);
  };
  try {
    const res =
      ask.kind === 'short'
        ? await askTutor(
            // a "what does this print?" question is a Quick check question to the tutor: the question is in the text,
            // and once he has answered it can show the working code (the coding-problem rule doesn't apply)
            { kind: 'ask', concept: where.concept, subskill: where.subskill, step: 'quiz', learnerText: quizHelpText(ask.q, ask.mode, ask.given, ask.asked), history },
            stream,
            signal,
          )
        : await askTutor(
            {
              kind: ask.explainTests && ask.grade ? 'explain-grade' : 'ask',
              concept: where.concept,
              subskill: where.subskill,
              step: 'doit',
              code: ask.code,
              grade: ask.grade ?? undefined,
              learnerText: ask.asked,
              history,
              practice: ask.problem.prompt,
            },
            stream,
            signal,
          );
    onText(res.text);
    return null;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return null;
    return failText(e);
  }
}
