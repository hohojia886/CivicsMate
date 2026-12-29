import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import civicsRaw from '../data/civics2025.json';
import type {
  AppState,
  CivicsQuestion,
  ColorSchemePref,
  ExamRecord,
  Jurisdiction,
  MasteryLevel,
  OfficialOverrides,
  ResolvedQuestion,
  RouteId,
  UserSettings,
} from '../types/civics';
import { getJurisdiction, resolveQuestion } from '../utils/resolveQuestion';
import {
  COLOR_SCHEME_KEY,
  applyColorSchemeToDocument,
  createDefaultState,
  loadState,
  saveState,
} from '../utils/storage';

export const civicsQuestions = civicsRaw as CivicsQuestion[];

function parseHashRoute(): RouteId {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (hash === 'study' || hash === 'bank' || hash === 'flashcards') return 'study';
  if (hash === 'exam' || hash === 'quiz' || hash === 'mock-exam') return 'exam';
  if (hash === 'english') return 'english';
  if (hash === 'settings') return 'settings';
  return 'home';
}

export interface StudyRoutePreset {
  view?: 'list' | 'flashcards';
  filter?: string;
}

export interface AppContextValue {
  state: AppState;
  route: RouteId;
  navigate: (route: RouteId, preset?: StudyRoutePreset) => void;
  studyPreset: StudyRoutePreset | null;
  clearStudyPreset: () => void;
  resolvedQuestions: ResolvedQuestion[];
  activeJurisdiction: Jurisdiction;
  showZh: boolean;
  isUiZh: boolean;
  announcement: string;
  announce: (msg: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  updateOfficialOverrides: (patch: Partial<OfficialOverrides>) => void;
  resetOfficialOverrides: () => void;
  setMastery: (id: number, level: MasteryLevel) => void;
  toggleBookmark: (id: number) => void;
  addMistakes: (ids: number[]) => void;
  removeMistake: (id: number) => void;
  recordExam: (record: ExamRecord) => void;
  incrementEnglishPassed: (kind: 'reading' | 'writing') => void;
  toggleMasteredVocab: (vocabKey: string) => void;
  replaceState: (next: AppState) => void;
  resetAllProgress: () => void;
  toggleQuickTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [route, setRoute] = useState<RouteId>(() => parseHashRoute());
  const [studyPreset, setStudyPreset] = useState<StudyRoutePreset | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Persist state to client-side localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply color scheme to <meta name="color-scheme">
  useEffect(() => {
    applyColorSchemeToDocument(state.settings.colorScheme);
  }, [state.settings.colorScheme]);

  // Sync <html lang="..."> with UI language
  useEffect(() => {
    document.documentElement.lang = state.settings.realisticEnglishOnly
      ? 'en'
      : state.settings.uiLang;
  }, [state.settings.uiLang, state.settings.realisticEnglishOnly]);

  // Sync document title per route
  useEffect(() => {
    const isEn = state.settings.realisticEnglishOnly || state.settings.uiLang === 'en';
    const titles: Record<RouteId, string> = {
      home: isEn ? 'Overview | CivicsMate' : '總覽 | CivicsMate 美國公民考試備考',
      study: isEn ? 'Study Mode | CivicsMate' : '學習模式 | CivicsMate',
      exam: isEn ? 'Exam Mode | CivicsMate' : '考試模式 | CivicsMate',
      english: isEn ? 'English Reading & Writing | CivicsMate' : '英文讀寫 | CivicsMate',
      settings: isEn ? 'Settings | CivicsMate' : '設定與備份 | CivicsMate',
    };
    document.title = titles[route];
  }, [route, state.settings.uiLang, state.settings.realisticEnglishOnly]);

  // Listen for hash navigation
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Multi-tab color-scheme sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === COLOR_SCHEME_KEY) {
        const next: ColorSchemePref =
          e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, colorScheme: next },
        }));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const announce = useCallback((msg: string) => {
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(msg), 20);
  }, []);

  const navigate = useCallback((nextRoute: RouteId, preset?: StudyRoutePreset) => {
    if (preset) setStudyPreset(preset);
    const targetHash = nextRoute === 'home' ? '#/' : `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const clearStudyPreset = useCallback(() => setStudyPreset(null), []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const updateOfficialOverrides = useCallback((patch: Partial<OfficialOverrides>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        officialOverrides: { ...prev.settings.officialOverrides, ...patch },
      },
    }));
  }, []);

  const resetOfficialOverrides = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        officialOverrides: {},
      },
    }));
  }, []);

  const setMastery = useCallback((id: number, level: MasteryLevel) => {
    setState((prev) => ({
      ...prev,
      mastery: { ...prev.mastery, [id]: level },
    }));
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(id);
      return {
        ...prev,
        bookmarks: exists ? prev.bookmarks.filter((b) => b !== id) : [...prev.bookmarks, id],
      };
    });
  }, []);

  const addMistakes = useCallback((ids: number[]) => {
    if (ids.length === 0) return;
    setState((prev) => ({
      ...prev,
      mistakes: Array.from(new Set([...prev.mistakes, ...ids])),
    }));
  }, []);

  const removeMistake = useCallback((id: number) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m !== id),
    }));
  }, []);

  const recordExam = useCallback((record: ExamRecord) => {
    setState((prev) => {
      const missedIds = record.responses.filter((r) => !r.isCorrect).map((r) => r.questionId);
      const nextMastery = { ...prev.mastery };
      for (const r of record.responses) {
        if (r.isCorrect && nextMastery[r.questionId] !== 'mastered') {
          nextMastery[r.questionId] = 'mastered';
        } else if (!r.isCorrect) {
          nextMastery[r.questionId] = 'learning';
        }
      }
      return {
        ...prev,
        mastery: nextMastery,
        mistakes: Array.from(new Set([...prev.mistakes, ...missedIds])),
        examHistory: [record, ...prev.examHistory].slice(0, 50),
      };
    });
  }, []);

  const incrementEnglishPassed = useCallback((kind: 'reading' | 'writing') => {
    setState((prev) => ({
      ...prev,
      englishProgress: {
        ...prev.englishProgress,
        readingPassed: kind === 'reading' ? prev.englishProgress.readingPassed + 1 : prev.englishProgress.readingPassed,
        writingPassed: kind === 'writing' ? prev.englishProgress.writingPassed + 1 : prev.englishProgress.writingPassed,
      },
    }));
  }, []);

  const toggleMasteredVocab = useCallback((vocabKey: string) => {
    setState((prev) => {
      const exists = prev.englishProgress.masteredVocab.includes(vocabKey);
      const masteredVocab = exists
        ? prev.englishProgress.masteredVocab.filter((k) => k !== vocabKey)
        : [...prev.englishProgress.masteredVocab, vocabKey];
      return {
        ...prev,
        englishProgress: { ...prev.englishProgress, masteredVocab },
      };
    });
  }, []);

  const replaceState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => {
      const fresh = createDefaultState();
      return {
        ...fresh,
        settings: prev.settings, // preserve language, state, and theme preferences
      };
    });
  }, []);

  // Two-state chrome toggle following Modern Web Guidance:
  // stores opposite literal override when diverging from OS; removes entry when reverting to OS match.
  const toggleQuickTheme = useCallback(() => {
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const osScheme: 'light' | 'dark' = prefersDark ? 'dark' : 'light';
    setState((prev) => {
      const rendered: 'light' | 'dark' =
        prev.settings.colorScheme === 'system' ? osScheme : prev.settings.colorScheme;
      const target: 'light' | 'dark' = rendered === 'dark' ? 'light' : 'dark';
      const nextPref: ColorSchemePref = target === osScheme ? 'system' : target;
      return {
        ...prev,
        settings: { ...prev.settings, colorScheme: nextPref },
      };
    });
  }, []);

  const activeJurisdiction = useMemo(
    () => getJurisdiction(state.settings.jurisdictionCode),
    [state.settings.jurisdictionCode]
  );

  const resolvedQuestions = useMemo(
    () => civicsQuestions.map((q) => resolveQuestion(q, state.settings)),
    [state.settings]
  );

  const showZh = state.settings.showChineseTranslation && !state.settings.realisticEnglishOnly;
  const isUiZh = state.settings.uiLang === 'zh-Hant' && !state.settings.realisticEnglishOnly;

  const value: AppContextValue = useMemo(
    () => ({
      state,
      route,
      navigate,
      studyPreset,
      clearStudyPreset,
      resolvedQuestions,
      activeJurisdiction,
      showZh,
      isUiZh,
      announcement,
      announce,
      updateSettings,
      updateOfficialOverrides,
      resetOfficialOverrides,
      setMastery,
      toggleBookmark,
      addMistakes,
      removeMistake,
      recordExam,
      incrementEnglishPassed,
      toggleMasteredVocab,
      replaceState,
      resetAllProgress,
      toggleQuickTheme,
    }),
    [
      state,
      route,
      navigate,
      studyPreset,
      clearStudyPreset,
      resolvedQuestions,
      activeJurisdiction,
      showZh,
      isUiZh,
      announcement,
      announce,
      updateSettings,
      updateOfficialOverrides,
      resetOfficialOverrides,
      setMastery,
      toggleBookmark,
      addMistakes,
      removeMistake,
      recordExam,
      incrementEnglishPassed,
      toggleMasteredVocab,
      replaceState,
      resetAllProgress,
      toggleQuickTheme,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
