import { describe, expect, it } from 'vitest';
import civicsRaw from '../data/civics2025.json';
import officialsRaw from '../data/officials.json';
import englishRaw from '../data/englishTest.json';
import type { CivicsQuestion, EnglishTestDataset, OfficialsDataset } from '../types/civics';

const civics = civicsRaw as CivicsQuestion[];
const officials = officialsRaw as OfficialsDataset;
const english = englishRaw as EnglishTestDataset;

const EXPECTED_6520_IDS = [2, 7, 12, 20, 30, 36, 38, 39, 44, 52, 61, 66, 74, 78, 86, 94, 113, 115, 121, 126];
const EXPECTED_DYNAMIC_IDS = [23, 29, 30, 38, 39, 57, 61, 62];
const EXPECTED_MULTI_COUNTS: Record<number, number> = {
  10: 2,
  48: 2,
  65: 3,
  67: 2,
  69: 2,
  81: 5,
  126: 3,
};

describe('Official 2025 USCIS dataset integrity', () => {
  it('contains exactly 128 sequential questions (1–128)', () => {
    expect(civics).toHaveLength(128);
    expect(civics.map((q) => q.id)).toEqual(Array.from({ length: 128 }, (_, i) => i + 1));
  });

  it('marks the exact 20 official 65/20 starred questions', () => {
    const starred = civics.filter((q) => q.is6520).map((q) => q.id);
    expect(starred).toEqual(EXPECTED_6520_IDS);
  });

  it('tags the exact 8 dynamic official/state questions', () => {
    const dynamicIds = civics.filter((q) => Boolean(q.dynamicType)).map((q) => q.id);
    expect(dynamicIds).toEqual(EXPECTED_DYNAMIC_IDS);
  });

  it('sets accurate requiredCount for multi-answer questions', () => {
    for (const q of civics) {
      const expected = EXPECTED_MULTI_COUNTS[q.id] ?? 1;
      expect(q.requiredCount).toBe(expected);
    }
  });

  it('has complete EN/ZH translations and matching answer array lengths', () => {
    for (const q of civics) {
      expect(q.questionEn.trim().length).toBeGreaterThan(5);
      expect(q.questionZh.trim().length).toBeGreaterThan(2);
      expect(q.answersEn.length).toBeGreaterThanOrEqual(1);
      expect(q.answersZh.length).toBe(q.answersEn.length);
      for (let i = 0; i < q.answersEn.length; i++) {
        expect(q.answersEn[i].trim().length).toBeGreaterThan(0);
        expect(q.answersZh[i].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('provides 3 non-overlapping distractors for every static question', () => {
    const staticQs = civics.filter((q) => !q.dynamicType);
    for (const q of staticQs) {
      expect(q.distractorsEn).toHaveLength(3);
      expect(q.distractorsZh).toHaveLength(3);
      const answersLower = new Set(q.answersEn.map((a) => a.toLowerCase().trim()));
      for (const d of q.distractorsEn!) {
        expect(d.trim().length).toBeGreaterThan(0);
        expect(answersLower.has(d.toLowerCase().trim())).toBe(false);
      }
    }
  });

  it('preserves 2025-specific official updates (Q48, Q68, Q126)', () => {
    const q48 = civics.find((q) => q.id === 48)!;
    const q68 = civics.find((q) => q.id === 68)!;
    const q126 = civics.find((q) => q.id === 126)!;
    expect(q48.answersEn).toContain('Secretary of War (Defense)');
    expect(q68.answersEn[0]).toContain('14th Amendment');
    expect(q126.answersEn).toContain('Juneteenth');
  });
});

describe('Officials dataset (2026-12-29, default NY)', () => {
  it('defaults to NY with verified Albany, Kathy Hochul, and senators', () => {
    expect(officials.defaultJurisdictionCode).toBe('NY');
    expect(officials.lastUpdated).toBe('2026-12-29');
    const ny = officials.jurisdictions.find((j) => j.code === 'NY')!;
    expect(ny.capitalEn).toBe('Albany');
    expect(ny.governor).toBe('Kathy Hochul');
    expect(ny.senators).toEqual(['Chuck Schumer', 'Kirsten Gillibrand']);
    expect(ny.defaultRepresentative).toBe('Grace Meng');
  });

  it('contains all 56 jurisdictions (50 states + DC + 5 territories)', () => {
    expect(officials.jurisdictions).toHaveLength(56);
    expect(officials.jurisdictions.filter((j) => j.type === 'state')).toHaveLength(50);
    expect(officials.jurisdictions.filter((j) => j.type === 'district')).toHaveLength(1);
    expect(officials.jurisdictions.filter((j) => j.type === 'territory')).toHaveLength(5);
    const allStatesHaveTwoSenators = officials.jurisdictions
      .filter((j) => j.type === 'state')
      .every((j) => j.senators.length === 2 && Boolean(j.capitalEn) && Boolean(j.governor));
    expect(allStatesHaveTwoSenators).toBe(true);
  });

  it('reflects late-2026 verified updates (AK, NJ, VA governors & OH, OK, SC senators)', () => {
    const byCode = (c: string) => officials.jurisdictions.find((j) => j.code === c)!;
    expect(byCode('AK').governor).toBe('Jonathan Kreiss-Tomkins');
    expect(byCode('NJ').governor).toBe('Mikie Sherrill');
    expect(byCode('VA').governor).toBe('Abigail Spanberger');
    expect(byCode('OH').senators).toContain('Sherrod Brown');
    expect(byCode('OK').senators).toContain('Kevin Hern');
    expect(byCode('SC').senators).toContain('Darline Graham');
  });
});

describe('English Reading & Writing dataset', () => {
  it('contains 8 reading vocab categories, 8 writing vocab categories, and 30+ practice sentences each', () => {
    expect(english.readingVocabulary).toHaveLength(8);
    expect(english.writingVocabulary).toHaveLength(8);
    expect(english.readingSentences.length).toBeGreaterThanOrEqual(30);
    expect(english.writingSentences.length).toBeGreaterThanOrEqual(30);
  });
});
