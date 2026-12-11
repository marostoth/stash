import { describe, expect, it } from 'vitest';
import {
  FALLBACK_GLOBAL_COMMANDS,
  formatShortcutTokens,
  resolveShortcutChord,
  SHORTCUT_GROUPS,
  spaceIndexFromKey,
} from '@/lib/shortcuts/shortcut-catalog';

describe('formatShortcutTokens', () => {
  it('splits Windows/Linux + chords cleanly', () => {
    expect(formatShortcutTokens('Alt+Shift+S', 'other')).toEqual([
      'Alt',
      'Shift',
      'S',
    ]);
    expect(formatShortcutTokens('Ctrl+Shift+K', 'other')).toEqual([
      'Ctrl',
      'Shift',
      'K',
    ]);
    expect(formatShortcutTokens('Command+D', 'other')).toEqual(['Ctrl', 'D']);
  });

  it('adapts modifiers and compact symbol strings on macOS', () => {
    expect(formatShortcutTokens('Alt+Shift+S', 'mac')).toEqual(['⌥', '⇧', 'S']);
    expect(formatShortcutTokens('Ctrl+K', 'mac')).toEqual(['⌘', 'K']);
    expect(formatShortcutTokens('⌘⇧S', 'mac')).toEqual(['⌘', '⇧', 'S']);
    expect(formatShortcutTokens('⌥⇧D', 'mac')).toEqual(['⌥', '⇧', 'D']);
    expect(formatShortcutTokens('⌘⇧S', 'other')).toEqual([
      'Ctrl',
      'Shift',
      'S',
    ]);
  });

  it('returns an empty array for empty or unassigned shortcuts', () => {
    expect(formatShortcutTokens('', 'other')).toEqual([]);
    expect(formatShortcutTokens('   ', 'mac')).toEqual([]);
  });
});

describe('SHORTCUT_GROUPS catalog integrity', () => {
  it('contains well-formed groups with non-empty labels and keys', () => {
    expect(SHORTCUT_GROUPS.length).toBe(4);

    const seenIds = new Set<string>();
    for (const group of SHORTCUT_GROUPS) {
      expect(group.title.trim().length).toBeGreaterThan(0);
      expect(group.items.length).toBeGreaterThan(0);

      for (const item of group.items) {
        expect(seenIds.has(item.id)).toBe(false);
        seenIds.add(item.id);
        expect(item.label.trim().length).toBeGreaterThan(0);
        expect(item.keys.length).toBeGreaterThan(0);
        for (const key of item.keys) {
          expect(key.trim().length).toBeGreaterThan(0);
        }
      }
    }

    expect(FALLBACK_GLOBAL_COMMANDS.length).toBeGreaterThanOrEqual(2);
    for (const cmd of FALLBACK_GLOBAL_COMMANDS) {
      expect(cmd.name.trim().length).toBeGreaterThan(0);
      expect(cmd.description.trim().length).toBeGreaterThan(0);
      expect(
        formatShortcutTokens(cmd.shortcut, 'other').length,
      ).toBeGreaterThan(0);
    }
  });
});

describe('resolveShortcutChord (tooltip keys)', () => {
  it('reads keys and joiner from a catalog row', () => {
    expect(resolveShortcutChord('focus-search', undefined, 'other')).toEqual({
      tokens: ['/', 'Ctrl+K'],
      joiner: '/',
    });
    expect(resolveShortcutChord('focus-search', undefined, 'mac')).toEqual({
      tokens: ['/', '⌘K'],
      joiner: '/',
    });
    expect(resolveShortcutChord('clear-or-close', undefined, 'other')).toEqual({
      tokens: ['Esc'],
      joiner: '+',
    });
  });

  it('prefers explicit keys and adapts them to the platform', () => {
    expect(resolveShortcutChord(undefined, ['Ctrl+Enter'], 'mac')).toEqual({
      tokens: ['⌘Enter'],
      joiner: '+',
    });
    expect(resolveShortcutChord(undefined, ['Ctrl+E'], 'other')).toEqual({
      tokens: ['Ctrl+E'],
      joiner: '+',
    });
  });

  it('returns null when there is nothing to show', () => {
    expect(resolveShortcutChord('no-such-row', undefined, 'other')).toBeNull();
    expect(resolveShortcutChord(undefined, undefined, 'other')).toBeNull();
    expect(resolveShortcutChord(undefined, [], 'other')).toBeNull();
  });
});

describe('spaceIndexFromKey (1–9 Space switch)', () => {
  const press = (key: string, code: string, extra = {}) => ({
    key,
    code,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...extra,
  });

  it('works on UK / US layouts and the number pad', () => {
    expect(spaceIndexFromKey(press('3', 'Digit3'))).toBe(2);
    expect(spaceIndexFromKey(press('1', 'Numpad1'))).toBe(0);
    expect(spaceIndexFromKey(press('9', 'Digit9'))).toBe(8);
  });

  it('works on layouts where the top row types letters (Slovak, Czech, French)', () => {
    expect(spaceIndexFromKey(press('š', 'Digit3'))).toBe(2);
    expect(spaceIndexFromKey(press('"', 'Digit3'))).toBe(2);
  });

  it('ignores 0, letters and modifier chords', () => {
    expect(spaceIndexFromKey(press('0', 'Digit0'))).toBeNull();
    expect(spaceIndexFromKey(press('a', 'KeyA'))).toBeNull();
    expect(
      spaceIndexFromKey(press('3', 'Digit3', { ctrlKey: true })),
    ).toBeNull();
    expect(
      spaceIndexFromKey(press('3', 'Digit3', { altKey: true })),
    ).toBeNull();
  });

  it('ignores Shift+1 and number pad arrows with NumLock off', () => {
    expect(
      spaceIndexFromKey(press('!', 'Digit1', { shiftKey: true })),
    ).toBeNull();
    expect(spaceIndexFromKey(press('ArrowDown', 'Numpad2'))).toBeNull();
    expect(spaceIndexFromKey(press('PageDown', 'Numpad3'))).toBeNull();
    expect(spaceIndexFromKey(press('Clear', 'Numpad5'))).toBeNull();
  });
});
