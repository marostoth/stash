import { describe, expect, it } from 'vitest';
import {
  MOTION_OPTIONS,
  motionBadge,
} from '@/components/settings/effects-panel';
import { acceptButtonLabel } from '@/components/workbench/triage-modal';
import { DEFAULT_SETTINGS } from '@/lib/types/stash';

describe('Motion Feel "Default" badge', () => {
  it('sits only on the real default motion mode', () => {
    const withDefault = MOTION_OPTIONS.filter(
      (opt) => motionBadge(opt) === 'Default',
    ).map((opt) => opt.id);
    expect(withDefault).toEqual([DEFAULT_SETTINGS.motionMode]);
  });
});

describe('Auto-Categorize accept button', () => {
  it('says what it will do, with no "All"', () => {
    expect(acceptButtonLabel(1, 0)).toBe('Move 1 link');
    expect(acceptButtonLabel(3, 0)).toBe('Move 3 links');
    expect(acceptButtonLabel(0, 1)).toBe('Delete 1 link');
    expect(acceptButtonLabel(0, 2)).toBe('Delete 2 links');
    expect(acceptButtonLabel(3, 1)).toBe('Move 3, delete 1');
    expect(acceptButtonLabel(0, 0)).toBe('Move 0 links');
  });
});
