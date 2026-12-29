import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isTtsSupported, speakText, stopSpeaking } from '../utils/speech';

interface TtsButtonProps {
  text: string;
  label?: string;
  rateOverride?: number;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export function TtsButton({
  text,
  label,
  rateOverride,
  variant = 'secondary',
  className = '',
}: TtsButtonProps) {
  const { state, isUiZh } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const supported = isTtsSupported();

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  if (!supported) return null;

  const handleClick = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speakText(text, {
      rate: rateOverride ?? state.settings.speechRate,
      voiceURI: state.settings.voiceURI || undefined,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`${variant === 'primary' ? 'btn-primary' : 'btn-secondary'} inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm ${className}`}
      aria-pressed={speaking}
      aria-label={speaking ? (isUiZh ? '停止朗讀' : 'Stop audio') : (label ?? (isUiZh ? '朗讀英文' : 'Play audio'))}
    >
      {speaking ? (
        <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
      ) : (
        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {label && <span>{speaking ? (isUiZh ? '停止' : 'Stop') : label}</span>}
    </button>
  );
}

export function SpeedSelector() {
  const { state, updateSettings, isUiZh } = useApp();
  const speeds: (0.75 | 1 | 1.15)[] = [0.75, 1, 1.15];

  return (
    <div
      className="inline-flex items-center rounded-lg p-0.5"
      style={{ backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}
      role="group"
      aria-label={isUiZh ? '語音朗讀速度' : 'Speech speed'}
    >
      {speeds.map((s) => {
        const active = state.settings.speechRate === s;
        return (
          <button
            key={s}
            type="button"
            onClick={() => updateSettings({ speechRate: s })}
            aria-pressed={active}
            className="px-2.5 py-1 text-xs font-semibold rounded-md transition-colors"
            style={{
              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
              color: active ? 'var(--color-primary)' : 'var(--text-secondary)',
              boxShadow: active ? '0 1px 2px rgb(0 0 0 / 0.1)' : 'none',
            }}
          >
            {s === 1 ? '1.0x' : `${s}x`}
          </button>
        );
      })}
    </div>
  );
}
