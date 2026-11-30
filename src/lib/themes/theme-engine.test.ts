import { describe, expect, it, vi } from 'vitest';
import {
  BUILT_IN_THEMES,
  OSCILLOSCOPE_THEME,
} from '@/lib/themes/built-in-themes';
import { getContrastRatio } from '@/lib/themes/contrast';
import {
  applyThemeToDocument,
  getAllThemes,
  NOTE_SCRIM_DARK,
  NOTE_SCRIM_LIGHT,
  resolveNoteScrimColor,
  resolveTheme,
  resolveWarningColor,
  WARNING_COLOR_DARK,
  WARNING_COLOR_LIGHT,
} from '@/lib/themes/theme-engine';
import type { ThemeDefinition } from '@/lib/types/stash';

describe('theme-engine', () => {
  it('ships all twelve built-in themes with oscilloscope as default fallback and readable contrast', () => {
    expect(BUILT_IN_THEMES.map((t) => t.id)).toEqual([
      'oscilloscope',
      'clean-dark',
      'clean-light',
      'amber-phosphor',
      'midnight-indigo',
      'warm-paper',
      'nordic-frost',
      'catppuccin-mocha',
      'rose-pine',
      'tokyo-night',
      'gruvbox-warm',
      'sage-editorial',
    ]);
    expect(resolveTheme('non-existent-theme').id).toBe(OSCILLOSCOPE_THEME.id);
    expect(OSCILLOSCOPE_THEME.backdropStyle).toBe('ambient-glow');
    expect(resolveTheme('clean-light').mode).toBe('light');
    expect(resolveTheme('warm-paper').mode).toBe('light');
    expect(resolveTheme('sage-editorial').mode).toBe('light');
    expect(resolveTheme('amber-phosphor').backdropStyle).toBe('dot-matrix');
    expect(resolveTheme('nordic-frost').backdropStyle).toBe('vignette');
    expect(resolveTheme('catppuccin-mocha').backdropStyle).toBe('mesh-glow');
    expect(resolveTheme('gruvbox-warm').backdropStyle).toBe('noise-grain');

    for (const theme of BUILT_IN_THEMES) {
      expect(
        getContrastRatio(theme.colors.text, theme.colors.card),
      ).toBeGreaterThanOrEqual(7);
      expect(
        getContrastRatio(theme.colors.accentFg, theme.colors.accent),
      ).toBeGreaterThanOrEqual(4.4);
    }
  });

  it('applies theme default backdrop or honors an explicit backdrop override', () => {
    const props = new Map<string, string>();
    const fakeRoot = {
      dataset: {} as Record<string, string>,
      style: {
        colorScheme: '',
        setProperty: (key: string, value: string) => {
          props.set(key, value);
        },
      },
    } as unknown as HTMLElement;

    applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'theme');
    expect(fakeRoot.dataset.backdrop).toBe('ambient-glow');

    applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'mesh-glow');
    expect(fakeRoot.dataset.backdrop).toBe('mesh-glow');

    applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'flat');
    expect(fakeRoot.dataset.backdrop).toBe('flat');
  });

  it('merges custom themes without letting custom IDs override built-in themes', () => {
    const custom: ThemeDefinition = {
      ...OSCILLOSCOPE_THEME,
      id: 'amber-crt',
      name: 'Amber CRT',
      isBuiltIn: false,
    };
    const collision: ThemeDefinition = {
      ...OSCILLOSCOPE_THEME,
      id: 'oscilloscope',
      name: 'Hijacked',
      isBuiltIn: false,
    };

    const all = getAllThemes([custom, collision]);
    expect(all.map((t) => t.id)).toEqual([
      ...BUILT_IN_THEMES.map((t) => t.id),
      'amber-crt',
    ]);
    expect(resolveTheme('oscilloscope', [collision]).name).toBe('Oscilloscope');
    expect(resolveTheme('amber-crt', [custom]).name).toBe('Amber CRT');
  });

  it('derives mode-aware --stash-warning & --stash-note-scrim tokens and uses View Transitions only when allowed', async () => {
    expect(resolveWarningColor('light')).toBe(WARNING_COLOR_LIGHT);
    expect(resolveWarningColor('dark')).toBe(WARNING_COLOR_DARK);
    expect(resolveNoteScrimColor('light')).toBe(NOTE_SCRIM_LIGHT);
    expect(resolveNoteScrimColor('dark')).toBe(NOTE_SCRIM_DARK);

    const lightTheme = resolveTheme('clean-light');
    expect(
      getContrastRatio(WARNING_COLOR_LIGHT, lightTheme.colors.card),
    ).toBeGreaterThanOrEqual(4.5);

    const props = new Map<string, string>();
    const attrs = new Map<string, string>();
    const switchingTrace: Array<string | undefined> = [];
    const fakeRoot = {
      dataset: { motion: 'tactile' } as Record<string, string>,
      get offsetHeight() {
        switchingTrace.push(attrs.get('data-theme-switching'));
        return 800;
      },
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value);
      },
      removeAttribute: (name: string) => {
        attrs.delete(name);
      },
      style: {
        colorScheme: '',
        setProperty: (key: string, value: string) => {
          props.set(key, value);
        },
      },
    } as unknown as HTMLElement;

    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.reject(new DOMException('Interrupted', 'AbortError')),
        finished: Promise.reject(new DOMException('Interrupted', 'AbortError')),
      };
    });

    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      documentElement: fakeRoot,
      startViewTransition,
    });
    try {
      // Initial boot & default hover-preview path (animate defaults to false): instant flush, no VT
      applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'theme', {
        motionMode: 'tactile',
      });
      expect(props.get('--stash-warning')).toBe(WARNING_COLOR_DARK);
      expect(props.get('--stash-note-scrim')).toBe(NOTE_SCRIM_DARK);
      expect(attrs.has('data-theme-switching')).toBe(false);
      expect(switchingTrace.at(-1)).toBe('true');
      expect(startViewTransition).not.toHaveBeenCalled();

      // Hover preview (animate: false) switches instantly without View Transition
      applyThemeToDocument(lightTheme, fakeRoot, 'theme', {
        animate: false,
        motionMode: 'tactile',
      });
      expect(startViewTransition).not.toHaveBeenCalled();
      expect(attrs.has('data-theme-switching')).toBe(false);

      // Clicking a theme already rendered by hover preview skips redundant View Transition
      applyThemeToDocument(lightTheme, fakeRoot, 'theme', {
        animate: true,
        motionMode: 'tactile',
      });
      expect(startViewTransition).not.toHaveBeenCalled();

      // Explicit committed click to a different theme in Tactile uses startViewTransition & cleans up attr after AbortError
      applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'theme', {
        animate: true,
        motionMode: 'tactile',
      });
      expect(props.get('--stash-warning')).toBe(WARNING_COLOR_DARK);
      expect(props.get('--stash-note-scrim')).toBe(NOTE_SCRIM_DARK);
      expect(startViewTransition).toHaveBeenCalledTimes(1);

      // Flush microtasks so vt.ready.catch().finally(clearSwitching) completes
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(attrs.has('data-theme-switching')).toBe(false);

      // Reduced & Off modes skip startViewTransition even when animate: true
      applyThemeToDocument(lightTheme, fakeRoot, 'theme', {
        animate: true,
        motionMode: 'reduced',
      });
      applyThemeToDocument(OSCILLOSCOPE_THEME, fakeRoot, 'theme', {
        animate: true,
        motionMode: 'off',
      });
      expect(startViewTransition).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
