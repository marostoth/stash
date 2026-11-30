import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { EASE_IN, EASE_OUT, isTactileMotion } from '@/lib/motion/presets';
import type { MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

/** CSS highlight pulse restarted imperatively on each displayed-text change. */
const FLASH_CLASS = 'stash-total-flash';

export const ROLL_ENTER_TRANSITION = {
  duration: 0.17,
  ease: EASE_OUT,
} as const;

export const ROLL_EXIT_TRANSITION = {
  duration: 0.13,
  ease: EASE_IN,
} as const;

export interface RollingSlot {
  slotKey: string;
  char: string;
  isDigit: boolean;
}

export interface RollingNumberProps {
  /** Numeric value driving directional roll (+1 increase, -1 decrease). */
  value: number;
  /** Optional formatter applied to `value` when `display` is not supplied. */
  format?: (n: number) => string;
  /** Optional pre-formatted display string (e.g. `£309.88` or `£12.00 + $5.00`). */
  display?: string;
  motionMode: MotionMode;
  /** Optional gate (e.g. `fxAmbientWaves`); renders plain text when false. */
  enabled?: boolean;
  /** Optional brief accent highlight pulse when the displayed text changes. */
  flashOnChange?: boolean;
  className?: string;
}

/** Extracts the leading signed/decimal number from a formatted string (ignoring commas). */
export function parseRollingNumericValue(text: string): number {
  const match = text.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

/** Resolves directional roll sign: +1 on increase, -1 on decrease, preserving fallback when unchanged. */
export function computeRollDirection(
  prev: number,
  next: number,
  fallback: 1 | -1 = 1,
): 1 | -1 {
  if (next > prev) return 1;
  if (next < prev) return -1;
  return fallback;
}

/** Formats the rendered text for RollingNumber. */
export function formatRollingText(
  value: number,
  format?: (n: number) => string,
  display?: string,
): string {
  if (display !== undefined) return display;
  return format ? format(value) : String(value);
}

/** Returns true only when directional digit rolling should animate (Tactile & Arcade). */
export function shouldAnimateRollingNumber(
  motionMode: MotionMode,
  enabled = true,
): boolean {
  return enabled && isTactileMotion(motionMode);
}

/**
 * Splits display text into right-anchored slots so currency symbols, commas,
 * decimals, and spaces stay steady while individual digits roll in place.
 */
export function splitRollingSlots(text: string): RollingSlot[] {
  const chars = text.split('');
  return chars.map((char, idx) => ({
    slotKey: `slot-${chars.length - idx}`,
    char,
    isDigit: char >= '0' && char <= '9',
  }));
}

/** Directional enter/exit motion parameters (170ms EASE_OUT in, 130ms EASE_IN out). */
export function resolveRollingDigitMotion(direction: 1 | -1) {
  return {
    initial: { y: direction > 0 ? 5 : -5, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: {
      y: direction > 0 ? -6 : 6,
      opacity: 0,
      transition: ROLL_EXIT_TRANSITION,
    },
    transition: ROLL_ENTER_TRANSITION,
  };
}

/**
 * Lightweight directional rolling counter (`talentsforever.com`-inspired):
 * - Digits slide +5px -> 0 on increase (-5px -> 0 on decrease) over 170ms EASE_OUT;
 *   outgoing digits exit -6px (+6px) over 130ms EASE_IN.
 * - Static characters (£, $, €, commas, decimals, parens) stay anchored.
 * - Never animates on initial mount; instant plain text in Reduced and Off modes.
 */
export function RollingNumber({
  value,
  format,
  display,
  motionMode,
  enabled = true,
  flashOnChange = false,
  className,
}: RollingNumberProps) {
  const text = formatRollingText(value, format, display);
  const prevValueRef = useRef(value);
  const prevTextRef = useRef(text);
  const directionRef = useRef<1 | -1>(1);
  const rootRef = useRef<HTMLSpanElement>(null);
  const animate = shouldAnimateRollingNumber(motionMode, enabled);

  const direction = computeRollDirection(
    prevValueRef.current,
    value,
    directionRef.current,
  );
  directionRef.current = direction;

  useEffect(() => {
    prevValueRef.current = value;
    if (prevTextRef.current === text) return;
    prevTextRef.current = text;
    if (!flashOnChange || !animate) return;
    // Restart the CSS highlight in place. Remounting the digit container
    // (e.g. via a changing `key`) would abort the in-flight digit roll.
    const el = rootRef.current;
    if (!el) return;
    el.classList.remove(FLASH_CLASS);
    void el.offsetWidth;
    el.classList.add(FLASH_CLASS);
  }, [animate, flashOnChange, text, value]);

  if (!animate) {
    return (
      <span className={cn('font-mono tabular-nums', className)}>{text}</span>
    );
  }

  const slots = splitRollingSlots(text);
  const digitMotion = resolveRollingDigitMotion(direction);

  return (
    <span
      ref={rootRef}
      className={cn(
        'inline-flex items-baseline overflow-hidden font-mono tabular-nums leading-none',
        className,
      )}
    >
      {slots.map(({ slotKey, char, isDigit }) => {
        if (!isDigit) {
          return (
            <span key={`${slotKey}-sym`} className="inline-block">
              {char === ' ' ? '\u00A0' : char}
            </span>
          );
        }
        return (
          <span
            key={slotKey}
            className="relative inline-flex h-[1.15em] w-[0.62em] items-center justify-center overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${slotKey}-${char}`}
                initial={digitMotion.initial}
                animate={digitMotion.animate}
                exit={digitMotion.exit}
                transition={digitMotion.transition}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
