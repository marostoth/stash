import { describe, expect, it } from 'vitest';
import {
  initialRevealLimit,
  nextRevealLimit,
  REVEAL_BATCH,
} from '@/lib/utils/progressive-reveal';

describe('progressive reveal for big card grids', () => {
  it('shows small changes at once and caps big jumps to one batch', () => {
    expect(initialRevealLimit(0, 5)).toBe(5);
    expect(initialRevealLimit(10, 9)).toBe(9);
    expect(initialRevealLimit(3, 3 + REVEAL_BATCH)).toBe(3 + REVEAL_BATCH);
    expect(initialRevealLimit(0, 48)).toBe(REVEAL_BATCH);
    expect(initialRevealLimit(3, 51)).toBe(3 + REVEAL_BATCH);
  });

  it('reaches the full count in a few frames and never overshoots', () => {
    let limit = initialRevealLimit(0, 48);
    let frames = 0;
    while (limit < 48) {
      limit = nextRevealLimit(limit, 48);
      frames += 1;
    }
    expect(limit).toBe(48);
    expect(frames).toBe(3);
    expect(nextRevealLimit(47, 48)).toBe(48);
  });
});
