import { describe, expect, it } from 'vitest';
import {
  createDefaultState,
  exportBackupJson,
  parseAndValidateBackupJson,
} from '../utils/storage';

describe('storage & backup validation', () => {
  it('defaults to New York (NY) and Chinese translations enabled', () => {
    const def = createDefaultState();
    expect(def.settings.jurisdictionCode).toBe('NY');
    expect(def.settings.showChineseTranslation).toBe(true);
    expect(def.settings.realisticEnglishOnly).toBe(false);
  });

  it('roundtrips valid state through JSON export/import', () => {
    const state = createDefaultState();
    state.settings.jurisdictionCode = 'CA';
    state.settings.representativeName = 'Nancy Pelosi';
    state.mastery[1] = 'mastered';
    state.bookmarks = [2, 38];
    state.mistakes = [48];

    const exported = exportBackupJson(state);
    const parsed = parseAndValidateBackupJson(exported);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.settings.jurisdictionCode).toBe('CA');
      expect(parsed.state.settings.representativeName).toBe('Nancy Pelosi');
      expect(parsed.state.mastery[1]).toBe('mastered');
      expect(parsed.state.bookmarks).toEqual([2, 38]);
      expect(parsed.state.mistakes).toEqual([48]);
    }
  });

  it('rejects malformed or incompatible JSON backups safely', () => {
    expect(parseAndValidateBackupJson('{not valid json').ok).toBe(false);
    expect(parseAndValidateBackupJson('{"version": 99}').ok).toBe(false);
    expect(parseAndValidateBackupJson('{"version": 1}').ok).toBe(false);
  });
});
