import type { CivicsQuestion, ExamMode, ExamResponseRecord } from '../types/civics';

export interface MockExamConfig {
  mode: ExamMode;
  maxQuestions: number;
  passThreshold: number;
  failThreshold: number;
}

export interface MockExamSession {
  mode: ExamMode;
  config: MockExamConfig;
  questionIds: number[];
  currentIndex: number;
  responses: ExamResponseRecord[];
  correctCount: number;
  incorrectCount: number;
  status: 'in_progress' | 'passed' | 'failed';
}

export function getExamConfig(mode: ExamMode): MockExamConfig {
  if (mode === 'special6520') {
    return {
      mode,
      maxQuestions: 10,
      passThreshold: 6,
      failThreshold: 5,
    };
  }
  return {
    mode,
    maxQuestions: 20,
    passThreshold: 12,
    failThreshold: 9,
  };
}

function shuffleIds(ids: number[], rng: () => number): number[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createMockExamSession(
  questions: CivicsQuestion[],
  mode: ExamMode,
  rng: () => number = Math.random
): MockExamSession {
  const config = getExamConfig(mode);
  const pool = mode === 'special6520' ? questions.filter((q) => q.is6520) : questions;
  const selected = shuffleIds(
    pool.map((q) => q.id),
    rng
  ).slice(0, config.maxQuestions);

  return {
    mode,
    config,
    questionIds: selected,
    currentIndex: 0,
    responses: [],
    correctCount: 0,
    incorrectCount: 0,
    status: 'in_progress',
  };
}

function evaluateStatus(
  correctCount: number,
  incorrectCount: number,
  answeredCount: number,
  config: MockExamConfig
): 'in_progress' | 'passed' | 'failed' {
  if (correctCount >= config.passThreshold) return 'passed';
  if (incorrectCount >= config.failThreshold) return 'failed';
  if (answeredCount >= config.maxQuestions) {
    return correctCount >= config.passThreshold ? 'passed' : 'failed';
  }
  return 'in_progress';
}

export function submitMockExamResponse(
  session: MockExamSession,
  response: ExamResponseRecord
): MockExamSession {
  if (session.status !== 'in_progress') return session;

  const responses = [...session.responses, response];
  const correctCount = responses.filter((r) => r.isCorrect).length;
  const incorrectCount = responses.filter((r) => !r.isCorrect).length;
  const status = evaluateStatus(correctCount, incorrectCount, responses.length, session.config);
  const nextIndex = status === 'in_progress' ? Math.min(responses.length, session.questionIds.length - 1) : session.currentIndex;

  return {
    ...session,
    responses,
    correctCount,
    incorrectCount,
    currentIndex: nextIndex,
    status,
  };
}

export function overrideMockExamResponse(
  session: MockExamSession,
  responseIndex: number,
  isCorrect: boolean
): MockExamSession {
  if (responseIndex < 0 || responseIndex >= session.responses.length) return session;
  const responses = session.responses.map((r, idx) =>
    idx === responseIndex ? { ...r, isCorrect } : r
  );
  const correctCount = responses.filter((r) => r.isCorrect).length;
  const incorrectCount = responses.filter((r) => !r.isCorrect).length;
  const status = evaluateStatus(correctCount, incorrectCount, responses.length, session.config);

  return {
    ...session,
    responses,
    correctCount,
    incorrectCount,
    status,
  };
}
