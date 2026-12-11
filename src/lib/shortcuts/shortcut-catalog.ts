import {
  findShortcutRow,
  type ShortcutGroupId,
  shortcutsForGroup,
} from '@/lib/discovery/feature-catalog';

export type ShortcutPlatform = 'mac' | 'other';

export interface ShortcutEntry {
  id: string;
  keys: readonly string[];
  /** Optional separator rendered between adjacent keycaps */
  joiner?: '+' | '/' | ' ';
  /** Optional muted qualifier rendered next to the keycaps */
  qualifier?: string;
  label: string;
}

export interface ShortcutGroup {
  id: ShortcutGroupId;
  title: string;
  subtitle?: string;
  items: readonly ShortcutEntry[];
}

export interface GlobalChromeCommandInfo {
  name: string;
  description: string;
  shortcut: string;
}

export const FALLBACK_GLOBAL_COMMANDS: readonly GlobalChromeCommandInfo[] = [
  {
    name: 'open-stash-sidepanel',
    description: 'Open Stash Side Panel',
    shortcut: 'Alt+Shift+S',
  },
  {
    name: 'quick-stash-active-tab',
    description: 'Quick-stash active tab',
    shortcut: 'Alt+Shift+D',
  },
] as const;

const SHORTCUT_GROUP_HEADINGS: readonly Omit<ShortcutGroup, 'items'>[] = [
  {
    id: 'board-search',
    title: 'Board & Search',
    subtitle:
      'Navigate, filter, and launch saved links without leaving the keyboard.',
  },
  {
    id: 'card-keys',
    title: 'On a card',
    subtitle: 'Tab to the board, move with the arrows, then press a key.',
  },
  {
    id: 'cards-previews',
    title: 'Cards, Selection & Editing',
    subtitle:
      'Inspect pages, batch-organize links, and edit shopping specs without leaving the board.',
  },
  {
    id: 'chrome-native',
    title: 'Address Bar & Right-Click',
    subtitle: 'Reach your Stash library from any tab in Chrome.',
  },
];

/** Shortcuts panel rows, built from the Feature Catalog so they never drift. */
export const SHORTCUT_GROUPS: readonly ShortcutGroup[] =
  SHORTCUT_GROUP_HEADINGS.map((heading) => ({
    ...heading,
    items: shortcutsForGroup(heading.id).map(
      ({ group: _group, ...row }) => row,
    ),
  }));

const MAC_GLYPH_MAP: Readonly<Record<string, { mac: string; other: string }>> =
  {
    '⌘': { mac: '⌘', other: 'Ctrl' },
    '⌃': { mac: '⌃', other: 'Ctrl' },
    '⌥': { mac: '⌥', other: 'Alt' },
    '⇧': { mac: '⇧', other: 'Shift' },
  };

function formatSingleToken(token: string, platform: ShortcutPlatform): string {
  const lower = token.toLowerCase();
  if (platform === 'mac') {
    if (
      lower === 'ctrl' ||
      lower === 'control' ||
      lower === 'command' ||
      lower === 'cmd' ||
      lower === 'meta'
    ) {
      return '⌘';
    }
    if (lower === 'macctrl') return '⌃';
    if (lower === 'alt' || lower === 'option') return '⌥';
    if (lower === 'shift') return '⇧';
  } else {
    if (
      lower === 'ctrl' ||
      lower === 'control' ||
      lower === 'command' ||
      lower === 'cmd' ||
      lower === 'meta' ||
      lower === 'macctrl'
    ) {
      return 'Ctrl';
    }
    if (lower === 'alt' || lower === 'option') return 'Alt';
    if (lower === 'shift') return 'Shift';
  }

  return token.length === 1 ? token.toUpperCase() : token;
}

/**
 * Splits a Chrome command shortcut string (e.g. `"Alt+Shift+S"` or `"⌘⇧S"`)
 * into individual display keycap tokens adapted for macOS or Windows/Linux.
 */
export function formatShortcutTokens(
  shortcut: string,
  platform: ShortcutPlatform,
): string[] {
  const trimmed = shortcut.trim();
  if (!trimmed) return [];

  // Handle `+`-delimited chords like "Alt+Shift+S" or "Ctrl+K"
  if (trimmed.includes('+')) {
    return trimmed
      .split('+')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => formatSingleToken(part, platform));
  }

  // Handle compact macOS glyph chords returned by chrome.commands (e.g. "⌘⇧S", "⌥⇧D")
  const chars = Array.from(trimmed);
  const tokens: string[] = [];
  let cursor = 0;

  while (cursor < chars.length) {
    const ch = chars[cursor];
    if (!ch) break;
    const mapped = MAC_GLYPH_MAP[ch];
    if (mapped) {
      tokens.push(platform === 'mac' ? mapped.mac : mapped.other);
      cursor += 1;
    } else {
      break;
    }
  }

  const remainder = chars.slice(cursor).join('').trim();
  if (remainder) {
    tokens.push(formatSingleToken(remainder, platform));
  }

  return tokens;
}

/**
 * Safely detects whether the host environment is macOS/Apple or other.
 */
export function detectPlatform(): ShortcutPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const raw =
    nav.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(raw) ? 'mac' : 'other';
}

export interface ShortcutChord {
  tokens: readonly string[];
  joiner: '+' | '/' | ' ';
}

/**
 * Keys a tooltip shows: explicit `keys` win, else the catalog row's keys.
 * Each key is adapted to the platform (`Ctrl+K` → `⌘K` on macOS).
 */
export function resolveShortcutChord(
  shortcutId: string | undefined,
  keys: readonly string[] | undefined,
  platform: ShortcutPlatform,
): ShortcutChord | null {
  const row = shortcutId ? findShortcutRow(shortcutId) : undefined;
  const raw = keys ?? row?.keys;
  if (!raw || raw.length === 0) return null;
  const tokens = raw.map((token) =>
    formatShortcutTokens(token, platform).join(platform === 'mac' ? '' : '+'),
  );
  return { tokens, joiner: keys ? '+' : (row?.joiner ?? '+') };
}

interface SpaceKeyEventLike {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey?: boolean;
}

/**
 * Space index (0–8) for the 1–9 shortcut, or null. Reads the physical key
 * (`Digit3`, `Numpad3`) so it works on every keyboard layout: on Slovak,
 * Czech or French layouts the top-row key types `š` or `"`, not `3`.
 * Shift+1 ("!") is not a Space switch, and with NumLock off the number pad
 * types arrows and Page Down, so a number pad key counts only as a digit.
 */
export function spaceIndexFromKey(event: SpaceKeyEventLike): number | null {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
    return null;
  }
  const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
  if (match && event.code.startsWith('Numpad') && event.key !== match[1]) {
    return null;
  }
  const digit = match?.[1] ?? (/^[1-9]$/.test(event.key) ? event.key : null);
  return digit ? Number(digit) - 1 : null;
}
