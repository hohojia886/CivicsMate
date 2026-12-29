import { describe, expect, it } from 'vitest';
import { gradeReadingAttempt, gradeWritingDictation } from '../utils/dictationGrader';

describe('dictationGrader', () => {
  it('passes exact match and ignores trailing period or case differences', () => {
    const res = gradeWritingDictation('citizens can vote', {
      id: 1,
      en: 'Citizens can vote.',
      zh: '公民可以投票。',
      category: 'Civics',
    });
    expect(res.passed).toBe(true);
    expect(res.accuracy).toBe(100);
  });

  it('treats 50/fifty and 100/one hundred equivalently', () => {
    const s50 = {
      id: 2,
      en: 'The United States has 50 states.',
      zh: '美國有 50 個州。',
      category: 'Places',
      acceptedVariants: ['The United States has fifty states.'],
    };
    expect(gradeWritingDictation('The United States has fifty states.', s50).passed).toBe(true);
    expect(gradeWritingDictation('The United States has 50 states', s50).passed).toBe(true);

    const s100 = {
      id: 3,
      en: 'We have one hundred Senators.',
      zh: '我們有一百位參議員。',
      category: 'Civics',
      acceptedVariants: ['We have 100 Senators.'],
    };
    expect(gradeWritingDictation('We have 100 senators.', s100).passed).toBe(true);
  });

  it('flags missing words and typos accurately', () => {
    const res = gradeWritingDictation('The flag is red and blu.', {
      id: 4,
      en: 'The flag is red, white, and blue.',
      zh: '國旗是紅白藍。',
      category: 'Civics',
    });
    expect(res.passed).toBe(false);
    expect(res.tokens.some((t) => t.status === 'missing')).toBe(true);
    expect(res.tokens.some((t) => t.status === 'typo')).toBe(true);
  });

  it('grades reading attempts leniently at >= 80% accuracy', () => {
    const res = gradeReadingAttempt('Who was George Washington', {
      id: 1,
      en: 'Who was George Washington?',
      zh: '喬治·華盛頓是誰？',
      category: 'People',
    });
    expect(res.passed).toBe(true);
    expect(res.accuracy).toBe(100);
  });
});
