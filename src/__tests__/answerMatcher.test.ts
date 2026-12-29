import { describe, expect, it } from 'vitest';
import civicsRaw from '../data/civics2025.json';
import type { CivicsQuestion } from '../types/civics';
import { matchOralAnswer } from '../utils/answerMatcher';
import { buildQuizChoices, resolveQuestion } from '../utils/resolveQuestion';

const civics = civicsRaw as CivicsQuestion[];
const getQ = (id: number, code = 'NY', representativeName = '') =>
  resolveQuestion(
    civics.find((q) => q.id === id)!,
    { jurisdictionCode: code, representativeName, officialOverrides: {} }
  );

describe('answerMatcher', () => {
  it('handles parenthetical optional words like (U.S.) Constitution and (Thomas) Jefferson', () => {
    expect(matchOralAnswer('Constitution', getQ(2)).matched).toBe(true);
    expect(matchOralAnswer('the U.S. Constitution', getQ(2)).matched).toBe(true);
    expect(matchOralAnswer('Jefferson', getQ(78)).matched).toBe(true);
    expect(matchOralAnswer('Thomas Jefferson', getQ(78)).matched).toBe(true);
    expect(matchOralAnswer('George Washington', getQ(78)).matched).toBe(false);
  });

  it('handles number/word equivalence (27 vs twenty-seven, 100 vs one hundred)', () => {
    expect(matchOralAnswer('27', getQ(7)).matched).toBe(true);
    expect(matchOralAnswer('twenty seven', getQ(7)).matched).toBe(true);
    expect(matchOralAnswer('100', getQ(21)).matched).toBe(true);
    expect(matchOralAnswer('one hundred', getQ(21)).matched).toBe(true);
    expect(matchOralAnswer('50', getQ(21)).matched).toBe(false);
  });

  it('enforces multi-answer requiredCount on Q10 and Q81', () => {
    const q10 = getQ(10);
    expect(matchOralAnswer('equality', q10).matched).toBe(false);
    expect(matchOralAnswer('equality and liberty', q10).matched).toBe(true);

    const q81 = getQ(81);
    expect(matchOralAnswer('New York, Virginia, Georgia', q81).matched).toBe(false);
    expect(
      matchOralAnswer('New York, New Jersey, Virginia, Georgia, Delaware', q81).matched
    ).toBe(true);
  });

  it('matches Secretary of Defense alias for Q48', () => {
    const q48 = getQ(48);
    expect(matchOralAnswer('Secretary of Defense and Secretary of State', q48).matched).toBe(true);
  });

  it('resolves and matches NY, CA, and DC dynamic answers properly', () => {
    expect(matchOralAnswer('Albany', getQ(62, 'NY')).matched).toBe(true);
    expect(matchOralAnswer('Kathy Hochul', getQ(61, 'NY')).matched).toBe(true);
    expect(matchOralAnswer('Schumer', getQ(23, 'NY')).matched).toBe(true);
    expect(matchOralAnswer('Charles Schumer', getQ(23, 'NY')).matched).toBe(true);

    expect(matchOralAnswer('Sacramento', getQ(62, 'CA')).matched).toBe(true);
    expect(matchOralAnswer('Gavin Newsom', getQ(61, 'CA')).matched).toBe(true);
    expect(matchOralAnswer('no senators', getQ(23, 'DC')).matched).toBe(true);
    expect(matchOralAnswer('D.C. does not have a governor', getQ(61, 'DC')).matched).toBe(true);
  });

  it('defaults Q29 to Grace Meng for NY, allows overrides, isolates other states, and builds spoiler-free quiz choices', () => {
    const q29NY = getQ(29, 'NY');
    expect(q29NY.resolvedAnswersEn).toEqual(['Grace Meng']);
    expect(q29NY.isCustomOverridden).toBe(false);
    expect(matchOralAnswer('Grace Meng', q29NY).matched).toBe(true);
    expect(matchOralAnswer('Meng', q29NY).matched).toBe(true);
    expect(matchOralAnswer('Nancy Pelosi', q29NY).matched).toBe(false);

    const q29Custom = getQ(29, 'NY', 'Alexandria Ocasio-Cortez');
    expect(q29Custom.resolvedAnswersEn).toEqual(['Alexandria Ocasio-Cortez']);
    expect(q29Custom.isCustomOverridden).toBe(true);
    expect(matchOralAnswer('Alexandria Ocasio-Cortez', q29Custom).matched).toBe(true);
    expect(matchOralAnswer('Ocasio-Cortez', q29Custom).matched).toBe(true);

    const q29CA = getQ(29, 'CA');
    expect(q29CA.acceptedMatchStrings).toEqual([]);
    expect(q29CA.isCustomOverridden).toBe(false);

    const choices = buildQuizChoices(q29NY, 'NY');
    expect(choices).toHaveLength(4);
    expect(new Set(choices.map((c) => c.en)).size).toBe(4);
    const correct = choices.filter((c) => c.isCorrect);
    expect(correct).toHaveLength(1);
    expect(correct[0].en).toBe('Grace Meng');
    expect(choices.every((c) => c.zh === c.en)).toBe(true);
  });
});
