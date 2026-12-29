import { describe, expect, it } from 'vitest';
import civicsRaw from '../data/civics2025.json';
import type { CivicsQuestion } from '../types/civics';
import {
  createMockExamSession,
  overrideMockExamResponse,
  submitMockExamResponse,
} from '../utils/mockExamEngine';

const civics = civicsRaw as CivicsQuestion[];
const fixedRng = () => 0.42;

describe('mockExamEngine (2025 USCIS rules)', () => {
  it('stops standard 2025 exam immediately upon 12 correct answers (pass)', () => {
    let session = createMockExamSession(civics, 'standard2025', fixedRng);
    expect(session.questionIds).toHaveLength(20);
    for (let i = 0; i < 12; i++) {
      expect(session.status).toBe('in_progress');
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'ans',
        isCorrect: true,
        method: 'text',
      });
    }
    expect(session.status).toBe('passed');
    expect(session.correctCount).toBe(12);
    expect(session.responses).toHaveLength(12);
  });

  it('stops standard 2025 exam immediately upon 9 incorrect answers (fail)', () => {
    let session = createMockExamSession(civics, 'standard2025', fixedRng);
    for (let i = 0; i < 9; i++) {
      expect(session.status).toBe('in_progress');
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'wrong',
        isCorrect: false,
        method: 'text',
      });
    }
    expect(session.status).toBe('failed');
    expect(session.incorrectCount).toBe(9);
    expect(session.responses).toHaveLength(9);
  });

  it('draws 65/20 exam strictly from the 20 starred questions and stops at 6 correct', () => {
    const starredSet = new Set(civics.filter((q) => q.is6520).map((q) => q.id));
    let session = createMockExamSession(civics, 'special6520', fixedRng);
    expect(session.questionIds).toHaveLength(10);
    for (const id of session.questionIds) {
      expect(starredSet.has(id)).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'ans',
        isCorrect: true,
        method: 'self',
      });
    }
    expect(session.status).toBe('passed');
    expect(session.responses).toHaveLength(6);
  });

  it('stops 65/20 exam immediately at 5 incorrect answers (fail)', () => {
    let session = createMockExamSession(civics, 'special6520', fixedRng);
    for (let i = 0; i < 5; i++) {
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'wrong',
        isCorrect: false,
        method: 'self',
      });
    }
    expect(session.status).toBe('failed');
    expect(session.incorrectCount).toBe(5);
  });

  it('recalculates status cleanly when overriding a response', () => {
    let session = createMockExamSession(civics, 'special6520', fixedRng);
    for (let i = 0; i < 4; i++) {
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'wrong',
        isCorrect: false,
        method: 'text',
      });
    }
    for (let i = 0; i < 5; i++) {
      session = submitMockExamResponse(session, {
        questionId: session.questionIds[session.currentIndex],
        userAnswer: 'ok',
        isCorrect: true,
        method: 'text',
      });
    }
    expect(session.status).toBe('in_progress');
    // Flip 1 wrong response to correct -> 6 correct -> passed
    session = overrideMockExamResponse(session, 0, true);
    expect(session.correctCount).toBe(6);
    expect(session.incorrectCount).toBe(3);
    expect(session.status).toBe('passed');
  });
});
