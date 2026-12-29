import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  List,
  RotateCcw,
  Search,
  Shuffle,
  Star,
  Volume2,
} from 'lucide-react';
import { SpeedSelector, TtsButton } from '../components/AudioControls';
import { DynamicOfficialBadge } from '../components/DynamicOfficialBadge';
import { useApp } from '../context/AppContext';
import type { MasteryLevel, ResolvedQuestion, SectionId, SubcategoryId } from '../types/civics';
import { isImeEnter } from '../utils/ime';
import { SECTION_LABELS, SECTION_ORDER, SUBCATEGORY_LABELS, SUBCATEGORY_ORDER } from '../utils/labels';
import { speakText } from '../utils/speech';

type StudyView = 'list' | 'flashcards';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function StudyPage() {
  const {
    state,
    resolvedQuestions,
    showZh,
    isUiZh,
    studyPreset,
    clearStudyPreset,
    setMastery,
    toggleBookmark,
    removeMistake,
    announce,
  } = useApp();

  const [view, setView] = useState<StudyView>(() => studyPreset?.view ?? 'list');
  const [filter, setFilter] = useState<string>(() => studyPreset?.filter ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(true); // Study mode defaults to showing answers directly!
  const [alwaysShowAnswer, setAlwaysShowAnswer] = useState(true);
  const [shuffledOrder, setShuffledOrder] = useState<number[] | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (studyPreset) {
      if (studyPreset.view) setView(studyPreset.view);
      if (studyPreset.filter) setFilter(studyPreset.filter);
      setCardIndex(0);
      clearStudyPreset();
    }
  }, [studyPreset, clearStudyPreset]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return resolvedQuestions.filter((q) => {
      if (filter === '6520' && !q.is6520) return false;
      if (filter === 'bookmarks' && !state.bookmarks.includes(q.id)) return false;
      if (filter === 'mistakes' && !state.mistakes.includes(q.id)) return false;
      if (filter === 'unmastered' && state.mastery[q.id] === 'mastered') return false;
      if (filter.startsWith('sec:') && q.section !== (filter.slice(4) as SectionId)) return false;
      if (filter.startsWith('sub:') && q.subcategory !== (filter.slice(4) as SubcategoryId)) return false;

      if (!qLower) return true;
      const haystack = [
        String(q.id),
        `q${q.id}`,
        q.questionEn,
        q.questionZh,
        ...q.resolvedAnswersEn,
        ...q.resolvedAnswersZh,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(qLower);
    });
  }, [resolvedQuestions, filter, searchQuery, state.bookmarks, state.mistakes, state.mastery]);

  // Reset card index when filter changes
  useEffect(() => {
    setCardIndex(0);
    setShuffledOrder(null);
  }, [filter, searchQuery]);

  const orderedDeck: ResolvedQuestion[] = useMemo(() => {
    if (!shuffledOrder) return filteredQuestions;
    const map = new Map(filteredQuestions.map((q) => [q.id, q]));
    return shuffledOrder.map((id) => map.get(id)).filter((q): q is ResolvedQuestion => Boolean(q));
  }, [filteredQuestions, shuffledOrder]);

  const currentCard = orderedDeck[Math.min(cardIndex, Math.max(0, orderedDeck.length - 1))] ?? null;

  useEffect(() => {
    if (alwaysShowAnswer) setRevealed(true);
    else setRevealed(false);
  }, [cardIndex, alwaysShowAnswer]);

  // Keyboard shortcuts for flashcards on desktop
  useEffect(() => {
    if (view !== 'flashcards' || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space' && !alwaysShowAnswer) {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCardIndex((i) => (orderedDeck.length > 0 ? (i + 1) % orderedDeck.length : 0));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCardIndex((i) => (orderedDeck.length > 0 ? (i - 1 + orderedDeck.length) % orderedDeck.length : 0));
      } else if (e.key.toLowerCase() === 'r') {
        speakText(currentCard.questionEn, {
          rate: state.settings.speechRate,
          voiceURI: state.settings.voiceURI || undefined,
        });
      } else if (e.key === '1') {
        setMastery(currentCard.id, 'unseen');
      } else if (e.key === '2') {
        setMastery(currentCard.id, 'learning');
      } else if (e.key === '3') {
        setMastery(currentCard.id, 'mastered');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, currentCard, alwaysShowAnswer, orderedDeck.length, state.settings.speechRate, state.settings.voiceURI, setMastery]);

  const handleShuffle = () => {
    if (shuffledOrder) {
      setShuffledOrder(null);
      setCardIndex(0);
      announce(isUiZh ? '已恢復題號順序' : 'Restored question order');
    } else {
      setShuffledOrder(shuffleArray(filteredQuestions.map((q) => q.id)));
      setCardIndex(0);
      announce(isUiZh ? '已隨機洗牌' : 'Deck shuffled');
    }
  };

  const handleMark = (q: ResolvedQuestion, level: MasteryLevel) => {
    setMastery(q.id, level);
    if (level === 'mastered' && state.mistakes.includes(q.id)) {
      removeMistake(q.id);
    }
  };

  const filterButtons = [
    { id: 'all', label: isUiZh ? `全部 (${resolvedQuestions.length})` : `All (${resolvedQuestions.length})` },
    { id: '6520', label: isUiZh ? '★ 65/20 特別考題 (20)' : '★ 65/20 (20)' },
    { id: 'mistakes', label: isUiZh ? `錯題本 (${state.mistakes.length})` : `Mistakes (${state.mistakes.length})` },
    { id: 'bookmarks', label: isUiZh ? `書籤 (${state.bookmarks.length})` : `Bookmarks (${state.bookmarks.length})` },
    { id: 'unmastered', label: isUiZh ? '尚未掌握' : 'Unmastered' },
    ...SECTION_ORDER.map((s) => ({
      id: `sec:${s}`,
      label: isUiZh ? SECTION_LABELS[s].zh : SECTION_LABELS[s].en,
    })),
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="page-title m-0" style={{ color: 'var(--color-primary)' }}>
            {isUiZh ? '學習模式（直接顯示答案）' : 'Study Mode'}
          </h1>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh
              ? '所有官方英文答案與繁體中文翻譯皆預設展開，適合直接理解、聽讀與記憶。'
              : 'All official 2025 USCIS answers are displayed directly for reading, listening, and memorization.'}
          </p>
        </div>

        <div
          className="inline-flex rounded-xl p-1 self-start sm:self-auto"
          style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
          role="group"
          aria-label={isUiZh ? '學習檢視模式' : 'Study view mode'}
        >
          <button
            type="button"
            onClick={() => setView('list')}
            aria-pressed={view === 'list'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: view === 'list' ? 'var(--bg-surface)' : 'transparent',
              color: view === 'list' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: view === 'list' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '題庫直讀' : 'List View'}</span>
          </button>
          <button
            type="button"
            onClick={() => setView('flashcards')}
            aria-pressed={view === 'flashcards'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: view === 'flashcards' ? 'var(--bg-surface)' : 'transparent',
              color: view === 'flashcards' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: view === 'flashcards' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '字卡練習' : 'Flashcards'}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <section className="surface-card p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="study-search" className="visually-hidden">
              {isUiZh ? '搜尋題號、英文或中文關鍵字' : 'Search questions and answers'}
            </label>
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-secondary)' }}
              aria-hidden="true"
            />
            <input
              id="study-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (isImeEnter(e)) {
                  e.preventDefault();
                }
              }}
              placeholder={isUiZh ? '搜尋題號（如 38）、英文或中文關鍵字…' : 'Search Q#, English, or keyword…'}
              className="input-field w-full pl-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="subcat-select" className="visually-hidden">
              {isUiZh ? '依官方細分類篩選' : 'Filter by subcategory'}
            </label>
            <select
              id="subcat-select"
              value={filter.startsWith('sub:') ? filter : ''}
              onChange={(e) => setFilter(e.target.value || 'all')}
              className="input-field text-sm py-1.5"
            >
              <option value="">{isUiZh ? '官方 8 大細分類…' : '8 Subcategories…'}</option>
              {SUBCATEGORY_ORDER.map((sub) => (
                <option key={sub} value={`sub:${sub}`}>
                  {isUiZh ? SUBCATEGORY_LABELS[sub].zh : SUBCATEGORY_LABELS[sub].en}
                </option>
              ))}
            </select>
            <SpeedSelector />
          </div>
        </div>

        <div className="toolbar-row" role="group" aria-label={isUiZh ? '快速篩選' : 'Quick filters'}>
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(btn.id)}
                className="px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--color-primary)' : 'var(--bg-muted)',
                  color: active ? 'var(--color-primary-ink)' : 'var(--text-primary)',
                  border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          {isUiZh ? `符合條件：共 ${filteredQuestions.length} 題` : `${filteredQuestions.length} matching questions`}
        </div>
      </section>

      {/* Empty Filter State */}
      {filteredQuestions.length === 0 ? (
        <div className="surface-card p-8 text-center flex flex-col items-center gap-3">
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh ? '目前篩選條件下沒有題目。' : 'No questions match the current filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="btn-secondary px-4 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '顯示全部 128 題' : 'Show all 128 questions'}</span>
          </button>
        </div>
      ) : view === 'list' ? (
        /* Direct-Read Question Bank (Answers Shown Directly) */
        <ul className="flex flex-col gap-4 list-none m-0 p-0">
          {filteredQuestions.map((q) => {
            const mastery = state.mastery[q.id] ?? 'unseen';
            const bookmarked = state.bookmarks.includes(q.id);
            const inMistakes = state.mistakes.includes(q.id);
            const fullSpeech = `${q.questionEn} Answer: ${q.resolvedAnswersEn.slice(0, 3).join('; ')}`;

            return (
              <li key={q.id} className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-xs font-bold px-2.5 py-1 rounded-md tabular-nums"
                      style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-primary-ink)' }}
                    >
                      Q{q.id}
                    </span>
                    {q.is6520 && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-md"
                        style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}
                      >
                        <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                        65/20
                      </span>
                    )}
                    {q.requiredCount > 1 && (
                      <span
                        className="text-xs font-semibold px-2 py-1 rounded-md"
                        style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                      >
                        {isUiZh ? `需答 ${q.requiredCount} 項` : `Name ${q.requiredCount}`}
                      </span>
                    )}
                    {inMistakes && (
                      <span
                        className="text-xs font-semibold px-2 py-1 rounded-md"
                        style={{ backgroundColor: 'var(--color-crimson-soft)', color: 'var(--color-crimson)' }}
                      >
                        {isUiZh ? '錯題本' : 'Mistake'}
                      </span>
                    )}
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {isUiZh ? SUBCATEGORY_LABELS[q.subcategory].zh : SUBCATEGORY_LABELS[q.subcategory].en}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleBookmark(q.id)}
                    aria-pressed={bookmarked}
                    aria-label={bookmarked ? (isUiZh ? '取消收藏' : 'Remove bookmark') : (isUiZh ? '加入書籤' : 'Bookmark')}
                    className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs"
                    style={{
                      backgroundColor: bookmarked ? 'var(--color-warn-soft)' : 'var(--bg-surface)',
                      color: bookmarked ? 'var(--color-warn)' : 'var(--text-secondary)',
                    }}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
                    <span>{bookmarked ? (isUiZh ? '已收藏' : 'Saved') : (isUiZh ? '收藏' : 'Save')}</span>
                  </button>
                </div>

                {/* Question */}
                <div className="flex flex-col gap-1">
                  <h2 className="question-heading m-0" lang="en">
                    {q.questionEn}
                    {q.is6520 ? ' *' : ''}
                  </h2>
                  {showZh && (
                    <p className="text-sm sm:text-base m-0 font-medium" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                      {q.questionZh}
                    </p>
                  )}
                </div>

                {/* Dynamic Official Badge */}
                <DynamicOfficialBadge question={q} />

                {/* Direct Official Answers (Always Visible in Study Mode) */}
                <div
                  className="rounded-xl p-3.5 flex flex-col gap-2"
                  style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--color-pass)' }}>
                    {isUiZh ? '官方可接受答案' : 'Official Accepted Answers'}
                  </div>
                  <ul className="flex flex-col gap-1.5 list-disc pl-5 m-0 text-sm sm:text-base">
                    {q.resolvedAnswersEn.map((ansEn, idx) => (
                      <li key={idx} className="leading-snug">
                        <span className="font-semibold" lang="en">
                          {ansEn}
                        </span>
                        {showZh && q.resolvedAnswersZh[idx] && q.resolvedAnswersZh[idx] !== ansEn && (
                          <span className="block text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                            {q.resolvedAnswersZh[idx]}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {!q.dynamicType && (showZh ? q.resolvedNoteZh : q.resolvedNoteEn) && (
                    <p className="text-xs m-0 pt-1" style={{ color: 'var(--text-secondary)' }}>
                      {showZh ? q.resolvedNoteZh : q.resolvedNoteEn}
                    </p>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <TtsButton text={q.questionEn} label={isUiZh ? '唸題目' : 'Question'} />
                    <TtsButton text={fullSpeech} label={isUiZh ? '唸題目＋答案' : 'Q + Answer'} variant="primary" />
                  </div>

                  <div
                    className="inline-flex items-center rounded-lg p-0.5"
                    style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
                    role="group"
                    aria-label={isUiZh ? `Q${q.id} 熟練度` : `Q${q.id} mastery`}
                  >
                    {(
                      [
                        { id: 'unseen', zh: '未開始', en: 'New' },
                        { id: 'learning', zh: '需複習', en: 'Review' },
                        { id: 'mastered', zh: '已掌握', en: 'Mastered' },
                      ] as { id: MasteryLevel; zh: string; en: string }[]
                    ).map((opt) => {
                      const active = mastery === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleMark(q, opt.id)}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                          style={{
                            backgroundColor: active
                              ? opt.id === 'mastered'
                                ? 'var(--color-pass-soft)'
                                : opt.id === 'learning'
                                  ? 'var(--color-warn-soft)'
                                  : 'var(--bg-surface)'
                              : 'transparent',
                            color: active
                              ? opt.id === 'mastered'
                                ? 'var(--color-pass)'
                                : opt.id === 'learning'
                                  ? 'var(--color-warn)'
                                  : 'var(--text-primary)'
                              : 'var(--text-secondary)',
                          }}
                        >
                          {opt.id === 'mastered' && active && (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{isUiZh ? opt.zh : opt.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : currentCard ? (
        /* Flashcard View (Supports both Direct-Answer Study and Flip-to-Recall) */
        <section className="flex flex-col gap-4 max-w-2xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? `第 ${cardIndex + 1} / ${orderedDeck.length} 張`
                : `Card ${cardIndex + 1} of ${orderedDeck.length}`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAlwaysShowAnswer((v) => !v)}
                aria-pressed={alwaysShowAnswer}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              >
                {alwaysShowAnswer ? (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {alwaysShowAnswer
                    ? isUiZh ? '直接顯示答案中' : 'Answers always shown'
                    : isUiZh ? '翻牌默背模式' : 'Flip-to-reveal'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleShuffle}
                aria-pressed={Boolean(shuffledOrder)}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
                <span>{shuffledOrder ? (isUiZh ? '恢復順序' : 'Unshuffle') : (isUiZh ? '隨機打亂' : 'Shuffle')}</span>
              </button>
            </div>
          </div>

          <div
            className="flashcard-stage"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(dx) > 60) {
                if (dx < 0) setCardIndex((i) => (i + 1) % orderedDeck.length);
                else setCardIndex((i) => (i - 1 + orderedDeck.length) % orderedDeck.length);
              }
            }}
          >
            <div className="surface-card p-6 sm:p-8 flex flex-col gap-5 min-h-[20rem]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-md tabular-nums"
                    style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-primary-ink)' }}
                  >
                    Q{currentCard.id}
                  </span>
                  {currentCard.is6520 && (
                    <span
                      className="text-xs font-bold px-2 py-1 rounded-md inline-flex items-center gap-1"
                      style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}
                    >
                      <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                      65/20
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <TtsButton text={currentCard.questionEn} />
                  <button
                    type="button"
                    onClick={() => toggleBookmark(currentCard.id)}
                    aria-pressed={state.bookmarks.includes(currentCard.id)}
                    aria-label={isUiZh ? '收藏此題' : 'Bookmark question'}
                    className="btn-secondary p-2"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${state.bookmarks.includes(currentCard.id) ? 'fill-current' : ''}`}
                      style={{
                        color: state.bookmarks.includes(currentCard.id) ? 'var(--color-warn)' : 'var(--text-secondary)',
                      }}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <h2 className="font-serif-display text-xl sm:text-2xl font-bold leading-snug m-0" lang="en">
                  {currentCard.questionEn}
                  {currentCard.is6520 ? ' *' : ''}
                </h2>
                {showZh && (
                  <p className="text-base m-0" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                    {currentCard.questionZh}
                  </p>
                )}
              </div>

              <DynamicOfficialBadge question={currentCard} />

              {revealed ? (
                <div
                  className="rounded-xl p-4 flex flex-col gap-2 mt-auto"
                  style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase" style={{ color: 'var(--color-pass)' }}>
                      {isUiZh ? '官方答案' : 'Official Answers'}
                    </span>
                    <TtsButton
                      text={currentCard.resolvedAnswersEn.slice(0, 3).join('; ')}
                      label={isUiZh ? '朗讀答案' : 'Read Answer'}
                    />
                  </div>
                  <ul className="list-disc pl-5 m-0 flex flex-col gap-1.5 text-base">
                    {currentCard.resolvedAnswersEn.map((ans, idx) => (
                      <li key={idx}>
                        <span className="font-semibold" lang="en">
                          {ans}
                        </span>
                        {showZh && currentCard.resolvedAnswersZh[idx] && currentCard.resolvedAnswersZh[idx] !== ans && (
                          <span className="block text-sm" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                            {currentCard.resolvedAnswersZh[idx]}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-primary py-3.5 px-5 text-base mt-auto inline-flex items-center justify-center gap-2"
                >
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                  <span>{isUiZh ? '顯示官方答案（空白鍵）' : 'Reveal Official Answer (Space)'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Card Navigation & Self Rating */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleMark(currentCard, 'learning')}
                className="btn-secondary py-2.5 text-sm font-semibold"
                style={{
                  borderColor: state.mastery[currentCard.id] === 'learning' ? 'var(--color-warn)' : 'var(--border-strong)',
                  color: state.mastery[currentCard.id] === 'learning' ? 'var(--color-warn)' : 'var(--text-primary)',
                }}
              >
                {isUiZh ? '需再複習' : 'Needs Review'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleMark(currentCard, 'mastered');
                  if (orderedDeck.length > 1) {
                    setCardIndex((i) => (i + 1) % orderedDeck.length);
                  }
                }}
                className="btn-primary py-2.5 text-sm font-semibold"
              >
                {isUiZh ? '已掌握 → 下一張' : 'Mastered → Next'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!alwaysShowAnswer) setRevealed((r) => !r);
                  else speakText(currentCard.questionEn, { rate: state.settings.speechRate, voiceURI: state.settings.voiceURI || undefined });
                }}
                className="btn-secondary py-2.5 text-sm font-semibold"
              >
                {alwaysShowAnswer
                  ? isUiZh ? '重聽題目 (R)' : 'Replay (R)'
                  : revealed
                    ? isUiZh ? '隱藏答案' : 'Hide'
                    : isUiZh ? '翻開答案' : 'Flip'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCardIndex((i) => (i - 1 + orderedDeck.length) % orderedDeck.length)}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>{isUiZh ? '上一張' : 'Previous'}</span>
              </button>
              <span className="hidden sm:inline text-xs" style={{ color: 'var(--text-secondary)' }}>
                {isUiZh ? '快捷鍵：← → 切換 · R 朗讀 · Space 翻面 · 1/2/3 標記' : 'Keys: ← → navigate · R replay · Space flip · 1/2/3 rate'}
              </span>
              <button
                type="button"
                onClick={() => setCardIndex((i) => (i + 1) % orderedDeck.length)}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm"
              >
                <span>{isUiZh ? '下一張' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
