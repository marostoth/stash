import { describe, expect, it } from 'vitest';
import {
  computeRollDirection,
  formatRollingText,
  parseRollingNumericValue,
  ROLL_ENTER_TRANSITION,
  ROLL_EXIT_TRANSITION,
  resolveRollingDigitMotion,
  shouldAnimateRollingNumber,
  splitRollingSlots,
} from '@/components/ui/rolling-number';
import { EASE_IN, EASE_OUT } from '@/lib/motion/presets';

describe('RollingNumber helpers', () => {
  it('computes directional roll sign for increases, decreases, and unchanged values', () => {
    expect(computeRollDirection(10, 11)).toBe(1);
    expect(computeRollDirection(11, 10)).toBe(-1);
    expect(computeRollDirection(10, 10, -1)).toBe(-1);
    expect(computeRollDirection(10, 10, 1)).toBe(1);
  });

  it('formats numeric values, custom formatters, and currency display overrides', () => {
    expect(formatRollingText(97)).toBe('97');
    expect(formatRollingText(12, (n) => `(${n})`)).toBe('(12)');
    expect(formatRollingText(309.88, undefined, '£309.88')).toBe('£309.88');
    expect(parseRollingNumericValue('£309.88')).toBeCloseTo(309.88, 5);
    expect(parseRollingNumericValue('$1,249.50')).toBeCloseTo(1249.5, 5);
  });

  it('keeps currency symbols and separators static while right-anchoring digit slots', () => {
    const slots = splitRollingSlots('£309.88');
    expect(slots).toEqual([
      { slotKey: 'slot-7', char: '£', isDigit: false },
      { slotKey: 'slot-6', char: '3', isDigit: true },
      { slotKey: 'slot-5', char: '0', isDigit: true },
      { slotKey: 'slot-4', char: '9', isDigit: true },
      { slotKey: 'slot-3', char: '.', isDigit: false },
      { slotKey: 'slot-2', char: '8', isDigit: true },
      { slotKey: 'slot-1', char: '8', isDigit: true },
    ]);
  });

  it('maps increase vs decrease to ±5px enter (170ms EASE_OUT) and ∓6px exit (130ms EASE_IN)', () => {
    const up = resolveRollingDigitMotion(1);
    expect(up.initial).toEqual({ y: 5, opacity: 0 });
    expect(up.animate).toEqual({ y: 0, opacity: 1 });
    expect(up.exit).toEqual({
      y: -6,
      opacity: 0,
      transition: ROLL_EXIT_TRANSITION,
    });
    expect(up.transition).toEqual(ROLL_ENTER_TRANSITION);
    expect(up.transition).toEqual({ duration: 0.17, ease: EASE_OUT });
    expect(up.exit.transition).toEqual({ duration: 0.13, ease: EASE_IN });

    const down = resolveRollingDigitMotion(-1);
    expect(down.initial).toEqual({ y: -5, opacity: 0 });
    expect(down.exit.y).toBe(6);
  });

  it('respects motionMode (instant plain text in reduced/off or when disabled)', () => {
    expect(shouldAnimateRollingNumber('tactile')).toBe(true);
    expect(shouldAnimateRollingNumber('arcade')).toBe(true);
    expect(shouldAnimateRollingNumber('tactile', false)).toBe(false);
    expect(shouldAnimateRollingNumber('reduced')).toBe(false);
    expect(shouldAnimateRollingNumber('off')).toBe(false);
  });
});
