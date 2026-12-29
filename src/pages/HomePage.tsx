import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Languages,
  MapPin,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import { StateSelector } from '../components/StateSelector';
import { useApp } from '../context/AppContext';
import { getEffectiveRepresentative, officialsData } from '../utils/resolveQuestion';

export function HomePage() {
  const {
    state,
    resolvedQuestions,
    activeJurisdiction,
    isUiZh,
    showZh,
    navigate,
  } = useApp();

  const totalCount = resolvedQuestions.length;
  const masteredCount = resolvedQuestions.filter((q) => state.mastery[q.id] === 'mastered').length;
  const learningCount = resolvedQuestions.filter((q) => state.mastery[q.id] === 'learning').length;
  const masteredPct = Math.round((masteredCount / totalCount) * 100);

  const starredQuestions = resolvedQuestions.filter((q) => q.is6520);
  const starredMastered = starredQuestions.filter((q) => state.mastery[q.id] === 'mastered').length;
  const starredPct = Math.round((starredMastered / starredQuestions.length) * 100);

  const mistakeCount = state.mistakes.length;
  const bookmarkCount = state.bookmarks.length;

  const recentExams = state.examHistory.slice(0, 5);
  const passedExams = state.examHistory.filter((e) => e.passed).length;

  const presidentAnswer = resolvedQuestions.find((q) => q.id === 38)?.resolvedAnswersEn[0] ?? officialsData.federal.president.primary;
  const vpAnswer = resolvedQuestions.find((q) => q.id === 39)?.resolvedAnswersEn[0] ?? officialsData.federal.vicePresident.primary;
  const govQ = resolvedQuestions.find((q) => q.id === 61);
  const capQ = resolvedQuestions.find((q) => q.id === 62);
  const senQ = resolvedQuestions.find((q) => q.id === 23);
  const effectiveRep = getEffectiveRepresentative(state.settings);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col gap-2">
        <h1 className="page-title m-0" style={{ color: 'var(--color-primary)' }}>
          {isUiZh ? '美國公民考試互動備考' : '2025 U.S. Citizenship Test Prep'}
        </h1>
        <p className="text-sm sm:text-base m-0 max-w-2xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {isUiZh
            ? '依據 USCIS 2025 最新官方 128 題公民題庫（含 65/20 特別考題 20 題）與官方英文讀寫字彙建置。所有學習紀錄皆安全儲存在你的瀏覽器本機（client 端）。'
            : 'Built on the official 2025 USCIS 128-question civics test (including 65/20 special consideration) and official English reading & writing vocabulary. All progress is stored locally in your browser.'}
        </p>
      </section>

      {/* Two Primary Entry Modes: Study Mode vs Exam Mode */}
      <section
        aria-label={isUiZh ? '主要學習與測驗模式' : 'Primary modes'}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <button
          type="button"
          onClick={() => navigate('study', { view: 'list', filter: 'all' })}
          className="surface-card p-5 sm:p-6 text-left flex flex-col gap-3 cursor-pointer hover:border-[var(--color-primary)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl"
              style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
            >
              <BookOpenCheck className="w-6 h-6" aria-hidden="true" />
            </span>
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--color-pass-soft)', color: 'var(--color-pass)' }}
            >
              {isUiZh ? '直接顯示答案' : 'Answers Shown'}
            </span>
          </div>
          <div>
            <h2 className="font-serif-display text-xl font-bold m-0 mb-1" style={{ color: 'var(--text-primary)' }}>
              {isUiZh ? '學習模式（Study Mode）' : 'Study Mode'}
            </h2>
            <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? '128 題官方考題預設直接展開所有可接受答案與繁中翻譯，可搭配語音朗讀與翻轉字卡反覆記憶。'
                : 'Browse all 128 official questions with answers revealed directly, audio playback, search, filters, and flashcards.'}
            </p>
          </div>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
            {isUiZh ? '進入學習模式' : 'Open Study Mode'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('exam')}
          className="surface-card p-5 sm:p-6 text-left flex flex-col gap-3 cursor-pointer hover:border-[var(--color-crimson)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl"
              style={{ backgroundColor: 'var(--color-crimson-soft)', color: 'var(--color-crimson)' }}
            >
              <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
            </span>
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--color-crimson-soft)', color: 'var(--color-crimson)' }}
            >
              {isUiZh ? '隱藏答案作答' : 'Test Yourself'}
            </span>
          </div>
          <div>
            <h2 className="font-serif-display text-xl font-bold m-0 mb-1" style={{ color: 'var(--text-primary)' }}>
              {isUiZh ? '考試模式（Exam Mode）' : 'Exam Mode'}
            </h2>
            <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? '官方擬真口試模擬（答對 12 題通過／答錯 9 題即停，支援 65/20 考制）與四選一快測，支援麥克風與文字雙軌作答。'
                : 'Take an authentic oral mock exam (12 to pass / 9 to fail, or 65/20 6/5 rule) or a 4-choice quiz with mic or typed answers.'}
            </p>
          </div>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--color-crimson)' }}>
            {isUiZh ? '開始考試模式' : 'Start Exam Mode'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* Progress Overview */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-5" aria-labelledby="readiness-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="readiness-heading" className="font-serif-display text-lg font-bold m-0">
            {isUiZh ? '目前準備進度' : 'Study Readiness'}
          </h2>
          <button
            type="button"
            onClick={() => navigate('english')}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '英文讀寫練習' : 'English Reading & Writing'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{isUiZh ? '2025 全部 128 題熟練度' : '128-Question Mastery'}</span>
              <span className="font-bold tabular-nums" style={{ color: 'var(--color-primary)' }}>
                {masteredCount} / {totalCount} ({masteredPct}%)
              </span>
            </div>
            <progress
              className="w-full h-2.5 rounded-full overflow-hidden"
              max={totalCount}
              value={masteredCount}
              aria-label={isUiZh ? '128 題熟練度進度' : '128-question mastery progress'}
            />
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? `已掌握 ${masteredCount} 題 · 複習中 ${learningCount} 題 · 尚未開始 ${totalCount - masteredCount - learningCount} 題`
                : `${masteredCount} mastered · ${learningCount} learning · ${totalCount - masteredCount - learningCount} unseen`}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold inline-flex items-center gap-1">
                <Star className="w-4 h-4" style={{ color: 'var(--color-warn)' }} aria-hidden="true" />
                {isUiZh ? '65/20 特別考題 (20 題)' : '65/20 Special Questions'}
              </span>
              <span className="font-bold tabular-nums" style={{ color: 'var(--color-primary)' }}>
                {starredMastered} / {starredQuestions.length} ({starredPct}%)
              </span>
            </div>
            <progress
              className="w-full h-2.5 rounded-full overflow-hidden"
              max={starredQuestions.length}
              value={starredMastered}
              aria-label={isUiZh ? '65/20 特別考題熟練度' : '65/20 special questions mastery'}
            />
            <button
              type="button"
              onClick={() => navigate('study', { view: 'list', filter: '6520' })}
              className="text-xs font-semibold text-left underline underline-offset-2 self-start"
              style={{ color: 'var(--color-primary)' }}
            >
              {isUiZh ? '只看這 20 題星號考題 →' : 'Study 20 starred questions →'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('study', { view: 'list', filter: 'mistakes' })}
            className="surface-muted p-3 text-left flex flex-col gap-1 cursor-pointer hover:border-[var(--color-crimson)]"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--color-crimson)' }}>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {isUiZh ? '錯題本' : 'Mistakes'}
            </span>
            <span className="text-2xl font-bold tabular-nums">{mistakeCount}</span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {mistakeCount > 0 ? (isUiZh ? '點此立即複習' : 'Review now') : isUiZh ? '目前無錯題' : 'All clear'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('study', { view: 'list', filter: 'bookmarks' })}
            className="surface-muted p-3 text-left flex flex-col gap-1 cursor-pointer hover:border-[var(--color-primary)]"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              {isUiZh ? '收藏書籤' : 'Bookmarks'}
            </span>
            <span className="text-2xl font-bold tabular-nums">{bookmarkCount}</span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? '重點標記題目' : 'Saved questions'}
            </span>
          </button>

          <div className="surface-muted p-3 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--color-pass)' }}>
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {isUiZh ? '口試通過次數' : 'Mock Exams Passed'}
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {passedExams}
              <span className="text-sm font-normal" style={{ color: 'var(--text-secondary)' }}>
                {' '}
                / {state.examHistory.length}
              </span>
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? '累計模擬考紀錄' : 'Total sessions'}
            </span>
          </div>

          <div className="surface-muted p-3 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              {isUiZh ? '英文讀寫過關' : 'English Passed'}
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {state.englishProgress.readingPassed + state.englishProgress.writingPassed}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? `讀 ${state.englishProgress.readingPassed} · 寫 ${state.englishProgress.writingPassed}`
                : `R ${state.englishProgress.readingPassed} · W ${state.englishProgress.writingPassed}`}
            </span>
          </div>
        </div>
      </section>

      {/* Active State Card (Default: New York) */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="state-card-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="state-card-heading" className="font-serif-display text-lg font-bold m-0 inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 shrink-0" style={{ color: 'var(--color-crimson)' }} aria-hidden="true" />
              <span>
                {isUiZh
                  ? `目前州別：${activeJurisdiction.nameZh}（${activeJurisdiction.nameEn}）`
                  : `Active State: ${activeJurisdiction.nameEn} (${activeJurisdiction.code})`}
              </span>
            </h2>
            <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? `預設為紐約州，切換後所有動態題目會立即同步更新。官員資料驗證日期：${officialsData.lastUpdated}`
                : `Default is New York. Switch anytime to update all state-specific questions immediately. Verified: ${officialsData.lastUpdated}`}
            </p>
          </div>
          <div className="w-full sm:w-auto sm:min-w-[16rem]">
            <StateSelector label={isUiZh ? '快速切換其他州別' : 'Switch State / Territory'} compact />
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 m-0 text-sm">
          <div className="surface-muted p-3">
            <dt className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q62 州首府' : 'Q62 State Capital'}
            </dt>
            <dd className="m-0 font-semibold" lang="en">
              {capQ?.resolvedAnswersEn[0]}
            </dd>
          </div>
          <div className="surface-muted p-3">
            <dt className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q61 現任州長' : 'Q61 Current Governor'}
            </dt>
            <dd className="m-0 font-semibold" lang="en">
              {govQ?.resolvedAnswersEn[0]}
            </dd>
          </div>
          <div className="surface-muted p-3 sm:col-span-2 lg:col-span-1">
            <dt className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q23 現任聯邦參議員' : 'Q23 U.S. Senators'}
            </dt>
            <dd className="m-0 font-semibold" lang="en">
              {senQ?.resolvedAnswersEn.join(' / ')}
            </dd>
          </div>
          <div className="surface-muted p-3">
            <dt className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q38 現任美國總統' : 'Q38 Current President'}
            </dt>
            <dd className="m-0 font-semibold" lang="en">
              {presidentAnswer}
            </dd>
          </div>
          <div className="surface-muted p-3">
            <dt className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q39 現任美國副總統' : 'Q39 Current Vice President'}
            </dt>
            <dd className="m-0 font-semibold" lang="en">
              {vpAnswer}
            </dd>
          </div>
          <div className="surface-muted p-3 flex flex-col justify-between gap-1">
            <dt className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? 'Q29 你的聯邦眾議員' : 'Q29 U.S. Representative'}
            </dt>
            <dd className="m-0 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold" lang="en">
                {effectiveRep.name || (isUiZh ? '尚未填寫' : 'Not set yet')}
              </span>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="text-xs font-semibold underline underline-offset-2"
                style={{ color: 'var(--color-primary)' }}
              >
                {effectiveRep.name ? (isUiZh ? '修改' : 'Edit') : (isUiZh ? '前往填寫' : 'Set')}
              </button>
            </dd>
          </div>
        </dl>

        <div
          className="rounded-xl p-3 flex items-start gap-2.5 text-xs leading-relaxed"
          style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <span>{showZh ? officialsData.transitionNoticeZh : officialsData.transitionNoticeEn}</span>
            <a
              href={officialsData.officialLinks.testUpdates}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 self-start"
              style={{ color: 'var(--color-warn)' }}
            >
              uscis.gov/citizenship/testupdates
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Recent Exam History */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-3" aria-labelledby="history-heading">
        <h2 id="history-heading" className="font-serif-display text-lg font-bold m-0">
          {isUiZh ? '近期模擬考紀錄' : 'Recent Mock Exams'}
        </h2>
        {recentExams.length === 0 ? (
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh
              ? '尚無模擬考紀錄。完成第一次口試模擬後，成績與錯題會自動儲存在這裡。'
              : 'No mock exams completed yet. Finish an oral mock exam to track scores and review mistakes here.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2 list-none m-0 p-0">
            {recentExams.map((exam) => (
              <li
                key={exam.id}
                className="surface-muted p-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  {exam.passed ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--color-pass)' }} aria-hidden="true" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--color-crimson)' }} aria-hidden="true" />
                  )}
                  <div>
                    <div className="font-semibold">
                      {exam.passed
                        ? isUiZh ? '通過 (PASS)' : 'PASS'
                        : isUiZh ? '未通過 (NEEDS PRACTICE)' : 'DID NOT PASS'}{' '}
                      · {exam.correctCount} / {exam.totalAsked}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {exam.mode === 'special6520'
                        ? isUiZh ? '65/20 特別考制' : '65/20 Special'
                        : isUiZh ? '2025 標準考制' : 'Standard 2025'}{' '}
                      · {exam.jurisdictionCode} · {new Date(exam.date).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
