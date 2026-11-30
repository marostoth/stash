import {
  BUILT_IN_THEMES,
  OSCILLOSCOPE_THEME,
} from '@/lib/themes/built-in-themes';
import { CARD_RADIUS_PRESETS } from '@/lib/themes/presets';
import type {
  BackdropOverride,
  MotionMode,
  ThemeDefinition,
  ThemeMode,
} from '@/lib/types/stash';

export const WARNING_COLOR_LIGHT = '#B45309';
export const WARNING_COLOR_DARK = '#FBBF24';

export const NOTE_SCRIM_LIGHT = 'rgba(15, 23, 42, 0.18)';
export const NOTE_SCRIM_DARK = 'rgba(0, 0, 0, 0.48)';

/** Upper bound for the `data-theme-switching` freeze if a View Transition never settles. */
export const THEME_SWITCHING_FALLBACK_MS = 600;

/** Monotonic counter: lets a newer apply cancel a stale pending View Transition callback. */
let transitionGen = 0;

interface ViewTransitionHandle {
  ready?: Promise<unknown>;
  updateCallbackDone?: Promise<unknown>;
  finished?: Promise<unknown>;
}

type StartViewTransitionFn = (
  updateCallback: () => void,
) => ViewTransitionHandle;

function getStartViewTransition(): StartViewTransitionFn | null {
  if (typeof document === 'undefined') return null;
  const candidate = (
    document as unknown as { startViewTransition?: StartViewTransitionFn }
  ).startViewTransition;
  return typeof candidate === 'function' ? candidate.bind(document) : null;
}

export function resolveWarningColor(mode: ThemeMode): string {
  return mode === 'light' ? WARNING_COLOR_LIGHT : WARNING_COLOR_DARK;
}

export function resolveNoteScrimColor(mode: ThemeMode): string {
  return mode === 'light' ? NOTE_SCRIM_LIGHT : NOTE_SCRIM_DARK;
}

export function getAllThemes(
  customThemes: readonly ThemeDefinition[] = [],
): ThemeDefinition[] {
  const byId = new Map<string, ThemeDefinition>();
  for (const theme of BUILT_IN_THEMES) {
    byId.set(theme.id, theme);
  }
  for (const theme of customThemes) {
    if (!byId.has(theme.id)) {
      byId.set(theme.id, theme);
    }
  }
  return Array.from(byId.values());
}

export function resolveTheme(
  themeId: string,
  customThemes: readonly ThemeDefinition[] = [],
): ThemeDefinition {
  const all = getAllThemes(customThemes);
  return all.find((theme) => theme.id === themeId) ?? OSCILLOSCOPE_THEME;
}

function writeThemeTokensToDocument(
  theme: ThemeDefinition,
  root: HTMLElement,
  backdrop: string,
): void {
  const radiusSpec = theme.cardRadius
    ? CARD_RADIUS_PRESETS[theme.cardRadius]
    : null;

  root.dataset.theme = theme.id;
  root.dataset.themeMode = theme.mode;
  root.dataset.backdrop = backdrop;
  root.style.colorScheme = theme.mode;

  const surface = theme.colors.card;
  const vars: Record<string, string> = {
    '--stash-canvas': theme.colors.canvas,
    '--stash-surface': surface,
    '--stash-panel':
      theme.colors.panel ||
      `color-mix(in srgb, ${surface} 52%, ${theme.colors.canvas})`,
    '--stash-card': surface,
    '--stash-card-hover':
      theme.colors.cardHover ||
      `color-mix(in srgb, ${surface} 90%, ${theme.colors.text})`,
    '--stash-elevated': `color-mix(in srgb, ${surface} 84%, ${theme.colors.text} 10%)`,
    '--stash-border': theme.colors.border,
    '--stash-hairline': `color-mix(in srgb, ${theme.colors.text} ${theme.mode === 'light' ? '10%' : '7%'}, transparent)`,
    '--stash-accent': theme.colors.accent,
    '--stash-accent-fg': theme.colors.accentFg,
    '--stash-text': theme.colors.text,
    '--stash-text-muted':
      theme.colors.textMuted ||
      `color-mix(in srgb, ${theme.colors.text} 58%, ${theme.colors.canvas})`,
    '--stash-danger': theme.colors.danger,
    '--stash-warning': resolveWarningColor(theme.mode),
    '--stash-note-scrim': resolveNoteScrimColor(theme.mode),
    '--stash-badge-bg': `color-mix(in srgb, ${theme.colors.accent} 14%, ${surface})`,
    '--stash-accent-border': `color-mix(in srgb, ${theme.colors.accent} 42%, ${theme.colors.border})`,
    '--stash-glow': `color-mix(in srgb, ${theme.colors.accent} 24%, transparent)`,
    '--stash-radius-card': radiusSpec?.card ?? theme.radius.card,
    '--stash-radius-control': radiusSpec?.control ?? theme.radius.control,
    '--stash-radius-pill': theme.radius.pill,
    '--stash-font-sans': theme.fonts.sans,
    '--stash-font-mono': theme.fonts.mono,
  };

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  if (typeof document !== 'undefined' && document.body) {
    document.body.style.backgroundColor = theme.colors.canvas;
    document.body.style.color = theme.colors.text;
  }
}

function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function canUseViewTransition(root: HTMLElement, mode?: MotionMode): boolean {
  const effectiveMode = mode ?? (root.dataset.motion as MotionMode | undefined);
  if (effectiveMode !== 'tactile' && effectiveMode !== 'arcade') return false;
  if (prefersReducedMotion()) return false;
  if (getStartViewTransition() === null) return false;
  return !document.documentElement || root === document.documentElement;
}

function applyThemeInstant(
  theme: ThemeDefinition,
  root: HTMLElement,
  backdrop: string,
): void {
  root.setAttribute?.('data-theme-switching', 'true');
  try {
    writeThemeTokensToDocument(theme, root, backdrop);
    // Force a synchronous style commit so transition-colors adopts new theme tokens at 0ms
    void root.offsetHeight;
  } finally {
    root.removeAttribute?.('data-theme-switching');
  }
}

export function applyThemeToDocument(
  theme: ThemeDefinition,
  root: HTMLElement = document.documentElement,
  backdropOverride: BackdropOverride = 'theme',
  options?: { animate?: boolean; motionMode?: MotionMode },
): void {
  const backdrop =
    backdropOverride !== 'theme'
      ? backdropOverride
      : (theme.backdropStyle ?? 'flat');

  const prevTheme = root.dataset.theme;
  const prevBackdrop = root.dataset.backdrop;
  const themeChanged = Boolean(
    prevTheme &&
      (prevTheme !== theme.id || (prevBackdrop && prevBackdrop !== backdrop)),
  );
  const startViewTransition =
    options?.animate === true &&
    themeChanged &&
    canUseViewTransition(root, options?.motionMode)
      ? getStartViewTransition()
      : null;

  // Every apply (instant hover preview or animated click) supersedes any
  // still-pending View Transition callback from an older apply.
  transitionGen += 1;
  const gen = transitionGen;

  if (startViewTransition) {
    const clearSwitching = () => {
      // A newer apply owns the freeze attribute now; let it clean up.
      if (gen !== transitionGen) return;
      root.removeAttribute?.('data-theme-switching');
    };
    // Safety net: an aborted / never-settling transition must never leave
    // `transition: none !important` stuck on <html>.
    globalThis.setTimeout(clearSwitching, THEME_SWITCHING_FALLBACK_MS);
    try {
      const vt = startViewTransition(() => {
        if (gen !== transitionGen) {
          // Superseded before the browser ran this callback: skip stale tokens.
          root.removeAttribute?.('data-theme-switching');
          return;
        }
        root.setAttribute?.('data-theme-switching', 'true');
        writeThemeTokensToDocument(theme, root, backdrop);
        void root.offsetHeight;
      });
      // Silence AbortError / InvalidStateError on interrupted transitions.
      vt?.ready?.catch(() => undefined);
      vt?.updateCallbackDone?.catch(() => undefined);
      const settled = vt?.finished ?? vt?.updateCallbackDone;
      if (settled) {
        settled.catch(() => undefined).finally(clearSwitching);
      } else {
        clearSwitching();
      }
      return;
    } catch {
      clearSwitching();
      // Fall through to synchronous instant theme swap if View Transition throws
    }
  }

  applyThemeInstant(theme, root, backdrop);
}
