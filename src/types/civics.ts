export type SectionId =
  | 'AMERICAN_GOVERNMENT'
  | 'AMERICAN_HISTORY'
  | 'SYMBOLS_AND_HOLIDAYS';

export type SubcategoryId =
  | 'PRINCIPLES_OF_AMERICAN_GOVERNMENT'
  | 'SYSTEM_OF_GOVERNMENT'
  | 'RIGHTS_AND_RESPONSIBILITIES'
  | 'COLONIAL_PERIOD_AND_INDEPENDENCE'
  | '1800S'
  | 'RECENT_AMERICAN_HISTORY'
  | 'SYMBOLS'
  | 'HOLIDAYS';

export type DynamicType =
  | 'state_senators'
  | 'us_representative'
  | 'house_speaker'
  | 'president'
  | 'vice_president'
  | 'chief_justice'
  | 'state_governor'
  | 'state_capital';

export interface CivicsQuestion {
  id: number;
  section: SectionId;
  subcategory: SubcategoryId;
  questionEn: string;
  questionZh: string;
  answersEn: string[];
  answersZh: string[];
  requiredCount: number;
  is6520: boolean;
  dynamicType?: DynamicType;
  noteEn?: string;
  noteZh?: string;
  distractorsEn?: [string, string, string];
  distractorsZh?: [string, string, string];
}

export interface ResolvedQuestion extends CivicsQuestion {
  resolvedAnswersEn: string[];
  resolvedAnswersZh: string[];
  acceptedMatchStrings: string[];
  resolvedNoteEn?: string;
  resolvedNoteZh?: string;
  isCustomOverridden: boolean;
  officialLookupUrl?: string;
  dynamicLabelEn?: string;
  dynamicLabelZh?: string;
}

export interface FederalOfficial {
  primary: string;
  accepted: string[];
  zh: string;
}

export type JurisdictionType = 'state' | 'district' | 'territory';

export interface Jurisdiction {
  code: string;
  nameEn: string;
  nameZh: string;
  type: JurisdictionType;
  capitalEn: string | null;
  capitalZh: string | null;
  governor: string | null;
  governorNoteEn?: string;
  governorNoteZh?: string;
  senators: string[];
  defaultRepresentative?: string;
}

export interface OfficialsDataset {
  lastUpdated: string;
  defaultJurisdictionCode: string;
  transitionNoticeEn: string;
  transitionNoticeZh: string;
  officialLinks: {
    testUpdates: string;
    senate: string;
    house: string;
    governors: string;
  };
  federal: {
    president: FederalOfficial;
    vicePresident: FederalOfficial;
    houseSpeaker: FederalOfficial;
    chiefJustice: FederalOfficial;
  };
  jurisdictions: Jurisdiction[];
}

export interface VocabItem {
  word: string;
  zh: string;
}

export interface VocabCategory {
  id: string;
  titleEn: string;
  titleZh: string;
  words: VocabItem[];
}

export interface ReadingSentence {
  id: number;
  en: string;
  zh: string;
  category: string;
}

export interface WritingSentence {
  id: number;
  en: string;
  zh: string;
  category: string;
  acceptedVariants?: string[];
}

export interface EnglishTestDataset {
  readingVocabulary: VocabCategory[];
  writingVocabulary: VocabCategory[];
  readingSentences: ReadingSentence[];
  writingSentences: WritingSentence[];
}

export type MasteryLevel = 'unseen' | 'learning' | 'mastered';
export type UiLanguage = 'zh-Hant' | 'en';
export type ColorSchemePref = 'system' | 'light' | 'dark';
export type ExamMode = 'standard2025' | 'special6520';

export interface OfficialOverrides {
  president?: string;
  vicePresident?: string;
  houseSpeaker?: string;
  chiefJustice?: string;
  stateGovernor?: string;
  stateSenators?: string;
}

export interface UserSettings {
  jurisdictionCode: string;
  representativeName: string;
  officialOverrides: OfficialOverrides;
  uiLang: UiLanguage;
  showChineseTranslation: boolean;
  realisticEnglishOnly: boolean;
  speechRate: 0.75 | 1 | 1.15;
  voiceURI: string;
  autoSpeakInExam: boolean;
  colorScheme: ColorSchemePref;
}

export interface ExamResponseRecord {
  questionId: number;
  userAnswer: string;
  isCorrect: boolean;
  method: 'speech' | 'text' | 'self';
  autoMatched?: boolean;
}

export interface ExamRecord {
  id: string;
  date: string;
  mode: ExamMode;
  passed: boolean;
  correctCount: number;
  incorrectCount: number;
  totalAsked: number;
  jurisdictionCode: string;
  responses: ExamResponseRecord[];
}

export interface EnglishProgress {
  readingPassed: number;
  writingPassed: number;
  masteredVocab: string[];
}

export interface AppState {
  version: 1;
  settings: UserSettings;
  mastery: Record<number, MasteryLevel>;
  bookmarks: number[];
  mistakes: number[];
  examHistory: ExamRecord[];
  englishProgress: EnglishProgress;
}

export interface DiffToken {
  word: string;
  expected?: string;
  status: 'correct' | 'missing' | 'extra' | 'typo';
}

export type RouteId = 'home' | 'study' | 'exam' | 'english' | 'settings';
