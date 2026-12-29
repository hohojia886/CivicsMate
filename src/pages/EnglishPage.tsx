import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  MicOff,
  PenLine,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import englishRaw from '../data/englishTest.json';
import { SpeedSelector, TtsButton } from '../components/AudioControls';
import { useApp } from '../context/AppContext';
import type { DiffToken, EnglishTestDataset, ReadingSentence, WritingSentence } from '../types/civics';
import { gradeReadingAttempt, gradeWritingDictation } from '../utils/dictationGrader';
import { isImeEnter } from '../utils/ime';
import {
  createSpeechRecognizer,
  isSttSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../utils/speech';

const englishData = englishRaw as EnglishTestDataset;

type EngMode = 'study' | 'exam';
type StudyTab = 'reading_vocab' | 'writing_vocab' | 'sentences';
type ExamKind = 'reading' | 'writing';

function pickThree<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, 3);
}

export function EnglishPage() {
  const { state, showZh, isUiZh, incrementEnglishPassed, toggleMasteredVocab } = useApp();

  const [mode, setMode] = useState<EngMode>('study');
  const [studyTab, setStudyTab] = useState<StudyTab>('reading_vocab');
  const [examKind, setExamKind] = useState<ExamKind>('writing');

  // --- READING EXAM (max 3, pass 1) ---
  const [readingDeck, setReadingDeck] = useState<ReadingSentence[] | null>(null);
  const [readingIdx, setReadingIdx] = useState(0);
  const [readingPassedCount, setReadingPassedCount] = useState(0);
  const [readingStatus, setReadingStatus] = useState<'idle' | 'in_progress' | 'passed' | 'failed'>('idle');
  const [readingTranscript, setReadingTranscript] = useState('');
  const [readingResult, setReadingResult] = useState<ReturnType<typeof gradeReadingAttempt> | null>(null);
  const [listening, setListening] = useState(false);
  const [sttMsg, setSttMsg] = useState<string | null>(null);
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);

  // --- WRITING EXAM (max 3, pass 1) ---
  const [writingDeck, setWritingDeck] = useState<WritingSentence[] | null>(null);
  const [writingIdx, setWritingIdx] = useState(0);
  const [writingPassedCount, setWritingPassedCount] = useState(0);
  const [writingStatus, setWritingStatus] = useState<'idle' | 'in_progress' | 'passed' | 'failed'>('idle');
  const [writingInput, setWritingInput] = useState('');
  const [writingResult, setWritingResult] = useState<{ passed: boolean; accuracy: number; tokens: DiffToken[] } | null>(null);

  const sttAvailable = isSttSupported();

  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const startReadingExam = () => {
    setReadingDeck(pickThree(englishData.readingSentences));
    setReadingIdx(0);
    setReadingPassedCount(0);
    setReadingStatus('in_progress');
    setReadingTranscript('');
    setReadingResult(null);
    setSttMsg(null);
  };

  const commitReadingAttempt = (passed: boolean) => {
    const nextPassed = readingPassedCount + (passed ? 1 : 0);
    setReadingPassedCount(nextPassed);
    if (passed) {
      setReadingStatus('passed');
      incrementEnglishPassed('reading');
      return;
    }
    if (readingIdx + 1 >= 3) {
      setReadingStatus('failed');
    } else {
      setReadingIdx((i) => i + 1);
      setReadingTranscript('');
      setReadingResult(null);
      setSttMsg(null);
    }
  };

  const handleReadingMic = () => {
    if (!readingDeck) return;
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }
    setSttMsg(null);
    const current = readingDeck[readingIdx];
    const rec = createSpeechRecognizer({
      onTranscript: (text, isFinal) => {
        setReadingTranscript(text);
        if (isFinal) {
          setReadingResult(gradeReadingAttempt(text, current));
        }
      },
      onError: (code) => {
        setListening(false);
        setSttMsg(
          code === 'not-allowed'
            ? isUiZh ? '未取得麥克風權限，請朗讀後使用下方自評按鈕。' : 'Mic denied. Read aloud and use self-grade below.'
            : isUiZh ? '語音辨識暫時無法使用，請朗讀後使用自評。' : 'Speech recognition unavailable. Use self-grade below.'
        );
      },
      onEnd: () => setListening(false),
    });
    if (!rec) return;
    recognizerRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const startWritingExam = () => {
    const deck = pickThree(englishData.writingSentences);
    setWritingDeck(deck);
    setWritingIdx(0);
    setWritingPassedCount(0);
    setWritingStatus('in_progress');
    setWritingInput('');
    setWritingResult(null);
    speakText(deck[0].en, {
      rate: state.settings.speechRate,
      voiceURI: state.settings.voiceURI || undefined,
    });
  };

  const handleGradeWriting = () => {
    if (!writingDeck || !writingInput.trim()) return;
    const current = writingDeck[writingIdx];
    const result = gradeWritingDictation(writingInput, current);
    setWritingResult(result);
  };

  const handleAdvanceWriting = () => {
    if (!writingResult || !writingDeck) return;
    const passed = writingResult.passed;
    const nextPassed = writingPassedCount + (passed ? 1 : 0);
    setWritingPassedCount(nextPassed);
    if (passed) {
      setWritingStatus('passed');
      incrementEnglishPassed('writing');
      return;
    }
    if (writingIdx + 1 >= 3) {
      setWritingStatus('failed');
    } else {
      const nextIdx = writingIdx + 1;
      setWritingIdx(nextIdx);
      setWritingInput('');
      setWritingResult(null);
      speakText(writingDeck[nextIdx].en, {
        rate: state.settings.speechRate,
        voiceURI: state.settings.voiceURI || undefined,
      });
    }
  };

  const masteredSet = useMemo(
    () => new Set(state.englishProgress.masteredVocab),
    [state.englishProgress.masteredVocab]
  );

  const activeVocabCategories =
    studyTab === 'reading_vocab' ? englishData.readingVocabulary : englishData.writingVocabulary;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="page-title m-0" style={{ color: 'var(--color-primary)' }}>
            {isUiZh ? '官方英文讀寫練習' : 'English Reading & Writing'}
          </h1>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh
              ? '收錄 USCIS 官方 Reading / Writing 字彙表。實際面試最多考 3 句，答對 1 句即通過！'
              : 'Official USCIS Reading & Writing vocabulary lists. On the real test, read or write 1 of 3 sentences correctly to pass.'}
          </p>
        </div>

        <div
          className="inline-flex rounded-xl p-1 self-start sm:self-auto"
          style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
          role="group"
          aria-label={isUiZh ? '英文讀寫模式' : 'English mode'}
        >
          <button
            type="button"
            onClick={() => setMode('study')}
            aria-pressed={mode === 'study'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: mode === 'study' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'study' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: mode === 'study' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '學習模式' : 'Study'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('exam')}
            aria-pressed={mode === 'exam'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: mode === 'exam' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'exam' ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: mode === 'exam' ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '考試模式' : 'Exam'}</span>
          </button>
        </div>
      </div>

      {mode === 'study' ? (
        <div className="flex flex-col gap-4">
          <div className="toolbar-row" role="group" aria-label={isUiZh ? '英文學習分類' : 'Study categories'}>
            {(
              [
                { id: 'reading_vocab', zh: 'Reading 官方字彙', en: 'Reading Vocab' },
                { id: 'writing_vocab', zh: 'Writing 官方字彙', en: 'Writing Vocab' },
                { id: 'sentences', zh: '讀寫例句總覽', en: 'Example Sentences' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={studyTab === item.id}
                onClick={() => setStudyTab(item.id)}
                className="px-3.5 py-2 rounded-full text-sm font-semibold"
                style={{
                  backgroundColor: studyTab === item.id ? 'var(--color-primary)' : 'var(--bg-muted)',
                  color: studyTab === item.id ? 'var(--color-primary-ink)' : 'var(--text-primary)',
                }}
              >
                {isUiZh ? item.zh : item.en}
              </button>
            ))}
            <SpeedSelector />
          </div>

          {studyTab !== 'sentences' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeVocabCategories.map((cat) => (
                <section key={cat.id} className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                  <h2 className="font-serif-display text-lg font-bold m-0">
                    <span lang="en">{cat.titleEn}</span>
                    {showZh && (
                      <span className="text-sm font-normal ml-2" style={{ color: 'var(--text-secondary)' }}>
                        {cat.titleZh}
                      </span>
                    )}
                  </h2>
                  <ul className="flex flex-wrap gap-2 list-none m-0 p-0">
                    {cat.words.map((item) => {
                      const vocabKey = `${studyTab}:${cat.id}:${item.word}`;
                      const mastered = masteredSet.has(vocabKey);
                      return (
                        <li key={item.word} className="flex items-stretch gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              speakText(item.word.replace(/\//g, ', '), {
                                rate: state.settings.speechRate,
                                voiceURI: state.settings.voiceURI || undefined,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer"
                            style={{
                              backgroundColor: mastered ? 'var(--color-pass-soft)' : 'var(--bg-muted)',
                              border: `1px solid ${mastered ? 'var(--color-pass)' : 'var(--border-subtle)'}`,
                              color: 'var(--text-primary)',
                            }}
                            aria-label={`${item.word} ${isUiZh ? '發音' : 'pronounce'}`}
                          >
                            <Volume2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                            <span lang="en" className="font-semibold">
                              {item.word}
                            </span>
                            {showZh && (
                              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {item.zh}
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleMasteredVocab(vocabKey)}
                            aria-pressed={mastered}
                            aria-label={`${item.word} ${mastered ? (isUiZh ? '取消已熟悉' : 'Unmark mastered') : (isUiZh ? '標記已熟悉' : 'Mark mastered')}`}
                            className="px-2 rounded-lg text-xs"
                            style={{
                              backgroundColor: mastered ? 'var(--color-pass-soft)' : 'var(--bg-surface)',
                              border: '1px solid var(--border-subtle)',
                              color: mastered ? 'var(--color-pass)' : 'var(--text-secondary)',
                            }}
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                <h2 className="font-serif-display text-lg font-bold m-0">
                  {isUiZh ? `Reading 朗讀練習句 (${englishData.readingSentences.length})` : `Reading Sentences (${englishData.readingSentences.length})`}
                </h2>
                <ul className="flex flex-col gap-2 list-none m-0 p-0">
                  {englishData.readingSentences.map((s) => (
                    <li key={s.id} className="surface-muted p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm sm:text-base" lang="en">
                          {s.en}
                        </div>
                        {showZh && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {s.zh}
                          </div>
                        )}
                      </div>
                      <TtsButton text={s.en} />
                    </li>
                  ))}
                </ul>
              </section>

              <section className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                <h2 className="font-serif-display text-lg font-bold m-0">
                  {isUiZh ? `Writing 聽寫練習句 (${englishData.writingSentences.length})` : `Writing Sentences (${englishData.writingSentences.length})`}
                </h2>
                <ul className="flex flex-col gap-2 list-none m-0 p-0">
                  {englishData.writingSentences.map((s) => (
                    <li key={s.id} className="surface-muted p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm sm:text-base" lang="en">
                          {s.en}
                        </div>
                        {showZh && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {s.zh}
                          </div>
                        )}
                      </div>
                      <TtsButton text={s.en} />
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      ) : (
        /* EXAM MODE: READING OR WRITING (1 of 3 rule) */
        <div className="flex flex-col gap-4 max-w-2xl">
          <div className="toolbar-row" role="group" aria-label={isUiZh ? '測驗項目' : 'Test section'}>
            <button
              type="button"
              aria-pressed={examKind === 'writing'}
              onClick={() => setExamKind('writing')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold"
              style={{
                backgroundColor: examKind === 'writing' ? 'var(--color-primary)' : 'var(--bg-muted)',
                color: examKind === 'writing' ? 'var(--color-primary-ink)' : 'var(--text-primary)',
              }}
            >
              <PenLine className="w-4 h-4" aria-hidden="true" />
              <span>{isUiZh ? 'Writing 聽寫模擬（對 1/3 過）' : 'Writing Dictation (1 of 3)'}</span>
            </button>
            <button
              type="button"
              aria-pressed={examKind === 'reading'}
              onClick={() => setExamKind('reading')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold"
              style={{
                backgroundColor: examKind === 'reading' ? 'var(--color-primary)' : 'var(--bg-muted)',
                color: examKind === 'reading' ? 'var(--color-primary-ink)' : 'var(--text-primary)',
              }}
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span>{isUiZh ? 'Reading 朗讀模擬（對 1/3 過）' : 'Reading Aloud (1 of 3)'}</span>
            </button>
          </div>

          {examKind === 'writing' ? (
            writingStatus === 'idle' || !writingDeck ? (
              <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
                <h2 className="font-serif-display text-xl font-bold m-0">
                  {isUiZh ? '英文聽寫模擬測驗' : 'Writing Dictation Test'}
                </h2>
                <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isUiZh
                    ? '系統將隱藏句子並由考官朗讀（最多 3 句）。寫對其中 1 句即通過！支援數字／英文拼字互通（如 50 / fifty、100 / one hundred）。'
                    : 'Listen to up to 3 official-vocabulary sentences and type what you hear. Write 1 correctly to pass! Supports 50/fifty and 100/one hundred.'}
                </p>
                <button type="button" onClick={startWritingExam} className="btn-primary py-3 px-5 text-sm font-bold self-start">
                  {isUiZh ? '開始聽寫測驗' : 'Start Writing Test'}
                </button>
              </section>
            ) : writingStatus === 'in_progress' ? (
              <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                  <span>{isUiZh ? `第 ${writingIdx + 1} / 3 句` : `Sentence ${writingIdx + 1} of 3`}</span>
                  <SpeedSelector />
                </div>

                <div className="surface-muted p-4 flex flex-wrap items-center gap-2">
                  <TtsButton
                    text={writingDeck[writingIdx].en}
                    label={isUiZh ? '播放考官朗讀 (1.0x)' : 'Play (1.0x)'}
                    rateOverride={1}
                    variant="primary"
                  />
                  <TtsButton
                    text={writingDeck[writingIdx].en}
                    label={isUiZh ? '慢速朗讀 (0.75x)' : 'Slow (0.75x)'}
                    rateOverride={0.75}
                  />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!writingResult) handleGradeWriting();
                    else handleAdvanceWriting();
                  }}
                  className="flex flex-col gap-3"
                >
                  <label htmlFor="dictation-input" className="text-sm font-semibold">
                    {isUiZh ? '請輸入你聽到的英文句子' : 'Type the sentence you heard'}
                  </label>
                  <input
                    id="dictation-input"
                    type="text"
                    value={writingInput}
                    onChange={(e) => setWritingInput(e.target.value)}
                    disabled={Boolean(writingResult)}
                    onKeyDown={(e) => {
                      if (isImeEnter(e)) {
                        e.preventDefault();
                      }
                    }}
                    placeholder={isUiZh ? '在此輸入英文句子…' : 'Type here…'}
                    className="input-field w-full text-base"
                    lang="en"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {!writingResult && (
                    <button
                      type="submit"
                      disabled={!writingInput.trim()}
                      className="btn-primary py-3 px-5 text-sm font-bold self-start"
                    >
                      {isUiZh ? '檢查拼寫' : 'Check Spelling'}
                    </button>
                  )}
                </form>

                {writingResult && (
                  <div className="flex flex-col gap-3">
                    <div
                      className="rounded-xl p-4 flex items-start gap-2.5 text-sm"
                      style={{
                        backgroundColor: writingResult.passed ? 'var(--color-pass-soft)' : 'var(--color-crimson-soft)',
                        color: writingResult.passed ? 'var(--color-pass)' : 'var(--color-crimson)',
                      }}
                    >
                      {writingResult.passed ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <div className="font-bold">
                          {writingResult.passed
                            ? isUiZh ? `完全正確！（準確率 ${writingResult.accuracy}%）` : `Correct! (${writingResult.accuracy}%)`
                            : isUiZh ? `還有差異（準確率 ${writingResult.accuracy}%），請對照逐字標記` : `Not quite (${writingResult.accuracy}%). Check word diff below.`}
                        </div>
                        <div className="text-xs mt-1" style={{ color: 'var(--text-primary)' }} lang="en">
                          {isUiZh ? '正確句子：' : 'Target: '}
                          <strong>{writingDeck[writingIdx].en}</strong>
                        </div>
                        {showZh && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {writingDeck[writingIdx].zh}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2" aria-label={isUiZh ? '逐字比對結果' : 'Word-by-word diff'}>
                      {writingResult.tokens.map((tok, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-md text-sm font-semibold inline-flex items-center gap-1"
                          style={{
                            backgroundColor:
                              tok.status === 'correct'
                                ? 'var(--color-pass-soft)'
                                : tok.status === 'missing'
                                  ? 'var(--color-warn-soft)'
                                  : 'var(--color-crimson-soft)',
                            color:
                              tok.status === 'correct'
                                ? 'var(--color-pass)'
                                : tok.status === 'missing'
                                  ? 'var(--color-warn)'
                                  : 'var(--color-crimson)',
                          }}
                          lang="en"
                        >
                          <span aria-hidden="true">
                            {tok.status === 'correct' ? '✓' : tok.status === 'missing' ? '+' : '✗'}
                          </span>
                          <span>
                            {tok.word}
                            {tok.status === 'typo' && tok.expected ? ` → ${tok.expected}` : ''}
                            {tok.status === 'missing' ? ` (${isUiZh ? '漏字' : 'missing'})` : ''}
                            {tok.status === 'extra' ? ` (${isUiZh ? '多字' : 'extra'})` : ''}
                          </span>
                        </span>
                      ))}
                    </div>

                    <button type="button" onClick={handleAdvanceWriting} className="btn-primary py-3 px-5 text-sm font-bold self-start">
                      {writingResult.passed
                        ? isUiZh ? '查看過關結果' : 'See Result'
                        : writingIdx + 1 >= 3
                          ? isUiZh ? '查看結果' : 'See Result'
                          : isUiZh ? '下一句' : 'Next Sentence'}
                    </button>
                  </div>
                )}
              </section>
            ) : (
              <section className="surface-card p-6 flex flex-col gap-4">
                <div
                  className="rounded-xl p-4 flex items-center gap-3"
                  style={{
                    backgroundColor: writingStatus === 'passed' ? 'var(--color-pass-soft)' : 'var(--color-crimson-soft)',
                    color: writingStatus === 'passed' ? 'var(--color-pass)' : 'var(--color-crimson)',
                  }}
                >
                  {writingStatus === 'passed' ? (
                    <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-7 h-7 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <h2 className="font-serif-display text-xl font-bold m-0">
                      {writingStatus === 'passed'
                        ? isUiZh ? '恭喜！通過英文聽寫模擬' : 'Writing Test Passed!'
                        : isUiZh ? '3 句均未通過，再多練習一次！' : 'Keep Practicing Writing'}
                    </h2>
                    <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      {isUiZh ? '官方規則：最多考 3 句，答對 1 句即通過。' : 'Official rule: 1 of 3 sentences correct to pass.'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={startWritingExam} className="btn-primary py-2.5 px-5 text-sm self-start inline-flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{isUiZh ? '再練一組' : 'Try Another Set'}</span>
                </button>
              </section>
            )
          ) : readingStatus === 'idle' || !readingDeck ? (
            <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-serif-display text-xl font-bold m-0">
                {isUiZh ? '英文朗讀模擬測驗' : 'Reading Aloud Test'}
              </h2>
              <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isUiZh
                  ? '畫面會顯示 1 句官方字彙問句，請大聲朗讀。最多考 3 句，正確朗讀 1 句即通過！支援麥克風辨識與自評雙軌制。'
                  : 'Read an official-vocabulary sentence aloud. Up to 3 sentences; read 1 correctly to pass! Supports mic check or self-grade.'}
              </p>
              <button type="button" onClick={startReadingExam} className="btn-primary py-3 px-5 text-sm font-bold self-start">
                {isUiZh ? '開始朗讀測驗' : 'Start Reading Test'}
              </button>
            </section>
          ) : readingStatus === 'in_progress' ? (
            <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
              <div className="text-sm font-semibold">
                {isUiZh ? `第 ${readingIdx + 1} / 3 句` : `Sentence ${readingIdx + 1} of 3`}
              </div>

              <div className="surface-muted p-6 text-center">
                <p className="font-serif-display text-2xl sm:text-3xl font-bold m-0" lang="en">
                  {readingDeck[readingIdx].en}
                </p>
                {showZh && (
                  <p className="text-sm m-0 mt-2" style={{ color: 'var(--text-secondary)' }}>
                    {readingDeck[readingIdx].zh}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sttAvailable && (
                  <button
                    type="button"
                    onClick={handleReadingMic}
                    aria-pressed={listening}
                    className={`${listening ? 'btn-danger' : 'btn-primary'} inline-flex items-center gap-2 px-4 py-2.5 text-sm`}
                  >
                    {listening ? (
                      <>
                        <MicOff className="w-4 h-4" aria-hidden="true" />
                        <span>{isUiZh ? '停止錄音辨識' : 'Stop Listening'}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" aria-hidden="true" />
                        <span>{isUiZh ? '用麥克風朗讀檢測' : 'Check with Mic'}</span>
                      </>
                    )}
                  </button>
                )}
                <TtsButton text={readingDeck[readingIdx].en} label={isUiZh ? '聽標準發音' : 'Hear Reference'} />
              </div>

              {sttMsg && (
                <p className="text-xs m-0 p-2.5 rounded-lg" style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}>
                  {sttMsg}
                </p>
              )}

              {readingTranscript && (
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {isUiZh ? '辨識結果：' : 'Heard: '}
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }} lang="en">
                    {readingTranscript}
                  </span>
                </div>
              )}

              {readingResult && (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {readingResult.matchedWords.map((mw, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 rounded text-sm font-semibold"
                        style={{
                          backgroundColor: mw.hit ? 'var(--color-pass-soft)' : 'var(--color-crimson-soft)',
                          color: mw.hit ? 'var(--color-pass)' : 'var(--color-crimson)',
                        }}
                        lang="en"
                      >
                        {mw.hit ? '✓ ' : '✗ '}
                        {mw.word}
                      </span>
                    ))}
                  </div>
                  <div className="text-sm font-semibold">
                    {isUiZh ? `發音辨識相符度：${readingResult.accuracy}%` : `Match accuracy: ${readingResult.accuracy}%`}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => commitReadingAttempt(false)}
                  className="btn-secondary py-2.5 text-sm font-semibold"
                  style={{ color: 'var(--color-crimson)', borderColor: 'var(--color-crimson)' }}
                >
                  {isUiZh ? '唸錯／換下一句' : 'Missed — Next'}
                </button>
                <button
                  type="button"
                  onClick={() => commitReadingAttempt(true)}
                  className="btn-primary py-2.5 text-sm font-semibold"
                >
                  {isUiZh ? '朗讀正確（通過）' : 'Read Correctly (Pass)'}
                </button>
              </div>
            </section>
          ) : (
            <section className="surface-card p-6 flex flex-col gap-4">
              <div
                className="rounded-xl p-4 flex items-center gap-3"
                style={{
                  backgroundColor: readingStatus === 'passed' ? 'var(--color-pass-soft)' : 'var(--color-crimson-soft)',
                  color: readingStatus === 'passed' ? 'var(--color-pass)' : 'var(--color-crimson)',
                }}
              >
                {readingStatus === 'passed' ? (
                  <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-7 h-7 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h2 className="font-serif-display text-xl font-bold m-0">
                    {readingStatus === 'passed'
                      ? isUiZh ? '恭喜！通過英文朗讀模擬' : 'Reading Test Passed!'
                      : isUiZh ? '3 句均未通過，再多練習一次！' : 'Keep Practicing Reading'}
                  </h2>
                  <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                    {isUiZh ? '官方規則：最多考 3 句，正確唸出 1 句即通過。' : 'Official rule: 1 of 3 sentences correct to pass.'}
                  </p>
                </div>
              </div>
              <button type="button" onClick={startReadingExam} className="btn-primary py-2.5 px-5 text-sm self-start inline-flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{isUiZh ? '再練一組' : 'Try Another Set'}</span>
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
