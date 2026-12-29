import type { ReactNode } from 'react';
import {
  BookOpenCheck,
  ClipboardCheck,
  Eye,
  EyeOff,
  Home,
  Languages,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { RouteId } from '../types/civics';
import { StateSelector } from './StateSelector';

const NAV_ITEMS: { id: RouteId; zh: string; en: string; Icon: typeof Home }[] = [
  { id: 'home', zh: '總覽', en: 'Home', Icon: Home },
  { id: 'study', zh: '學習模式', en: 'Study', Icon: BookOpenCheck },
  { id: 'exam', zh: '考試模式', en: 'Exam', Icon: ClipboardCheck },
  { id: 'english', zh: '英文讀寫', en: 'English', Icon: Languages },
  { id: 'settings', zh: '設定', en: 'Settings', Icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { state, route, navigate, isUiZh, updateSettings, toggleQuickTheme, announcement } = useApp();
  const realistic = state.settings.realisticEnglishOnly;

  const toggleRealistic = () => {
    updateSettings({ realisticEnglishOnly: !realistic });
  };

  return (
    <div className="civic-app-shell flex flex-col md:flex-row">
      <a href="#main-content" className="skip-link visually-hidden">
        {isUiZh ? '跳到主要內容' : 'Skip to main content'}
      </a>

      {/* Desktop Left Sidebar */}
      <aside
        className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-[100dvh] p-4 gap-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5 px-1">
          <img
            src="./favicon.svg"
            alt=""
            className="w-9 h-9 rounded-lg shrink-0"
            width={36}
            height={36}
          />
          <div className="min-w-0">
            <div className="font-serif-display font-bold text-lg leading-tight" style={{ color: 'var(--color-primary)' }}>
              CivicsMate
            </div>
            <div className="text-xs leading-tight" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? '2025 美國公民備考' : '2025 USCIS Prep'}
            </div>
          </div>
        </div>

        <nav aria-label={isUiZh ? '主導覽' : 'Primary'}>
          <ul className="flex flex-col gap-1.5 list-none m-0 p-0">
            {NAV_ITEMS.map(({ id, zh, en, Icon }) => {
              const active = route === id;
              return (
                <li key={id}>
                  <a
                    href={id === 'home' ? '#/' : `#/${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold no-underline transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--color-primary-soft)' : 'transparent',
                      color: active ? 'var(--color-primary)' : 'var(--text-primary)',
                    }}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{isUiZh ? zh : en}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-2.5 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold px-1" style={{ color: 'var(--text-secondary)' }}>
              {isUiZh ? '目前州別' : 'Active State'}
            </span>
            <StateSelector compact />
          </div>

          <button
            type="button"
            onClick={toggleRealistic}
            aria-pressed={realistic}
            className="btn-secondary flex items-center justify-between gap-2 px-3 py-2 text-xs"
            style={{
              backgroundColor: realistic ? 'var(--color-primary)' : 'var(--bg-surface)',
              color: realistic ? 'var(--color-primary-ink)' : 'var(--text-primary)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              {realistic ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              <span>{realistic ? 'English-Only ON' : isUiZh ? '純英文擬真模式' : 'English-Only'}</span>
            </span>
            <span className="font-bold">{realistic ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={toggleQuickTheme}
            className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs"
          >
            <span className="theme-opt-light">
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span>{isUiZh ? '切換深色外觀' : 'Switch to dark theme'}</span>
            </span>
            <span className="theme-opt-dark">
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>{isUiZh ? '切換淺色外觀' : 'Switch to light theme'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="mobile-top-bar md:hidden flex items-center justify-between gap-2">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="inline-flex items-center gap-2 no-underline shrink-0"
          style={{ color: 'var(--color-primary)' }}
        >
          <img src="./favicon.svg" alt="" className="w-7 h-7 rounded-md" width={28} height={28} />
          <span className="font-serif-display font-bold text-base">CivicsMate</span>
        </a>

        <div className="flex items-center gap-1.5 min-w-0">
          <StateSelector compact />
          <button
            type="button"
            onClick={toggleRealistic}
            aria-pressed={realistic}
            aria-label={isUiZh ? '切換純英文擬真模式' : 'Toggle English-only realistic mode'}
            className="btn-secondary px-2 py-1.5 inline-flex items-center justify-center shrink-0"
            style={{
              backgroundColor: realistic ? 'var(--color-primary)' : 'var(--bg-surface)',
              color: realistic ? 'var(--color-primary-ink)' : 'var(--text-primary)',
            }}
          >
            {realistic ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 min-w-0 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 md:pt-8 pb-28 md:pb-12"
      >
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label={isUiZh ? '行動導覽' : 'Mobile'}
        className="mobile-bottom-nav md:hidden"
      >
        <ul className="grid grid-cols-5 gap-0.5 list-none m-0 p-0">
          {NAV_ITEMS.map(({ id, zh, en, Icon }) => {
            const active = route === id;
            return (
              <li key={id} className="min-w-0">
                <a
                  href={id === 'home' ? '#/' : `#/${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className="flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-lg no-underline text-[11px] font-semibold leading-tight"
                  style={{
                    backgroundColor: active ? 'var(--color-primary-soft)' : 'transparent',
                    color: active ? 'var(--color-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="text-center">{isUiZh ? zh : en}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Centralized Polite Live Region */}
      <div role="status" aria-live="polite" aria-atomic="true" className="visually-hidden">
        {announcement}
      </div>
    </div>
  );
}
