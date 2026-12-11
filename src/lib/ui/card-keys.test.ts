import { describe, expect, it } from 'vitest';
import { SHORTCUT_GROUPS } from '@/lib/shortcuts/shortcut-catalog';
import {
  cardActionForKey,
  focusAfterDelete,
  nextCardIndex,
  rovingTabIndex,
} from '@/lib/ui/card-keys';

// Spec 002, acceptance checks.
const key = (k: string, mods: Partial<KeyboardEvent> = {}) => ({
  key: k,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...mods,
});

describe('nextCardIndex', () => {
  it('moves forward with ArrowRight / ArrowDown and back with ArrowLeft / ArrowUp', () => {
    expect(nextCardIndex(1, 5, 'ArrowRight')).toBe(2);
    expect(nextCardIndex(1, 5, 'ArrowDown')).toBe(2);
    expect(nextCardIndex(1, 5, 'ArrowLeft')).toBe(0);
    expect(nextCardIndex(1, 5, 'ArrowUp')).toBe(0);
  });

  it('wraps at both ends, and Home / End go to the first and last card', () => {
    expect(nextCardIndex(4, 5, 'ArrowRight')).toBe(0);
    expect(nextCardIndex(0, 5, 'ArrowLeft')).toBe(4);
    expect(nextCardIndex(3, 5, 'Home')).toBe(0);
    expect(nextCardIndex(1, 5, 'End')).toBe(4);
  });

  it('starts at the first card (or the last, going back) when no card is current', () => {
    expect(nextCardIndex(-1, 5, 'ArrowDown')).toBe(0);
    expect(nextCardIndex(-1, 5, 'ArrowUp')).toBe(4);
  });

  it('gives nothing for other keys or an empty board', () => {
    expect(nextCardIndex(1, 5, 'Tab')).toBeNull();
    expect(nextCardIndex(0, 0, 'ArrowDown')).toBeNull();
  });
});

describe('cardActionForKey', () => {
  it('maps S, D, E, N and Delete to their action on a link card', () => {
    expect(cardActionForKey(key('s'), false)).toBe('star');
    expect(cardActionForKey(key('D'), false)).toBe('done');
    expect(cardActionForKey(key('e'), false)).toBe('edit');
    expect(cardActionForKey(key('n'), false)).toBe('note');
    expect(cardActionForKey(key('Delete'), false)).toBe('delete');
  });

  it('runs nothing when Ctrl, Alt or Cmd is held', () => {
    expect(cardActionForKey(key('s', { ctrlKey: true }), false)).toBeNull();
    expect(cardActionForKey(key('d', { altKey: true }), false)).toBeNull();
    expect(cardActionForKey(key('e', { metaKey: true }), false)).toBeNull();
  });

  it('runs nothing for other keys', () => {
    expect(cardActionForKey(key('x'), false)).toBeNull();
    expect(cardActionForKey(key('Enter'), false)).toBeNull();
  });

  it('runs no letter key on a note card', () => {
    for (const k of ['s', 'd', 'e', 'n']) {
      expect(cardActionForKey(key(k), true)).toBeNull();
    }
  });
});

describe('focusAfterDelete', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];

  it('goes to the next card', () => {
    expect(focusAfterDelete(ids, 'b')).toBe('c');
  });

  it('goes to the card before when the last one is deleted', () => {
    expect(focusAfterDelete(ids, 'e')).toBe('d');
  });

  it('gives nothing (the search box) when the only card is deleted', () => {
    expect(focusAfterDelete(['a'], 'a')).toBeNull();
  });
});

describe('rovingTabIndex', () => {
  it('gives exactly one card a Tab stop', () => {
    const stops = ['a', 'b', 'c'].map((id) => rovingTabIndex(id, 'b'));
    expect(stops).toEqual([-1, 0, -1]);
  });
});

describe('Keyboard Shortcuts panel', () => {
  it('lists the card keys in an "On a card" group', () => {
    const group = SHORTCUT_GROUPS.find((g) => g.title === 'On a card');
    const keys = group?.items.flatMap((item) => item.keys) ?? [];
    for (const k of ['S', 'D', 'E', 'N', 'Delete', 'Home', 'End']) {
      expect(keys).toContain(k);
    }
  });
});
