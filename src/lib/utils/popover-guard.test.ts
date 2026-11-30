import { describe, expect, it } from 'vitest';
import {
  isKeyEventHandledElsewhere,
  markTooltipEscape,
} from '@/lib/utils/popover-guard';

describe('isKeyEventHandledElsewhere', () => {
  it('is false for a key event nobody handled', () => {
    const event = new Event('keydown', { cancelable: true });
    expect(isKeyEventHandledElsewhere(event)).toBe(false);
  });

  it('is true when a menu, dialog or editor already handled the key', () => {
    const event = new Event('keydown', { cancelable: true });
    event.preventDefault();
    expect(isKeyEventHandledElsewhere(event)).toBe(true);
  });

  it('is false when Esc only closed a tooltip', () => {
    const event = new Event('keydown', { cancelable: true });
    markTooltipEscape(event);
    event.preventDefault();
    expect(isKeyEventHandledElsewhere(event)).toBe(false);
  });
});
