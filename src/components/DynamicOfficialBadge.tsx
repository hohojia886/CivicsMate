import { ExternalLink, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ResolvedQuestion } from '../types/civics';
import { officialsData } from '../utils/resolveQuestion';
import { StateSelector } from './StateSelector';

export function DynamicOfficialBadge({ question }: { question: ResolvedQuestion }) {
  const { isUiZh, showZh, activeJurisdiction } = useApp();
  if (!question.dynamicType) return null;

  const isStateLevel =
    question.dynamicType === 'state_senators' ||
    question.dynamicType === 'state_governor' ||
    question.dynamicType === 'state_capital' ||
    question.dynamicType === 'us_representative';

  return (
    <div
      className="rounded-xl p-3 text-xs sm:text-sm flex flex-col gap-2"
      style={{
        backgroundColor: 'var(--color-primary-soft)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--color-primary)' }}>
          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isStateLevel
            ? isUiZh
              ? `動態州別題 · 目前：${activeJurisdiction.nameZh} (${activeJurisdiction.code})`
              : `State-specific · ${activeJurisdiction.nameEn} (${activeJurisdiction.code})`
            : isUiZh
              ? `動態聯邦官員題 · 驗證日 ${officialsData.lastUpdated}`
              : `Current Federal Official · Verified ${officialsData.lastUpdated}`}
        </span>

        {question.officialLookupUrl && (
          <a
            href={question.officialLookupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
            style={{ color: 'var(--color-primary)' }}
          >
            {isUiZh ? '官方查核連結' : 'Official lookup'}
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {isStateLevel && (
        <div className="flex flex-wrap items-center gap-2">
          <span style={{ color: 'var(--text-secondary)' }}>
            {isUiZh ? '切換州別：' : 'Switch state:'}
          </span>
          <StateSelector compact />
        </div>
      )}

      {(showZh ? question.resolvedNoteZh : question.resolvedNoteEn) && (
        <p className="m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {showZh ? question.resolvedNoteZh : question.resolvedNoteEn}
        </p>
      )}
    </div>
  );
}
