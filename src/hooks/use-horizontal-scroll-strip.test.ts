import { describe, expect, it } from 'vitest';
import { STRIP_REVEAL_PAD_PX } from '@/config/scroll-strip';
import { resolveRevealScrollLeft } from '@/hooks/use-horizontal-scroll-strip';

// Four Space pills in 505px of content; only 109px is visible.
const strip = { scrollLeft: 0, clientWidth: 109, scrollWidth: 505 };

describe('resolveRevealScrollLeft', () => {
  it('scrolls forward to an active pill that is hidden on the right', () => {
    const next = resolveRevealScrollLeft(strip, { start: 180, end: 240 });
    expect(next).toBe(240 + STRIP_REVEAL_PAD_PX - strip.clientWidth);
    expect(next + strip.clientWidth).toBeGreaterThanOrEqual(240);
  });

  it('scrolls back to an active pill that is hidden on the left', () => {
    expect(
      resolveRevealScrollLeft(
        { ...strip, scrollLeft: 300 },
        { start: 100, end: 160 },
      ),
    ).toBe(100 - STRIP_REVEAL_PAD_PX);
  });

  it('shows the start of a pill that is wider than the strip', () => {
    expect(resolveRevealScrollLeft(strip, { start: 180, end: 330 })).toBe(
      180 - STRIP_REVEAL_PAD_PX,
    );
  });

  it('scrolls no further than needed in a wider strip', () => {
    expect(
      resolveRevealScrollLeft(
        { scrollLeft: 0, clientWidth: 300, scrollWidth: 505 },
        { start: 280, end: 380 },
      ),
    ).toBe(380 + STRIP_REVEAL_PAD_PX - 300);
  });

  it('stays put when the pill is in view, and at both ends', () => {
    const wide = { scrollLeft: 60, clientWidth: 300, scrollWidth: 505 };
    expect(resolveRevealScrollLeft(wide, { start: 100, end: 200 })).toBe(60);
    expect(resolveRevealScrollLeft(wide, { start: 0, end: 60 })).toBe(0);
    expect(resolveRevealScrollLeft(wide, { start: 440, end: 505 })).toBe(205);
  });

  it('does nothing when everything fits', () => {
    expect(
      resolveRevealScrollLeft(
        { scrollLeft: 0, clientWidth: 600, scrollWidth: 600 },
        { start: 400, end: 500 },
      ),
    ).toBe(0);
  });
});
