import { describe, expect, it, vi } from 'vitest';
import { nextOpener, returnFocusTo } from '@/components/ui/dialog';

function fakeElement(isConnected: boolean) {
  return { isConnected, focus: vi.fn() } as unknown as HTMLElement;
}

describe('dialog focus return (screen finding 4)', () => {
  it('puts focus back on the control that opened the dialog', () => {
    const opener = fakeElement(true);
    expect(returnFocusTo(opener)).toBe(true);
    expect(opener.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('does nothing when the opener is gone from the page', () => {
    const opener = fakeElement(false);
    expect(returnFocusTo(opener)).toBe(false);
    expect(opener.focus).not.toHaveBeenCalled();
  });

  it('does nothing when nothing had focus', () => {
    expect(returnFocusTo(null)).toBe(false);
  });
});

describe('dialog opener (screen finding 4)', () => {
  function fakeActive(tagName: string, floating: boolean) {
    return {
      tagName,
      focus: vi.fn(),
      closest: () => (floating ? {} : null),
    } as unknown as HTMLElement;
  }

  it('takes a focused button outside any dialog', () => {
    const button = fakeActive('BUTTON', false);
    expect(nextOpener(button, null)).toBe(button);
  });

  it('keeps the opener while focus is inside the dialog or a menu', () => {
    const opener = fakeActive('BUTTON', false);
    expect(nextOpener(fakeActive('INPUT', true), opener)).toBe(opener);
  });

  it('forgets the opener when the page itself has focus', () => {
    const opener = fakeActive('BUTTON', false);
    expect(nextOpener(fakeActive('BODY', false), opener)).toBeNull();
    expect(nextOpener(null, opener)).toBeNull();
  });
});
