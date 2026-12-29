import type { SectionId, SubcategoryId } from '../types/civics';

export const SECTION_LABELS: Record<SectionId, { en: string; zh: string }> = {
  AMERICAN_GOVERNMENT: {
    en: 'American Government',
    zh: '美國政府',
  },
  AMERICAN_HISTORY: {
    en: 'American History',
    zh: '美國歷史',
  },
  SYMBOLS_AND_HOLIDAYS: {
    en: 'Symbols and Holidays',
    zh: '象徵與節日',
  },
};

export const SUBCATEGORY_LABELS: Record<SubcategoryId, { section: SectionId; en: string; zh: string }> = {
  PRINCIPLES_OF_AMERICAN_GOVERNMENT: {
    section: 'AMERICAN_GOVERNMENT',
    en: 'A: Principles of American Government',
    zh: 'A：美國政府原則',
  },
  SYSTEM_OF_GOVERNMENT: {
    section: 'AMERICAN_GOVERNMENT',
    en: 'B: System of Government',
    zh: 'B：政府制度',
  },
  RIGHTS_AND_RESPONSIBILITIES: {
    section: 'AMERICAN_GOVERNMENT',
    en: 'C: Rights and Responsibilities',
    zh: 'C：權利與義務',
  },
  COLONIAL_PERIOD_AND_INDEPENDENCE: {
    section: 'AMERICAN_HISTORY',
    en: 'A: Colonial Period and Independence',
    zh: 'A：殖民時期與獨立',
  },
  '1800S': {
    section: 'AMERICAN_HISTORY',
    en: 'B: 1800s',
    zh: 'B：1800 年代',
  },
  RECENT_AMERICAN_HISTORY: {
    section: 'AMERICAN_HISTORY',
    en: 'C: Recent American History',
    zh: 'C：近代美國歷史與其他重要資訊',
  },
  SYMBOLS: {
    section: 'SYMBOLS_AND_HOLIDAYS',
    en: 'A: Symbols',
    zh: 'A：國家象徵',
  },
  HOLIDAYS: {
    section: 'SYMBOLS_AND_HOLIDAYS',
    en: 'B: Holidays',
    zh: 'B：國定假日',
  },
};

export const SECTION_ORDER: SectionId[] = [
  'AMERICAN_GOVERNMENT',
  'AMERICAN_HISTORY',
  'SYMBOLS_AND_HOLIDAYS',
];

export const SUBCATEGORY_ORDER: SubcategoryId[] = [
  'PRINCIPLES_OF_AMERICAN_GOVERNMENT',
  'SYSTEM_OF_GOVERNMENT',
  'RIGHTS_AND_RESPONSIBILITIES',
  'COLONIAL_PERIOD_AND_INDEPENDENCE',
  '1800S',
  'RECENT_AMERICAN_HISTORY',
  'SYMBOLS',
  'HOLIDAYS',
];
