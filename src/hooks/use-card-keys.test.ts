import { describe, expect, it, vi } from 'vitest';
import { LINK_CARD_KEYSHORTCUTS } from '@/config/card-keys';
import { useCardKeyDown } from '@/hooks/use-card-keys';

const key = (k: string, mods: Partial<Record<string, boolean>> = {}) => ({
  key: k,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  shiftKey: false,
  ...mods,
});

describe('card keys for moving', () => {
  const card = {};
  const event = (k: string, mods: Partial<Record<string, boolean>> = {}) => ({
    ...key(k, mods),
    target: card,
    currentTarget: card,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  });
  const handlers = () => ({
    actions: {
      star: vi.fn(),
      done: vi.fn(),
      edit: vi.fn(),
      note: vi.fn(),
      delete: vi.fn(),
      move: vi.fn(),
    },
    onStep: vi.fn(),
  });
  type CardKeyEvent = Parameters<ReturnType<typeof useCardKeyDown>>[0];
  const press = (h: ReturnType<typeof handlers>, e: ReturnType<typeof event>) =>
    useCardKeyDown('a', h.actions, h.onStep)(e as unknown as CardKeyEvent);

  it('opens the move menu on M, and moves the card on Alt+Up / Alt+Down', () => {
    const h = handlers();
    press(h, event('m'));
    expect(h.actions.move).toHaveBeenCalledTimes(1);
    press(h, event('ArrowUp', { altKey: true }));
    press(h, event('ArrowDown', { altKey: true }));
    expect(h.onStep.mock.calls).toEqual([['up'], ['down']]);
  });

  it('does nothing for M with Ctrl or Cmd, or Alt+Up with Ctrl or Cmd', () => {
    const h = handlers();
    press(h, event('m', { ctrlKey: true }));
    press(h, event('m', { metaKey: true }));
    press(h, event('ArrowUp', { altKey: true, ctrlKey: true }));
    press(h, event('ArrowUp', { altKey: true, metaKey: true }));
    expect(h.actions.move).not.toHaveBeenCalled();
    expect(h.onStep).not.toHaveBeenCalled();
  });

  it('does nothing when the key comes from inside the card (a text box)', () => {
    const h = handlers();
    const inner = { ...event('m'), target: {} };
    press(h, inner);
    press(h, { ...event('ArrowUp', { altKey: true }), target: {} });
    expect(h.actions.move).not.toHaveBeenCalled();
    expect(h.onStep).not.toHaveBeenCalled();
  });

  it('tells screen readers about M and Alt+Up / Alt+Down', () => {
    for (const k of ['M', 'Alt+ArrowUp', 'Alt+ArrowDown']) {
      expect(LINK_CARD_KEYSHORTCUTS.split(' ')).toContain(k);
    }
  });
});
