import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  HardDrive,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { SpeedSelector, TtsButton } from '../components/AudioControls';
import { ModalDialog } from '../components/ModalDialog';
import { StateSelector } from '../components/StateSelector';
import { useApp } from '../context/AppContext';
import type { AppState, ColorSchemePref } from '../types/civics';
import { officialsData } from '../utils/resolveQuestion';
import { getEnglishVoices, isTtsSupported } from '../utils/speech';
import { exportBackupJson, parseAndValidateBackupJson } from '../utils/storage';

export function SettingsPage() {
  const {
    state,
    activeJurisdiction,
    isUiZh,
    updateSettings,
    updateOfficialOverrides,
    resetOfficialOverrides,
    replaceState,
    resetAllProgress,
    announce,
  } = useApp();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const osPrefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  useEffect(() => {
    if (!isTtsSupported()) return;
    const loadVoices = () => setVoices(getEnglishVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const flash = (msg: string) => {
    setFeedbackMsg(msg);
    announce(msg);
    window.setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleExport = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civicsmate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash(isUiZh ? '已匯出 JSON 備份檔案！' : 'Backup JSON exported!');
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const result = parseAndValidateBackupJson(text);
      if (!result.ok) {
        setImportError(isUiZh ? result.errorZh : result.errorEn);
      } else {
        setPendingImport(result.state);
      }
    } catch {
      setImportError(isUiZh ? '讀取檔案失敗，請重試。' : 'Failed to read file.');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const ov = state.settings.officialOverrides;
  const defaultRep = activeJurisdiction.defaultRepresentative?.trim() ?? '';

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <div>
        <h1 className="page-title m-0" style={{ color: 'var(--color-primary)' }}>
          {isUiZh ? '設定與本機備份' : 'Settings & Local Backup'}
        </h1>
        <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-secondary)' }}>
          {isUiZh
            ? '管理居住州別、官員覆寫、雙語擬真模式、語音朗讀與本機學習紀錄備份。'
            : 'Manage your state, official overrides, language mode, speech voice, theme, and local backup.'}
        </p>
      </div>

      {feedbackMsg && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ backgroundColor: 'var(--color-pass-soft)', color: 'var(--color-pass)' }}
        >
          {feedbackMsg}
        </div>
      )}

      {/* 1. State & Officials */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="font-serif-display text-lg font-bold m-0">
          {isUiZh ? '居住州別與動態官員設定' : 'State & Dynamic Officials'}
        </h2>

        <StateSelector />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rep-name" className="text-sm font-semibold">
            {isUiZh ? 'Q29 你的聯邦眾議員姓名（U.S. Representative）' : 'Q29 Your U.S. Representative'}
          </label>
          <span id="rep-hint" className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {defaultRep
              ? isUiZh
                ? `目前預設：${defaultRep}（留空即使用預設）。眾議員依郵遞區號選區不同，可至 house.gov 查詢後自行修改。`
                : `Default for ${activeJurisdiction.nameEn}: ${defaultRep} (leave blank to use default). Look up your ZIP district on house.gov to customize.`
              : isUiZh
                ? `眾議員依郵遞區號選區不同，請至 house.gov 查詢後填入儲存。`
                : 'Varies by ZIP code. Look up your district on house.gov and save here.'}{' '}
            <a
              href={officialsData.officialLinks.house}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 underline font-medium"
              style={{ color: 'var(--color-primary)' }}
            >
              house.gov
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </span>
          <input
            id="rep-name"
            type="text"
            aria-describedby="rep-hint"
            value={state.settings.representativeName}
            onChange={(e) => updateSettings({ representativeName: e.target.value })}
            placeholder={defaultRep || (isUiZh ? '例如：Grace Meng' : 'e.g., Grace Meng')}
            className="input-field w-full text-sm sm:text-base"
            lang="en"
          />
        </div>

        <div
          className="rounded-xl p-3 flex items-start gap-2 text-xs leading-relaxed"
          style={{ backgroundColor: 'var(--color-warn-soft)', color: 'var(--color-warn)' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <span>{isUiZh ? officialsData.transitionNoticeZh : officialsData.transitionNoticeEn}</span>
            <div className="flex flex-wrap gap-3 pt-0.5">
              <a href={officialsData.officialLinks.testUpdates} target="_blank" rel="noopener noreferrer" className="underline font-semibold" style={{ color: 'var(--color-warn)' }}>
                USCIS Test Updates
              </a>
              <a href={officialsData.officialLinks.senate} target="_blank" rel="noopener noreferrer" className="underline font-semibold" style={{ color: 'var(--color-warn)' }}>
                senate.gov
              </a>
              <a href={officialsData.officialLinks.governors} target="_blank" rel="noopener noreferrer" className="underline font-semibold" style={{ color: 'var(--color-warn)' }}>
                usa.gov Governors
              </a>
            </div>
          </div>
        </div>

        {/* Collapsible overrides */}
        <details className="surface-muted p-3.5">
          <summary className="text-sm font-semibold cursor-pointer">
            {isUiZh
              ? '進階：手動覆寫聯邦／州官員姓名（換屆時可自行更新）'
              : 'Advanced: Override federal/state officials manually'}
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-pres" className="text-xs font-semibold">Q38 President</label>
              <input
                id="ov-pres"
                type="text"
                className="input-field text-sm"
                placeholder={officialsData.federal.president.primary}
                value={ov.president ?? ''}
                onChange={(e) => updateOfficialOverrides({ president: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-vp" className="text-xs font-semibold">Q39 Vice President</label>
              <input
                id="ov-vp"
                type="text"
                className="input-field text-sm"
                placeholder={officialsData.federal.vicePresident.primary}
                value={ov.vicePresident ?? ''}
                onChange={(e) => updateOfficialOverrides({ vicePresident: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-speaker" className="text-xs font-semibold">Q30 Speaker of the House</label>
              <input
                id="ov-speaker"
                type="text"
                className="input-field text-sm"
                placeholder={officialsData.federal.houseSpeaker.primary}
                value={ov.houseSpeaker ?? ''}
                onChange={(e) => updateOfficialOverrides({ houseSpeaker: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-cj" className="text-xs font-semibold">Q57 Chief Justice</label>
              <input
                id="ov-cj"
                type="text"
                className="input-field text-sm"
                placeholder={officialsData.federal.chiefJustice.primary}
                value={ov.chiefJustice ?? ''}
                onChange={(e) => updateOfficialOverrides({ chiefJustice: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-gov" className="text-xs font-semibold">
                Q61 Governor ({activeJurisdiction.code})
              </label>
              <input
                id="ov-gov"
                type="text"
                className="input-field text-sm"
                placeholder={activeJurisdiction.governor ?? 'N/A'}
                value={ov.stateGovernor ?? ''}
                onChange={(e) => updateOfficialOverrides({ stateGovernor: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="ov-sen" className="text-xs font-semibold">
                Q23 Senators ({activeJurisdiction.code}, comma-separated)
              </label>
              <input
                id="ov-sen"
                type="text"
                className="input-field text-sm"
                placeholder={activeJurisdiction.senators.join(', ') || 'None'}
                value={ov.stateSenators ?? ''}
                onChange={(e) => updateOfficialOverrides({ stateSenators: e.target.value || undefined })}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetOfficialOverrides();
              flash(isUiZh ? '已還原為內建 2026-12-29 官員資料' : 'Restored built-in 2026-12-29 officials');
            }}
            className="btn-secondary mt-3 px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isUiZh ? '還原為內建 2026-12-29 資料' : 'Reset to built-in 2026-12-29 data'}</span>
          </button>
        </details>
      </section>

      {/* 2. Language & Realistic Mode */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="font-serif-display text-lg font-bold m-0">
          {isUiZh ? '介面語言與擬真模式' : 'Language & Realistic Mode'}
        </h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={state.settings.uiLang === 'zh-Hant'}
            onClick={() => updateSettings({ uiLang: 'zh-Hant', realisticEnglishOnly: false })}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: state.settings.uiLang === 'zh-Hant' && !state.settings.realisticEnglishOnly ? 'var(--color-primary)' : 'var(--bg-muted)',
              color: state.settings.uiLang === 'zh-Hant' && !state.settings.realisticEnglishOnly ? 'var(--color-primary-ink)' : 'var(--text-primary)',
            }}
          >
            繁體中文介面
          </button>
          <button
            type="button"
            aria-pressed={state.settings.uiLang === 'en'}
            onClick={() => updateSettings({ uiLang: 'en' })}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor: state.settings.uiLang === 'en' ? 'var(--color-primary)' : 'var(--bg-muted)',
              color: state.settings.uiLang === 'en' ? 'var(--color-primary-ink)' : 'var(--text-primary)',
            }}
          >
            English UI
          </button>
        </div>

        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={state.settings.showChineseTranslation}
            onChange={(e) => updateSettings({ showChineseTranslation: e.target.checked })}
            className="w-4 h-4"
          />
          <span>{isUiZh ? '顯示題目與答案的繁體中文翻譯' : 'Show Traditional Chinese translations'}</span>
        </label>

        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={state.settings.realisticEnglishOnly}
            onChange={(e) => updateSettings({ realisticEnglishOnly: e.target.checked })}
            className="w-4 h-4"
          />
          <span>
            {isUiZh
              ? '一鍵純英文擬真模式（隱藏所有中文翻譯與中文介面）'
              : 'English-Only Realistic Mode (hide all Chinese)'}
          </span>
        </label>
      </section>

      {/* 3. Speech & Audio */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="font-serif-display text-lg font-bold m-0">
          {isUiZh ? '語音朗讀設定（TTS）' : 'Voice & Speech Settings'}
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">{isUiZh ? '預設語速' : 'Default Speech Rate'}</span>
          <SpeedSelector />
        </div>
        {voices.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="voice-select" className="text-sm font-semibold">
              {isUiZh ? '英文語音聲線' : 'English Voice'}
            </label>
            <select
              id="voice-select"
              value={state.settings.voiceURI}
              onChange={(e) => updateSettings({ voiceURI: e.target.value })}
              className="input-field text-sm"
            >
              <option value="">{isUiZh ? '自動選擇美式英文 (en-US)' : 'Auto (en-US)'}</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
        <TtsButton
          text="What is the supreme law of the land? The Constitution."
          label={isUiZh ? '試聽語音效果' : 'Test Voice'}
          className="self-start"
        />
      </section>

      {/* 4. Appearance (3-state control per Modern Web Guidance) */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="font-serif-display text-lg font-bold m-0">
          {isUiZh ? '外觀主題' : 'Appearance'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="group" aria-label={isUiZh ? '選擇外觀主題' : 'Color scheme'}>
          {(
            [
              {
                id: 'system' as ColorSchemePref,
                Icon: Monitor,
                label: isUiZh
                  ? `跟隨系統（目前${osPrefersDark ? '深色' : '淺色'}）`
                  : `System (${osPrefersDark ? 'Dark' : 'Light'})`,
              },
              { id: 'light' as ColorSchemePref, Icon: Sun, label: isUiZh ? '淺色模式' : 'Light' },
              { id: 'dark' as ColorSchemePref, Icon: Moon, label: isUiZh ? '深色模式' : 'Dark' },
            ]
          ).map(({ id, Icon, label }) => {
            const active = state.settings.colorScheme === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => updateSettings({ colorScheme: id })}
                className="p-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold"
                style={{
                  backgroundColor: active ? 'var(--color-primary-soft)' : 'var(--bg-muted)',
                  border: active ? '2px solid var(--color-primary)' : '1px solid var(--border-subtle)',
                  color: active ? 'var(--color-primary)' : 'var(--text-primary)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Local Data & Backup */}
      <section className="surface-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start gap-2.5">
          <HardDrive className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
          <div>
            <h2 className="font-serif-display text-lg font-bold m-0">
              {isUiZh ? '本機學習資料與備份（Client 端儲存）' : 'Local Data & Backup'}
            </h2>
            <p className="text-xs sm:text-sm m-0 mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? '你的熟練度、錯題本、書籤與模擬考紀錄皆僅儲存在這台裝置瀏覽器的 localStorage（client 端），不會上傳到任何伺服器或 GitHub。如需在手機與電腦之間搬移進度，請使用 JSON 匯出／匯入。'
                : 'Your mastery, mistakes, bookmarks, and exam history live strictly in your browser localStorage (client-side). Nothing is sent to any server. Use JSON export/import to move progress between devices.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '匯出 JSON 備份' : 'Export JSON Backup'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '匯入 JSON 備份' : 'Import JSON Backup'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            aria-label={isUiZh ? '選擇 JSON 備份檔' : 'Select backup JSON file'}
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />

          <button
            type="button"
            onClick={() => setResetDialogOpen(true)}
            className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            style={{ color: 'var(--color-crimson)', borderColor: 'var(--color-crimson)' }}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{isUiZh ? '重置所有學習進度' : 'Reset All Progress'}</span>
          </button>
        </div>

        {importError && (
          <p
            className="text-sm m-0 p-3 rounded-lg"
            style={{ backgroundColor: 'var(--color-crimson-soft)', color: 'var(--color-crimson)' }}
          >
            {importError}
          </p>
        )}
      </section>

      {/* Import Preview Modal */}
      <ModalDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        title={isUiZh ? '確認匯入備份資料？' : 'Confirm Backup Import'}
        dismissLabel={isUiZh ? '取消' : 'Cancel'}
      >
        {pendingImport && (
          <div className="flex flex-col gap-4 text-sm">
            <p className="m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh
                ? '這將會覆蓋目前的本機進度，確定要套用此備份檔案嗎？'
                : 'This will replace your current local progress with the imported backup:'}
            </p>
            <ul className="surface-muted p-3 list-none m-0 flex flex-col gap-1">
              <li>
                {isUiZh ? '州別設定：' : 'State: '}
                <strong>{pendingImport.settings.jurisdictionCode}</strong>
              </li>
              <li>
                {isUiZh ? '已記錄題目數：' : 'Rated questions: '}
                <strong>{Object.keys(pendingImport.mastery).length}</strong>
              </li>
              <li>
                {isUiZh ? '收藏書籤：' : 'Bookmarks: '}
                <strong>{pendingImport.bookmarks.length}</strong> · {isUiZh ? '錯題本：' : 'Mistakes: '}
                <strong>{pendingImport.mistakes.length}</strong>
              </li>
              <li>
                {isUiZh ? '模擬考紀錄：' : 'Mock exams: '}
                <strong>{pendingImport.examHistory.length}</strong>
              </li>
            </ul>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingImport(null)}
                className="btn-secondary px-4 py-2 text-sm"
              >
                {isUiZh ? '取消' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  replaceState(pendingImport);
                  setPendingImport(null);
                  flash(isUiZh ? '備份已成功匯入！' : 'Backup imported successfully!');
                }}
                className="btn-primary px-4 py-2 text-sm"
              >
                {isUiZh ? '確認匯入' : 'Apply Backup'}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Reset Confirmation Modal (Cancel gets autofocus per Modern Web Guidance) */}
      <ModalDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title={isUiZh ? '確定要重置所有學習進度？' : 'Reset All Progress?'}
        dismissLabel={isUiZh ? '取消' : 'Cancel'}
      >
        <div className="flex flex-col gap-4 text-sm">
          <p className="m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {isUiZh
              ? '此操作會清除本機所有熟練度、錯題本、收藏書籤與模擬考紀錄（州別與主題偏好會保留）。建議先匯出 JSON 備份。'
              : 'This clears all mastery ratings, mistakes, bookmarks, and exam history (your state and theme preferences are kept). Consider exporting a backup first.'}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllProgress();
                setResetDialogOpen(false);
                flash(isUiZh ? '已清除所有學習進度。' : 'All study progress has been reset.');
              }}
              className="btn-danger px-4 py-2 text-sm"
            >
              {isUiZh ? '確認清除' : 'Reset Progress'}
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => setResetDialogOpen(false)}
              className="btn-secondary px-4 py-2 text-sm"
            >
              {isUiZh ? '取消' : 'Cancel'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
