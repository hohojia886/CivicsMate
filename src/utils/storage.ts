import type { AppState, ColorSchemePref, MasteryLevel, UserSettings } from '../types/civics';

export const STORAGE_KEY = 'civicsmate:state:v1';
export const COLOR_SCHEME_KEY = 'civicsmate:color-scheme';

export function createDefaultSettings(): UserSettings {
  return {
    jurisdictionCode: 'NY',
    representativeName: '',
    officialOverrides: {},
    uiLang: 'zh-Hant',
    showChineseTranslation: true,
    realisticEnglishOnly: false,
    speechRate: 1,
    voiceURI: '',
    autoSpeakInExam: true,
    colorScheme: 'system',
  };
}

export function createDefaultState(): AppState {
  return {
    version: 1,
    settings: createDefaultSettings(),
    mastery: {},
    bookmarks: [],
    mistakes: [],
    examHistory: [],
    englishProgress: {
      readingPassed: 0,
      writingPassed: 0,
      masteredVocab: [],
    },
  };
}

export function applyColorSchemeToDocument(pref: ColorSchemePref): void {
  if (typeof document !== 'undefined') {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
      meta.content = pref === 'light' || pref === 'dark' ? pref : 'light dark';
    }
  }
  try {
    if (pref === 'system') {
      localStorage.removeItem(COLOR_SCHEME_KEY);
    } else {
      localStorage.setItem(COLOR_SCHEME_KEY, pref);
    }
  } catch {
    // Ignore storage errors (e.g., private browsing restrictions)
  }
}

function isValidMastery(v: unknown): v is MasteryLevel {
  return v === 'unseen' || v === 'learning' || v === 'mastered';
}

export function sanitizeState(input: unknown): AppState | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  if (obj.version !== 1) return null;

  const base = createDefaultState();

  if (obj.settings && typeof obj.settings === 'object') {
    const s = obj.settings as Record<string, unknown>;
    if (typeof s.jurisdictionCode === 'string' && s.jurisdictionCode.trim().length > 0) {
      base.settings.jurisdictionCode = s.jurisdictionCode.trim().toUpperCase();
    }
    if (typeof s.representativeName === 'string') {
      base.settings.representativeName = s.representativeName;
    }
    if (s.officialOverrides && typeof s.officialOverrides === 'object') {
      const ov = s.officialOverrides as Record<string, unknown>;
      base.settings.officialOverrides = {
        president: typeof ov.president === 'string' ? ov.president : undefined,
        vicePresident: typeof ov.vicePresident === 'string' ? ov.vicePresident : undefined,
        houseSpeaker: typeof ov.houseSpeaker === 'string' ? ov.houseSpeaker : undefined,
        chiefJustice: typeof ov.chiefJustice === 'string' ? ov.chiefJustice : undefined,
        stateGovernor: typeof ov.stateGovernor === 'string' ? ov.stateGovernor : undefined,
        stateSenators: typeof ov.stateSenators === 'string' ? ov.stateSenators : undefined,
      };
    }
    if (s.uiLang === 'zh-Hant' || s.uiLang === 'en') {
      base.settings.uiLang = s.uiLang;
    }
    if (typeof s.showChineseTranslation === 'boolean') {
      base.settings.showChineseTranslation = s.showChineseTranslation;
    }
    if (typeof s.realisticEnglishOnly === 'boolean') {
      base.settings.realisticEnglishOnly = s.realisticEnglishOnly;
    }
    if (s.speechRate === 0.75 || s.speechRate === 1 || s.speechRate === 1.15) {
      base.settings.speechRate = s.speechRate;
    }
    if (typeof s.voiceURI === 'string') {
      base.settings.voiceURI = s.voiceURI;
    }
    if (typeof s.autoSpeakInExam === 'boolean') {
      base.settings.autoSpeakInExam = s.autoSpeakInExam;
    }
    if (s.colorScheme === 'system' || s.colorScheme === 'light' || s.colorScheme === 'dark') {
      base.settings.colorScheme = s.colorScheme;
    }
  } else {
    return null;
  }

  if (obj.mastery && typeof obj.mastery === 'object') {
    for (const [k, v] of Object.entries(obj.mastery as Record<string, unknown>)) {
      const id = Number(k);
      if (Number.isInteger(id) && id >= 1 && id <= 128 && isValidMastery(v)) {
        base.mastery[id] = v;
      }
    }
  }

  if (Array.isArray(obj.bookmarks)) {
    base.bookmarks = Array.from(
      new Set(obj.bookmarks.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 128))
    );
  }

  if (Array.isArray(obj.mistakes)) {
    base.mistakes = Array.from(
      new Set(obj.mistakes.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 128))
    );
  }

  if (Array.isArray(obj.examHistory)) {
    base.examHistory = obj.examHistory
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .filter(
        (r) =>
          typeof r.id === 'string' &&
          typeof r.date === 'string' &&
          (r.mode === 'standard2025' || r.mode === 'special6520') &&
          typeof r.passed === 'boolean' &&
          typeof r.correctCount === 'number' &&
          typeof r.incorrectCount === 'number' &&
          typeof r.totalAsked === 'number'
      )
      .slice(0, 100)
      .map((r) => ({
        id: r.id as string,
        date: r.date as string,
        mode: r.mode as 'standard2025' | 'special6520',
        passed: r.passed as boolean,
        correctCount: r.correctCount as number,
        incorrectCount: r.incorrectCount as number,
        totalAsked: r.totalAsked as number,
        jurisdictionCode: typeof r.jurisdictionCode === 'string' ? r.jurisdictionCode : 'NY',
        responses: Array.isArray(r.responses) ? (r.responses as AppState['examHistory'][number]['responses']) : [],
      }));
  }

  if (obj.englishProgress && typeof obj.englishProgress === 'object') {
    const ep = obj.englishProgress as Record<string, unknown>;
    base.englishProgress = {
      readingPassed: typeof ep.readingPassed === 'number' && ep.readingPassed >= 0 ? ep.readingPassed : 0,
      writingPassed: typeof ep.writingPassed === 'number' && ep.writingPassed >= 0 ? ep.writingPassed : 0,
      masteredVocab: Array.isArray(ep.masteredVocab)
        ? ep.masteredVocab.filter((w): w is string => typeof w === 'string')
        : [],
    };
  }

  return base;
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed) ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or privacy errors gracefully
  }
}

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'CivicsMate',
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2
  );
}

export type BackupParseResult =
  | { ok: true; state: AppState }
  | { ok: false; errorEn: string; errorZh: string };

export function parseAndValidateBackupJson(raw: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      errorEn: 'The file is not valid JSON.',
      errorZh: '檔案不是有效的 JSON 格式。',
    };
  }
  const sanitized = sanitizeState(parsed);
  if (!sanitized) {
    return {
      ok: false,
      errorEn: 'Invalid or unsupported CivicsMate backup schema.',
      errorZh: '備份檔案結構無效或版本不相容，請確認是否為 CivicsMate 匯出的 JSON。',
    };
  }
  return { ok: true, state: sanitized };
}
