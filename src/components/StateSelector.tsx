import { useId } from 'react';
import { useApp } from '../context/AppContext';
import { officialsData } from '../utils/resolveQuestion';

interface StateSelectorProps {
  compact?: boolean;
  label?: string;
}

export function StateSelector({ compact = false, label }: StateSelectorProps) {
  const { state, updateSettings, isUiZh, announce } = useApp();
  const id = useId();

  const states = officialsData.jurisdictions.filter((j) => j.type === 'state');
  const others = officialsData.jurisdictions.filter((j) => j.type !== 'state');

  const handleChange = (code: string) => {
    const found = officialsData.jurisdictions.find((j) => j.code === code);
    // Reset state-specific overrides when changing jurisdiction so stale senator/governor names don't linger
    updateSettings({
      jurisdictionCode: code,
      officialOverrides: {
        ...state.settings.officialOverrides,
        stateGovernor: undefined,
        stateSenators: undefined,
      },
    });
    if (found) {
      announce(
        isUiZh
          ? `已切換居住州別為 ${found.nameZh}（${found.nameEn}）`
          : `Switched state to ${found.nameEn}`
      );
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 min-w-0">
        <label htmlFor={id} className="visually-hidden">
          {label ?? (isUiZh ? '選擇居住州別' : 'Select state or territory')}
        </label>
        <select
          id={id}
          value={state.settings.jurisdictionCode}
          onChange={(e) => handleChange(e.target.value)}
          className="input-field text-xs sm:text-sm py-1.5 pl-2 pr-6 font-medium w-full max-w-[7.5rem] sm:max-w-[11rem] md:max-w-full"
        >
          <optgroup label={isUiZh ? '50 州 (States)' : '50 States'}>
            {states.map((j) => (
              <option key={j.code} value={j.code}>
                {j.code} · {isUiZh ? j.nameZh : j.nameEn}
              </option>
            ))}
          </optgroup>
          <optgroup label={isUiZh ? '特區與屬地 (D.C. & Territories)' : 'D.C. & Territories'}>
            {others.map((j) => (
              <option key={j.code} value={j.code}>
                {j.code} · {isUiZh ? j.nameZh : j.nameEn}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label ?? (isUiZh ? '居住州別／特區（預設紐約州）' : 'State / Territory (Default: New York)')}
      </label>
      <select
        id={id}
        value={state.settings.jurisdictionCode}
        onChange={(e) => handleChange(e.target.value)}
        className="input-field text-sm sm:text-base font-medium w-full"
      >
        <optgroup label={isUiZh ? '50 州 (50 States)' : '50 States'}>
          {states.map((j) => (
            <option key={j.code} value={j.code}>
              {j.nameEn} — {j.nameZh} ({j.code})
            </option>
          ))}
        </optgroup>
        <optgroup label={isUiZh ? '特區與屬地 (D.C. & Territories)' : 'D.C. & Territories'}>
          {others.map((j) => (
            <option key={j.code} value={j.code}>
              {j.nameEn} — {j.nameZh} ({j.code})
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
