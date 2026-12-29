import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  Mic,
  MicOff,
  RotateCcw,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SpeedSelector, TtsButton } from '../components/AudioControls';
import { StateSelector } from '../components/StateSelector';
import { useApp } from '../context/AppContext';
import type { ExamMode, ExamResponseRecord, ResolvedQuestion } from '../types/civics';
import { matchOralAnswer, type OralMatchResult } from '../utils/answerMatcher';
import { isImeEnter } from '../utils/ime';
import {
  createMockExamSession,
  overrideMockExamResponse,
  submitMockExamResponse,
  type MockExamSession,
} from '../utils/mockExamEngine';
import { buildQuizChoices, getEffectiveRepresentative, type QuizChoice } from '../utils/resolveQuestion';
import {
  createSpeechRecognizer,
  isSttSupported,
  isTtsSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../utils/speech';

type ExamTab = 'mock' | 'quiz';

export function ExamPage() {
  const {
    state,
    resolvedQuestions,
    activeJurisdiction,
    showZh,
    isUiZh,
    recordExam,
    addMistakes,
    setMastery,
    updateSettings,
    announce,
  } = useApp();

  const [tab, setTab] = useState<ExamTab>('mock');

  // --- ORAL MOCK EXAM STATE ---
  const [mockMode, setMockMode] = useState<ExamMode>('standard2025');
  const [session, setSession] = useState<MockExamSession | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  const [pendingVerdict, setPendingVerdict] = useState<{
    userAnswer: string;
    method: 'speech' | 'text' | 'self';
    autoMatch?: OralMatchResult;
    chosenCorrect: boolean;
  } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const examSavedRef = useRef(false);

  const sttAvailable = isSttSupported();
  const questionMap = useMemo(
    () => new Map(resolvedQuestions.map((q) => [q.id, q])),
    [resolvedQuestions]
  );

  const activeQuestion: ResolvedQuestion | null =
    session && session.status === 'in_progress'
      ? questionMap.get(session.questionIds[session.currentIndex]) ?? null
      : null;

  // Auto-read question aloud when entering a new question
  useEffect(() => {
    if (
      tab === 'mock' &&
      session?.status === 'in_progress' &&
      activeQuestion &&
      !pendingVerdict &&
      state.settings.autoSpeakInExam &&
      isTtsSupported()
    ) {
      speakText(activeQuestion.questionEn, {
        rate: state.settings.speechRate,
        voiceURI: state.settings.voiceURI || undefined,
      });
    }
  }, [tab, session?.status, session?.currentIndex, activeQuestion?.id, state.settings.autoSpeakInExam]);

  // Save completed mock exam once
  useEffect(() => {
    if (session && session.status !== 'in_progress' && !examSavedRef.current) {
      examSavedRef.current = true;
      recordExam({
        id: `exam-${Date.now()}`,
        date: new Date().toISOString(),
        mode: session.mode,
        passed: session.status === 'passed',
        correctCount: session.correctCount,
        incorrectCount: session.incorrectCount,
        totalAsked: session.responses.length,
        jurisdictionCode: state.settings.jurisdictionCode,
        responses: session.responses,
      });
      announce(
        session.status === 'passed'
          ? isUiZh ? '恭喜！模擬口試通過。' : 'Congratulations! You passed the mock exam.'
          : isUiZh ? '模擬口試結束，未達通過標準，錯題已收錄。' : 'Mock exam finished. Missed questions saved for review.'
      );
    }
  }, [session, recordExam, state.settings.jurisdictionCode, announce, isUiZh]);

  // Stop speech recognition on unmount
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const startMockExam = () => {
    examSavedRef.current = false;
    setAnswerInput('');
    setPendingVerdict(null);
    setSttError(null);
    setSession(createMockExamSession(resolvedQuestions, mockMode));
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }
    setSttError(null);
    stopSpeaking();
    const rec = createSpeechRecognizer({
      onTranscript: (text, isFinal) => {
        setAnswerInput(text);
        if (isFinal && activeQuestion) {
          const result = matchOralAnswer(text, activeQuestion);
          setPendingVerdict({
            userAnswer: text,
            method: 'speech',
            autoMatch: result,
            chosenCorrect: result.matched,
          });
        }
      },
      onError: (code) => {
        setIsListening(false);
        if (code === 'not-allowed') {
          setSttError(
            isUiZh
              ? '未取得麥克風權限，請改用下方文字輸入或「直接揭曉答案並自評」。'
              : 'Microphone permission denied. Please type your answer or reveal to self-grade.'
          );
        } else if (code === 'no-speech') {
          setSttError(
            isUiZh ? '未偵測到語音，請再試一次或改用文字輸入。' : 'No speech detected. Try again or type your answer.'
          );
        } else if (code === 'unsupported') {
          setSttError(
            isUiZh ? '目前瀏覽器不支援語音辨識，請改用文字輸入或自評。' : 'Speech recognition is unsupported in this browser. Use text input or self-grade.'
          );
        } else {
          setSttError(
            isUiZh ? '語音辨識暫時無法使用，請改用文字輸入或自評。' : 'Speech recognition error. Please type or self-grade.'
          );
        }
      },
      onEnd: () => setIsListening(false),
    });

    if (!rec) return;
    recognizerRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleCheckTextAnswer = () => {
    if (!activeQuestion) return;
    const trimmed = answerInput.trim();
    if (!trimmed) return;
    const match = matchOralAnswer(trimmed, activeQuestion);
    setPendingVerdict({
      userAnswer: trimmed,
      method: 'text',
      autoMatch: match,
      chosenCorrect: match.matched,
    });
  };

  const handleRevealSelfGrade = () => {
    setPendingVerdict({
      userAnswer: answerInput.trim() || (isUiZh ? '（口頭作答／自評）' : '(Spoken / Self-graded)'),
      method: 'self',
      chosenCorrect: false,
    });
  };

  const handleCommitVerdict = (isCorrect: boolean) => {
    if (!session || !activeQuestion || !pendingVerdict) return;
    const response: ExamResponseRecord = {
      questionId: activeQuestion.id,
      userAnswer: pendingVerdict.userAnswer,
      isCorrect,
      method: pendingVerdict.method,
      autoMatched: pendingVerdict.autoMatch?.matched,
    };
    setSession((prev) => (prev ? submitMockExamResponse(prev, response) : null));
    setAnswerInput('');
    setPendingVerdict(null);
    setSttError(null);
  };

  // --- MULTIPLE CHOICE QUIZ STATE ---
  const [quizScope, setQuizScope] = useState<'all' | '6520' | 'mistakes' | 'bookmarks'>('all');
  const [quizLength, setQuizLength] = useState<number>(10);
  const [quizDeck, setQuizDeck] = useState<{ q: ResolvedQuestion; choices: QuizChoice[] }[] | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizResults, setQuizResults] = useState<{ questionId: number; isCorrect: boolean }[]>([]);
  const [quizDone, setQuizDone] = useState(false);

  const startQuiz = () => {
    let pool = resolvedQuestions;
    if (quizScope === '6520') pool = resolvedQuestions.filter((q) => q.is6520);
    if (quizScope === 'mistakes') pool = resolvedQuestions.filter((q) => state.mistakes.includes(q.id));
    if (quizScope === 'bookmarks') pool = resolvedQuestions.filter((q) => state.bookmarks.includes(q.id));
    // Exclude Q29 (US Rep) when neither a custom nor default rep is available so quiz options stay factual
    const hasEffectiveRep = getEffectiveRepresentative(state.settings).name.length > 0;
    pool = pool.filter((q) => q.dynamicType !== 'us_representative' || hasEffectiveRep);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const count = quizLength === 0 ? shuffled.length : Math.min(quizLength, shuffled.length);
    const deck = shuffled.slice(0, count).map((q) => ({
      q,
      choices: buildQuizChoices(q, state.settings.jurisdictionCode),
    }));
    setQuizDeck(deck);
    setQuizIdx(0);
    setQuizSelected(null);
    setQuizResults([]);
    setQuizDone(false);
  };

  const handleSelectChoice = (idx: number) => {
    if (!quizDeck || quizSelected !== null) return;
    const item = quizDeck[quizIdx];
    const chosen = item.choices[idx];
    setQuizSelected(idx);
    setQuizResults((prev) => [...prev, { questionId: item.q.id, isCorrect: chosen.isCorrect }]);
    if (chosen.isCorrect) {
      setMastery(item.q.id, 'mastered');
    } else {
      addMistakes([item.q.id]);
      setMastery(item.q.id, 'learning');
    }
  };

  const handleNextQuiz = () => {
    if (!quizDeck) return;
    if (quizIdx + 1 >= quizDeck.length) {
      setQuizDone(true);
    } else {
      setQuizIdx((i) => i + 1);
      setQuizSelected(null);
    }
  };

  // Keyboard shortcuts 1–4 and Enter for active quiz
  useEffect(() => {
    if (tab !== 'quiz' || !quizDeck || quizDone || quizDeck.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key) && quizSelected === null) {
        const idx = Number(e.key) - 1;
        if (idx < quizDeck[quizIdx].choices.length) handleSelectChoice(idx);
      } else if (e.key === 'Enter' && quizSelected !== null) {
        handleNextQuiz();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, quizDeck, quizDone, quizIdx, quizSelected]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="page-title m-0" style={{ color: 'var(--color-primary)' }}>
            {isUiZh ? '考試模式（隱藏答案作答）' : 'Exam Mode'}
          </h1>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh
              ? '作答前隱藏官方答案，訓練真實考場的主動回想與口說反應。'
              : 'Official answers stay hidden until you respond, training active recall for your interview.'}
          </p>
        </div>

        <div
          className="inline-flex rounded-xl p-1 self-start sm:self-auto"
          style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
          role="group"
          aria-label={isUiZh ? '考試模式切換' : 'Exam type'}
        >
          <button
            type="button"
            onClick={() => setTab('mock')}
            aria-pressed={tab === 'mock'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: tab === 'mock' ? 'var(--bg-surface)' : 'transparent',
              color: tab === 'mock' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: tab === 'mock' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '官方擬真口試' : 'Oral Mock Exam'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('quiz')}
            aria-pressed={tab === 'quiz'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: tab === 'quiz' ? 'var(--bg-surface)' : 'transparent',
              color: tab === 'quiz' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: tab === 'quiz' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <ListChecks className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '四選一測驗' : 'Multiple Choice'}</span>
          </button>
        </div>
      </div>

      {tab === 'mock' ? (
        !session ? (
          /* Mock Exam Setup */
          <section className="surface-card p-5 sm:p-6 flex flex-col gap-5 max-w-2xl">
            <h2 className="font-serif-display text-xl font-bold m-0">
              {isUiZh ? '選擇 2025 官方擬真口試規則' : 'Choose Your Mock Exam Format'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMockMode('standard2025')}
                aria-pressed={mockMode === 'standard2025'}
                className="p-4 rounded-xl text-left flex flex-col gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: mockMode === 'standard2025' ? 'var(--color-primary-soft)' : 'var(--bg-muted)',
                  border: mockMode === 'standard2025' ? '2px solid var(--color-primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <span className="font-bold text-base" style={{ color: 'var(--color-primary)' }}>
                  {isUiZh ? '2025 標準考制' : 'Standard 2025 Test'}
                </span>
                <span className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isUiZh
                    ? '從 128 題隨機抽至多 20 題。答對 12 題立即通過；答錯 9 題立即停止。'
                    : 'Up to 20 of 128 questions. Stop immediately at 12 correct (Pass) or 9 incorrect (Fail).'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMockMode('special6520')}
                aria-pressed={mockMode === 'special6520'}
                className="p-4 rounded-xl text-left flex flex-col gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: mockMode === 'special6520' ? 'var(--color-warn-soft)' : 'var(--bg-muted)',
                  border: mockMode === 'special6520' ? '2px solid var(--color-warn)' : '1px solid var(--border-subtle)',
                }}
              >
                <span className="font-bold text-base inline-flex items-center gap-1" style={{ color: 'var(--color-warn)' }}>
                  <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                  {isUiZh ? '65/20 特別考制' : '65/20 Special Test'}
                </span>
                <span className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isUiZh
                    ? '從 20 題星號考題抽至多 10 題。答對 6 題立即通過；答錯 5 題立即停止。'
                    : 'Up to 10 of the 20 starred questions. Stop immediately at 6 correct (Pass) or 5 incorrect (Fail).'}
                </span>
              </button>
            </div>

            <div className="surface-muted p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">
                  {isUiZh
                    ? `考題州別：${activeJurisdiction.nameZh} (${activeJurisdiction.code})`
                    : `State for dynamic questions: ${activeJurisdiction.nameEn}`}
                </span>
                <StateSelector compact />
              </div>

              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.settings.autoSpeakInExam}
                  onChange={(e) => updateSettings({ autoSpeakInExam: e.target.checked })}
                  className="w-4 h-4"
                />
                <span>{isUiZh ? '自動由考官語音朗讀英文題目（TTS）' : 'Auto-read questions aloud (TTS)'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.settings.realisticEnglishOnly}
                  onChange={(e) => updateSettings({ realisticEnglishOnly: e.target.checked })}
                  className="w-4 h-4"
                />
                <span>{isUiZh ? '純英文擬真考場模式（隱藏中文翻譯）' : 'English-only realistic mode (hide Chinese)'}</span>
              </label>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {isUiZh ? '朗讀語速' : 'Officer speech speed'}
                </span>
                <SpeedSelector />
              </div>
            </div>

            <button
              type="button"
              onClick={startMockExam}
              className="btn-primary py-3.5 px-6 text-base inline-flex items-center justify-center gap-2"
            >
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
              <span>{isUiZh ? '開始擬真口試' : 'Start Oral Mock Exam'}</span>
            </button>
          </section>
        ) : session.status === 'in_progress' && activeQuestion ? (
          /* Active Mock Exam Question */
          <section className="surface-card p-5 sm:p-6 flex flex-col gap-5 max-w-2xl">
            {/* Progress & Early-stop Counters */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold tabular-nums">
                <span>
                  {isUiZh
                    ? `第 ${session.responses.length + 1} / ${session.config.maxQuestions} 題`
                    : `Question ${session.responses.length + 1} of ${session.config.maxQuestions}`}
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-pass)' }}>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {isUiZh
                      ? `對 ${session.correctCount}/${session.config.passThreshold}`
                      : `Correct ${session.correctCount}/${session.config.passThreshold}`}
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-crimson)' }}>
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    {isUiZh
                      ? `錯 ${session.incorrectCount}/${session.config.failThreshold}`
                      : `Wrong ${session.incorrectCount}/${session.config.failThreshold}`}
                  </span>
                </div>
              </div>
              <progress
                className="w-full h-2"
                max={session.config.passThreshold}
                value={session.correctCount}
                aria-label={isUiZh ? '距離通過進度' : 'Progress to pass'}
              />
            </div>

            {/* Officer Prompt */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-md tabular-nums"
                  style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-primary-ink)' }}
                >
                  Q{activeQuestion.id}
                </span>
                <div className="flex items-center gap-2">
                  <SpeedSelector />
                  <TtsButton text={activeQuestion.questionEn} label={isUiZh ? '重聽考官唸題' : 'Replay'} />
                </div>
              </div>

              <h2 className="font-serif-display text-xl sm:text-2xl font-bold leading-snug m-0 mt-1" lang="en">
                {activeQuestion.questionEn}
              </h2>
              {showZh && (
                <p className="text-sm sm:text-base m-0" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                  {activeQuestion.questionZh}
                </p>
              )}
              {activeQuestion.requiredCount > 1 && (
                <span
                  className="text-xs font-bold self-start px-2.5 py-1 rounded-md"
                  style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                >
                  {isUiZh
                    ? `請回答 ${activeQuestion.requiredCount} 項（用逗號或 and 分隔）`
                    : `Name ${activeQuestion.requiredCount} answers`}
                </span>
              )}
            </div>

            {/* Response Phase OR Verdict Review Phase */}
            {!pendingVerdict ? (
              <div className="flex flex-col gap-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheckTextAnswer();
                  }}
                  className="flex flex-col gap-2"
                >
                  <label htmlFor="oral-answer-input" className="text-sm font-semibold">
                    {isUiZh ? '你的回答（語音辨識或直接打字）' : 'Your Answer (Speak or Type)'}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="oral-answer-input"
                      type="text"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (isImeEnter(e)) {
                          e.preventDefault();
                        }
                      }}
                      placeholder={isUiZh ? '輸入英文答案，例如 Constitution…' : 'Type your answer in English…'}
                      className="input-field flex-1 text-base"
                      lang="en"
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      disabled={!answerInput.trim()}
                      className="btn-primary px-5 py-2.5 text-sm shrink-0"
                    >
                      {isUiZh ? '送出比對' : 'Submit'}
                    </button>
                  </div>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  {sttAvailable ? (
                    <button
                      type="button"
                      onClick={handleToggleMic}
                      aria-pressed={isListening}
                      className={`${isListening ? 'btn-danger' : 'btn-secondary'} inline-flex items-center gap-2 px-4 py-2.5 text-sm`}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-4 h-4" aria-hidden="true" />
                          <span>{isUiZh ? '聆聽中⋯ 點此停止' : 'Listening… Stop'}</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" aria-hidden="true" />
                          <span>{isUiZh ? '麥克風語音作答' : 'Answer by Voice'}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {isUiZh ? '（此瀏覽器不支援麥克風辨識，請使用文字輸入或自評）' : '(Mic recognition unsupported — use typing or self-grade)'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleRevealSelfGrade}
                    className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>{isUiZh ? '直接揭曉答案並自評' : 'Reveal Answer & Self-Grade'}</span>
                  </button>
                </div>

                {sttError && (
                  <p
                    className="text-xs m-0 p-2.5 rounded-lg"
                    style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}
                  >
                    {sttError}
                  </p>
                )}
              </div>
            ) : (
              /* Revealed Answer & Manual Override */
              <div className="flex flex-col gap-4 pt-1">
                {pendingVerdict.autoMatch && (
                  <div
                    className="rounded-xl p-3.5 flex items-start gap-2.5 text-sm"
                    style={{
                      backgroundColor: pendingVerdict.autoMatch.matched
                        ? 'var(--color-pass-soft)'
                        : 'var(--color-crimson-soft)',
                      color: pendingVerdict.autoMatch.matched
                        ? 'var(--color-pass)'
                        : 'var(--color-crimson)',
                    }}
                  >
                    {pendingVerdict.autoMatch.matched ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <div className="font-bold">
                        {pendingVerdict.autoMatch.matched
                          ? isUiZh ? '系統判定：答對！' : 'Auto-check: Correct!'
                          : isUiZh ? '系統判定：未完全符合（若說法正確可手動改判）' : 'Auto-check: No exact match (override if equivalent)'}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-primary)' }}>
                        {isUiZh ? '你的作答：' : 'Your answer: '}
                        <span className="font-semibold" lang="en">
                          {pendingVerdict.userAnswer}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className="rounded-xl p-4 flex flex-col gap-2"
                  style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase" style={{ color: 'var(--color-pass)' }}>
                      {isUiZh ? '官方可接受答案' : 'Official Accepted Answers'}
                    </span>
                    <TtsButton
                      text={activeQuestion.resolvedAnswersEn.slice(0, 3).join('; ')}
                      label={isUiZh ? '朗讀答案' : 'Play Answer'}
                    />
                  </div>
                  <ul className="list-disc pl-5 m-0 flex flex-col gap-1 text-sm sm:text-base">
                    {activeQuestion.resolvedAnswersEn.map((ans, idx) => (
                      <li key={idx}>
                        <span className="font-semibold" lang="en">
                          {ans}
                        </span>
                        {showZh && activeQuestion.resolvedAnswersZh[idx] && activeQuestion.resolvedAnswersZh[idx] !== ans && (
                          <span className="block text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                            {activeQuestion.resolvedAnswersZh[idx]}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Commit / Override buttons */}
                {pendingVerdict.method === 'self' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleCommitVerdict(false)}
                      className="btn-secondary py-3 text-sm font-bold inline-flex items-center justify-center gap-1.5"
                      style={{ color: 'var(--color-crimson)', borderColor: 'var(--color-crimson)' }}
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>{isUiZh ? '我答錯了' : 'I Missed It'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCommitVerdict(true)}
                      className="btn-primary py-3 text-sm font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{isUiZh ? '我答對了' : 'I Got It Right'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCommitVerdict(pendingVerdict.chosenCorrect)}
                      className="btn-primary flex-1 py-3 px-4 text-sm font-bold"
                    >
                      {isUiZh ? '確認判定並前往下一題' : 'Confirm & Next Question'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCommitVerdict(!pendingVerdict.chosenCorrect)}
                      className="btn-secondary py-3 px-4 text-sm font-semibold"
                    >
                      {pendingVerdict.chosenCorrect
                        ? isUiZh ? '改判答錯' : 'Mark Wrong'
                        : isUiZh ? '改判答對' : 'Override: Mark Correct'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex justify-end" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  recognizerRef.current?.abort();
                  setSession(null);
                }}
                className="text-xs font-semibold underline underline-offset-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {isUiZh ? '提前結束本次模擬考' : 'Exit exam'}
              </button>
            </div>
          </section>
        ) : (
          /* Mock Exam Completed Summary */
          <section className="surface-card p-5 sm:p-6 flex flex-col gap-5 max-w-3xl">
            <div
              className="rounded-xl p-5 flex items-start gap-3"
              style={{
                backgroundColor: session.status === 'passed' ? 'var(--color-pass-soft)' : 'var(--color-crimson-soft)',
                color: session.status === 'passed' ? 'var(--color-pass)' : 'var(--color-crimson)',
              }}
            >
              {session.status === 'passed' ? (
                <CheckCircle2 className="w-8 h-8 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-8 h-8 shrink-0" aria-hidden="true" />
              )}
              <div>
                <h2 className="font-serif-display text-2xl font-bold m-0">
                  {session.status === 'passed'
                    ? isUiZh ? '恭喜！通過官方擬真口試' : 'Passed!'
                    : isUiZh ? '未達通過標準，再多練習一下！' : 'Did Not Pass — Keep Practicing'}
                </h2>
                <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-primary)' }}>
                  {isUiZh
                    ? `共作答 ${session.responses.length} 題 · 答對 ${session.correctCount} 題 · 答錯 ${session.incorrectCount} 題（符合 USCIS 達標／失敗即停規則）。錯題已自動收錄至錯題本。`
                    : `Answered ${session.responses.length} · Correct ${session.correctCount} · Incorrect ${session.incorrectCount} (stopped automatically per official USCIS rule). Missed questions were added to your Mistake Notebook.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startMockExam}
                className="btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{isUiZh ? '再考一次' : 'Retake Mock Exam'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSession(null)}
                className="btn-secondary px-5 py-2.5 text-sm"
              >
                {isUiZh ? '返回設定' : 'Change Mode'}
              </button>
            </div>

            <h3 className="font-serif-display text-lg font-bold m-0">
              {isUiZh ? '逐題檢討' : 'Question Review'}
            </h3>
            <ul className="flex flex-col gap-3 list-none m-0 p-0">
              {session.responses.map((res, idx) => {
                const q = questionMap.get(res.questionId);
                if (!q) return null;
                return (
                  <li key={`${res.questionId}-${idx}`} className="surface-muted p-4 flex flex-col gap-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        {res.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--color-pass)' }} aria-hidden="true" />
                        ) : (
                          <XCircle className="w-4 h-4" style={{ color: 'var(--color-crimson)' }} aria-hidden="true" />
                        )}
                        <span>Q{q.id}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSession((prev) => (prev ? overrideMockExamResponse(prev, idx, !res.isCorrect) : null))}
                        className="text-xs font-semibold underline underline-offset-2"
                        style={{ color: 'var(--color-primary)' }}
                      >
                        {res.isCorrect ? (isUiZh ? '改判為答錯' : 'Mark Wrong') : (isUiZh ? '改判為答對' : 'Mark Correct')}
                      </button>
                    </div>
                    <div className="font-semibold" lang="en">
                      {q.questionEn}
                    </div>
                    {showZh && (
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                        {q.questionZh}
                      </div>
                    )}
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {isUiZh ? '你的作答：' : 'Your response: '}
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {res.userAnswer}
                      </span>
                    </div>
                    <div className="text-xs">
                      <span className="font-semibold" style={{ color: 'var(--color-pass)' }}>
                        {isUiZh ? '官方參考答案：' : 'Official: '}
                      </span>
                      <span lang="en">{q.resolvedAnswersEn.slice(0, 4).join(' · ')}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )
      ) : (
        /* MULTIPLE CHOICE QUIZ TAB */
        !quizDeck ? (
          <section className="surface-card p-5 sm:p-6 flex flex-col gap-4 max-w-2xl">
            <h2 className="font-serif-display text-xl font-bold m-0">
              {isUiZh ? '設定四選一快測' : 'Multiple Choice Quiz Setup'}
            </h2>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{isUiZh ? '題目範圍' : 'Question Scope'}</span>
              <div className="toolbar-row">
                {(
                  [
                    { id: 'all', label: isUiZh ? '全部 128 題' : 'All 128' },
                    { id: '6520', label: isUiZh ? '65/20 特別考題 (20)' : '65/20 (20)' },
                    { id: 'mistakes', label: isUiZh ? `錯題本 (${state.mistakes.length})` : `Mistakes (${state.mistakes.length})` },
                    { id: 'bookmarks', label: isUiZh ? `收藏 (${state.bookmarks.length})` : `Bookmarks (${state.bookmarks.length})` },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={quizScope === opt.id}
                    onClick={() => setQuizScope(opt.id)}
                    className="px-3 py-2 rounded-lg text-sm font-semibold"
                    style={{
                      backgroundColor: quizScope === opt.id ? 'var(--color-primary)' : 'var(--bg-muted)',
                      color: quizScope === opt.id ? 'var(--color-primary-ink)' : 'var(--text-primary)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{isUiZh ? '測驗題數' : 'Number of Questions'}</span>
              <div className="toolbar-row">
                {[10, 20, 0].map((len) => (
                  <button
                    key={len}
                    type="button"
                    aria-pressed={quizLength === len}
                    onClick={() => setQuizLength(len)}
                    className="px-3 py-2 rounded-lg text-sm font-semibold"
                    style={{
                      backgroundColor: quizLength === len ? 'var(--color-primary)' : 'var(--bg-muted)',
                      color: quizLength === len ? 'var(--color-primary-ink)' : 'var(--text-primary)',
                    }}
                  >
                    {len === 0 ? (isUiZh ? '全部' : 'All') : `${len} ${isUiZh ? '題' : 'Qs'}`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startQuiz}
              disabled={
                (quizScope === 'mistakes' && state.mistakes.length === 0) ||
                (quizScope === 'bookmarks' && state.bookmarks.length === 0)
              }
              className="btn-primary py-3.5 px-6 text-base inline-flex items-center justify-center gap-2"
            >
              <ListChecks className="w-5 h-5" aria-hidden="true" />
              <span>{isUiZh ? '開始四選一測驗' : 'Start Quiz'}</span>
            </button>
          </section>
        ) : quizDone || quizDeck.length === 0 ? (
          <section className="surface-card p-6 flex flex-col gap-4 max-w-2xl">
            <h2 className="font-serif-display text-2xl font-bold m-0">
              {isUiZh ? '四選一測驗完成！' : 'Quiz Complete!'}
            </h2>
            <p className="text-lg font-bold m-0 tabular-nums" style={{ color: 'var(--color-primary)' }}>
              {isUiZh
                ? `答對 ${quizResults.filter((r) => r.isCorrect).length} / ${quizDeck.length} 題（${Math.round((quizResults.filter((r) => r.isCorrect).length / Math.max(1, quizDeck.length)) * 100)}%）`
                : `Score: ${quizResults.filter((r) => r.isCorrect).length} / ${quizDeck.length}`}
            </p>
            <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? '答錯的題目已自動加入錯題本，歡迎前往學習模式複習。' : 'Missed questions have been automatically saved to your Mistake Notebook.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={startQuiz} className="btn-primary px-5 py-2.5 text-sm">
                {isUiZh ? '重新測驗' : 'Retake Quiz'}
              </button>
              <button type="button" onClick={() => setQuizDeck(null)} className="btn-secondary px-5 py-2.5 text-sm">
                {isUiZh ? '變更設定' : 'Change Setup'}
              </button>
            </div>
          </section>
        ) : (
          <section className="surface-card p-5 sm:p-6 flex flex-col gap-5 max-w-2xl">
            <div className="flex items-center justify-between text-sm font-semibold tabular-nums">
              <span>
                {isUiZh ? `第 ${quizIdx + 1} / ${quizDeck.length} 題` : `Question ${quizIdx + 1} of ${quizDeck.length}`}
              </span>
              <span style={{ color: 'var(--color-pass)' }}>
                {isUiZh
                  ? `目前已答對 ${quizResults.filter((r) => r.isCorrect).length} 題`
                  : `Correct: ${quizResults.filter((r) => r.isCorrect).length}`}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-md tabular-nums"
                  style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-primary-ink)' }}
                >
                  Q{quizDeck[quizIdx].q.id}
                </span>
                <TtsButton text={quizDeck[quizIdx].q.questionEn} label={isUiZh ? '唸題目' : 'Speak'} />
              </div>
              <h2 className="question-heading m-0" lang="en">
                {quizDeck[quizIdx].q.questionEn}
              </h2>
              {showZh && (
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                  {quizDeck[quizIdx].q.questionZh}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              {quizDeck[quizIdx].choices.map((choice, idx) => {
                const picked = quizSelected === idx;
                const answered = quizSelected !== null;
                let bg = 'var(--bg-surface)';
                let border = 'var(--border-strong)';
                let textCol = 'var(--text-primary)';
                if (answered) {
                  if (choice.isCorrect) {
                    bg = 'var(--color-pass-soft)';
                    border = 'var(--color-pass)';
                    textCol = 'var(--color-pass)';
                  } else if (picked && !choice.isCorrect) {
                    bg = 'var(--color-crimson-soft)';
                    border = 'var(--color-crimson)';
                    textCol = 'var(--color-crimson)';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectChoice(idx)}
                    className="p-3.5 rounded-xl text-left flex items-start gap-3 transition-colors"
                    style={{ backgroundColor: bg, border: `1.5px solid ${border}`, color: textCol }}
                  >
                    <span
                      className="w-6 h-6 rounded-md text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}
                    >
                      {idx + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-sm sm:text-base" lang="en">
                        {choice.en}
                      </span>
                      {showZh && choice.zh !== choice.en && (
                        <span className="block text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }} lang="zh-Hant">
                          {choice.zh}
                        </span>
                      )}
                    </span>
                    {answered && choice.isCorrect && (
                      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    {answered && picked && !choice.isCorrect && (
                      <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {quizSelected !== null && (
              <div className="flex flex-col gap-3 pt-1">
                <div
                  className="rounded-xl p-3.5 flex flex-col gap-2 text-sm"
                  style={{
                    backgroundColor: quizDeck[quizIdx].choices[quizSelected].isCorrect
                      ? 'var(--color-pass-soft)'
                      : 'var(--color-crimson-soft)',
                    border: `1px solid ${
                      quizDeck[quizIdx].choices[quizSelected].isCorrect
                        ? 'var(--color-pass)'
                        : 'var(--color-crimson)'
                    }`,
                  }}
                >
                  <div
                    className="font-bold flex items-center justify-between gap-2"
                    style={{
                      color: quizDeck[quizIdx].choices[quizSelected].isCorrect
                        ? 'var(--color-pass)'
                        : 'var(--color-crimson)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {quizDeck[quizIdx].choices[quizSelected].isCorrect ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                      )}
                      {quizDeck[quizIdx].choices[quizSelected].isCorrect
                        ? isUiZh ? '答對了！' : 'Correct!'
                        : isUiZh ? '答錯了，已加入錯題本' : 'Incorrect — saved to Mistake Notebook'}
                    </span>
                    <TtsButton
                      text={quizDeck[quizIdx].q.resolvedAnswersEn.slice(0, 3).join('; ')}
                      label={isUiZh ? '唸答案' : 'Play'}
                    />
                  </div>
                  <div className="text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                    <span className="font-semibold">
                      {isUiZh ? '官方可接受答案：' : 'Official accepted answers: '}
                    </span>
                    <span lang="en">{quizDeck[quizIdx].q.resolvedAnswersEn.slice(0, 5).join(' · ')}</span>
                  </div>
                  {(showZh ? quizDeck[quizIdx].q.resolvedNoteZh : quizDeck[quizIdx].q.resolvedNoteEn) && (
                    <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                      {showZh ? quizDeck[quizIdx].q.resolvedNoteZh : quizDeck[quizIdx].q.resolvedNoteEn}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {isUiZh ? '按 Enter 前往下一題' : 'Press Enter for next'}
                  </span>
                  <button type="button" onClick={handleNextQuiz} className="btn-primary px-6 py-2.5 text-sm">
                    {quizIdx + 1 >= quizDeck.length
                      ? isUiZh ? '查看成績' : 'Finish Quiz'
                      : isUiZh ? '下一題' : 'Next Question'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}
