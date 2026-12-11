import { Accessibility } from '@dnd-kit/dom';
import { describe, expect, it } from 'vitest';
import { DRAG_HANDLE_HINT, MOVE_MESSAGES } from '@/config/card-move';
import { workbenchPlugins } from '@/lib/dnd/workbench-sensors';
import { SHORTCUT_GROUPS } from '@/lib/shortcuts/shortcut-catalog';
import type { Collection, Space } from '@/lib/types/stash';
import {
  moveStepForKey,
  moveTargetGroups,
  reorderBlock,
  stepTargetIndex,
} from '@/lib/ui/card-move';

const key = (k: string, mods: Partial<Record<string, boolean>> = {}) => ({
  key: k,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  shiftKey: false,
  ...mods,
});

describe('moveStepForKey', () => {
  it('maps Alt+ArrowUp to up and Alt+ArrowDown to down', () => {
    expect(moveStepForKey(key('ArrowUp', { altKey: true }))).toBe('up');
    expect(moveStepForKey(key('ArrowDown', { altKey: true }))).toBe('down');
  });

  it('moves nothing without Alt, or with Ctrl, Cmd or Shift also held', () => {
    expect(moveStepForKey(key('ArrowUp'))).toBeNull();
    expect(
      moveStepForKey(key('ArrowUp', { altKey: true, ctrlKey: true })),
    ).toBeNull();
    expect(
      moveStepForKey(key('ArrowDown', { altKey: true, metaKey: true })),
    ).toBeNull();
    expect(
      moveStepForKey(key('ArrowDown', { altKey: true, shiftKey: true })),
    ).toBeNull();
  });

  it('never uses Alt+Left or Alt+Right (Chrome Back and Forward)', () => {
    expect(moveStepForKey(key('ArrowLeft', { altKey: true }))).toBeNull();
    expect(moveStepForKey(key('ArrowRight', { altKey: true }))).toBeNull();
  });
});

describe('stepTargetIndex', () => {
  it('gives one place earlier or later', () => {
    expect(stepTargetIndex(1, 3, 'up')).toBe(0);
    expect(stepTargetIndex(1, 3, 'down')).toBe(2);
  });

  it('gives nothing at the top or bottom (no wrap)', () => {
    expect(stepTargetIndex(0, 3, 'up')).toBeNull();
    expect(stepTargetIndex(2, 3, 'down')).toBeNull();
    expect(stepTargetIndex(-1, 3, 'down')).toBeNull();
  });
});

describe('reorderBlock', () => {
  const none = { filtering: false, sorted: false, hiddenDone: false };

  it('allows reorder when nothing blocks it', () => {
    expect(reorderBlock(none)).toBeNull();
  });

  it('blocks reorder while a search or filter is on, the collection sorts itself, or done items are hidden', () => {
    expect(reorderBlock({ ...none, filtering: true })).toBe('filtering');
    expect(reorderBlock({ ...none, sorted: true })).toBe('sorted');
    expect(reorderBlock({ ...none, hiddenDone: true })).toBe('hidden-done');
  });
});

describe('moveTargetGroups', () => {
  const space = (id: string, name: string, order: number): Space =>
    ({ id, name, order }) as Space;
  const col = (
    id: string,
    name: string,
    spaceId: string,
    order: number,
  ): Collection => ({ id, name, spaceId, order }) as Collection;

  it('lists every collection grouped by Space, without the card’s own', () => {
    const groups = moveTargetGroups(
      [space('work', 'Work', 0), space('home', 'Home', 1)],
      [
        col('shop', 'Shopping', 'work', 1),
        col('read', 'Reading', 'work', 0),
        col('rec', 'Recipes', 'home', 0),
      ],
      'read',
    );
    expect(
      groups.map((g) => [g.space.name, g.collections.map((c) => c.name)]),
    ).toEqual([
      ['Work', ['Shopping']],
      ['Home', ['Recipes']],
    ]);
  });

  it('drops a Space with no other collection', () => {
    const groups = moveTargetGroups(
      [space('work', 'Work', 0), space('home', 'Home', 1)],
      [col('read', 'Reading', 'work', 0), col('rec', 'Recipes', 'home', 0)],
      'read',
    );
    expect(groups.map((g) => g.space.name)).toEqual(['Home']);
  });
});

describe('move messages', () => {
  it('says the new place, the total and the collection', () => {
    expect(MOVE_MESSAGES.cardPlace(3, 8, 'Reading')).toBe(
      'Moved to place 3 of 8 in Reading',
    );
    expect(MOVE_MESSAGES.collectionPlace('Reading', 2, 5)).toBe(
      'Moved Reading to place 2 of 5',
    );
  });
});

describe('Keyboard Shortcuts panel', () => {
  it('lists M, Alt+↑ and Alt+↓ in the "On a card" group', () => {
    const group = SHORTCUT_GROUPS.find((g) => g.title === 'On a card');
    const keys = group?.items.flatMap((item) => item.keys) ?? [];
    for (const k of ['M', 'Alt', '↑', '↓']) {
      expect(keys).toContain(k);
    }
  });
});

describe('drag library keyboard mode', () => {
  it('is off: the board sensors hold no KeyboardSensor', () => {
    const source = Object.values(
      import.meta.glob<string>('/src/lib/dnd/workbench-sensors.ts', {
        query: '?raw',
        import: 'default',
        eager: true,
      }),
    )[0];
    expect(source).toBeTruthy();
    expect(source).not.toMatch(/KeyboardSensor/);
  });
});

describe('drag handle hint for screen readers', () => {
  it('replaces the "press the space bar" hint and keeps the other plugins', () => {
    const other = { name: 'other plugin' };
    const result = workbenchPlugins([Accessibility, other] as const);
    expect(result[1]).toBe(other);
    expect(result[0]).not.toBe(Accessibility);
    expect(result[0]).toMatchObject({
      plugin: Accessibility,
      options: { screenReaderInstructions: { draggable: DRAG_HANDLE_HINT } },
    });
    expect(DRAG_HANDLE_HINT).not.toMatch(/space bar/i);
  });
});
