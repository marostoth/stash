import { describe, expect, it } from 'vitest';
import {
  getContrastRatio,
  mixHexSrgb,
  pickMutedTextPercent,
  resolveThemeColorHex,
  WCAG_AA_TEXT_RATIO,
} from '@/lib/themes/contrast';
import {
  BUILT_IN_THEMES,
  buildThemeFromCoreTokens,
} from '@/lib/themes/presets';

function hex(value: string): string {
  const resolved = resolveThemeColorHex(value);
  if (!resolved) throw new Error(`Cannot resolve theme color "${value}"`);
  return resolved;
}

describe('theme color helpers', () => {
  it('mixes like CSS color-mix in srgb', () => {
    expect(mixHexSrgb('#FFFFFF', '#000000', 0.5)).toBe('#808080');
    expect(mixHexSrgb('#FF0000', '#0000FF', 1)).toBe('#FF0000');
    expect(mixHexSrgb('nope', '#000000', 0.5)).toBeNull();
  });

  it('resolves hex and the color-mix form the presets use', () => {
    expect(resolveThemeColorHex('#abc')).toBe('#AABBCC');
    expect(
      resolveThemeColorHex('color-mix(in srgb, #FFFFFF 50%, #000000)'),
    ).toBe('#808080');
    expect(resolveThemeColorHex('var(--x)')).toBeNull();
  });

  it('keeps 58% when that already reads well', () => {
    expect(pickMutedTextPercent('#FFFFFF', '#000000', ['#000000'])).toBe(58);
  });

  it('raises the mix until muted text reaches 4.5:1', () => {
    const pct = pickMutedTextPercent('#2A221C', '#F5EFE6', ['#F5EFE6']);
    expect(pct).toBeGreaterThan(58);
    const muted = mixHexSrgb('#2A221C', '#F5EFE6', pct / 100) ?? '';
    expect(getContrastRatio(muted, '#F5EFE6')).toBeGreaterThanOrEqual(
      WCAG_AA_TEXT_RATIO,
    );
  });

  it('gives custom themes readable muted text too', () => {
    const theme = buildThemeFromCoreTokens({
      id: 'low-contrast',
      name: 'Low contrast',
      isBuiltIn: false,
      core: {
        canvas: '#F2F4F0',
        surface: '#FBFDF9',
        accent: '#3B7A57',
        text: '#1D261F',
        border: '#D5DDD2',
      },
      cardRadius: 'standard',
      backdropStyle: 'flat',
    });
    const muted = hex(theme.colors.textMuted);
    for (const bg of [theme.colors.canvas, theme.colors.card]) {
      expect(getContrastRatio(muted, hex(bg))).toBeGreaterThanOrEqual(
        WCAG_AA_TEXT_RATIO,
      );
    }
  });
});

describe('built-in theme contrast (WCAG AA, small text)', () => {
  for (const theme of BUILT_IN_THEMES) {
    it(`${theme.name}: muted and accent text read at 4.5:1`, () => {
      const c = theme.colors;
      const backgrounds = [c.canvas, c.card, c.panel].map(hex);
      for (const bg of backgrounds) {
        expect(
          getContrastRatio(hex(c.textMuted), bg),
          `muted on ${bg}`,
        ).toBeGreaterThanOrEqual(WCAG_AA_TEXT_RATIO);
        expect(
          getContrastRatio(hex(c.text), bg),
          `text on ${bg}`,
        ).toBeGreaterThanOrEqual(WCAG_AA_TEXT_RATIO);
      }
      for (const bg of [c.canvas, c.card].map(hex)) {
        expect(
          getContrastRatio(hex(c.accent), bg),
          `accent on ${bg}`,
        ).toBeGreaterThanOrEqual(WCAG_AA_TEXT_RATIO);
      }
      expect(
        getContrastRatio(hex(c.accentFg), hex(c.accent)),
        'text on accent buttons',
      ).toBeGreaterThanOrEqual(WCAG_AA_TEXT_RATIO);
    });
  }
});
