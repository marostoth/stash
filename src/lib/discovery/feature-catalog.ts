/**
 * Feature Catalog — the single source of truth for every user-facing Stash
 * feature. The `?` Shortcuts panel reads its rows from here today; tooltips,
 * the first-run tour and the promo video script read from it in later
 * milestones. After a UI change, update the entry here once.
 *
 * Pure data: exempt from the 300/500-line cap like built-in theme palettes.
 */

export type FeatureArea =
  | 'board'
  | 'cards'
  | 'sessions'
  | 'notes'
  | 'shopping'
  | 'side-panel'
  | 'library'
  | 'look';

/**
 * How a person reaches a feature.
 * - `button` / `menu`: a control you can see in Stash (some show on hover).
 * - `chrome`: a place in Chrome itself (toolbar, address bar, right-click menu).
 * - `automatic`: Stash shows it by itself at the right moment.
 * - `keyboard` / `gesture`: fast paths (keys, right-click, modifier clicks,
 *   dragging). These never count as the only way in.
 */
export type EntryPointKind =
  | 'button'
  | 'menu'
  | 'chrome'
  | 'automatic'
  | 'keyboard'
  | 'gesture';

export const VISIBLE_ENTRY_KINDS: ReadonlySet<EntryPointKind> = new Set([
  'button',
  'menu',
  'chrome',
  'automatic',
]);

export interface FeatureEntryPoint {
  kind: EntryPointKind;
  /** Where to find it, written for the user (e.g. "Collection ⋯ → Wake Up"). */
  where: string;
}

export type ShortcutGroupId =
  | 'board-search'
  | 'card-keys'
  | 'cards-previews'
  | 'chrome-native';

/** One row in the Settings → Shortcuts panel. */
export interface FeatureShortcut {
  id: string;
  group: ShortcutGroupId;
  keys: readonly string[];
  /** Optional separator rendered between adjacent keycaps */
  joiner?: '+' | '/' | ' ';
  /** Optional muted qualifier rendered next to the keycaps */
  qualifier?: string;
  label: string;
}

export interface FeatureCatalogEntry {
  /** Stable id. Later milestones use it as the tour target (`data-tour`). */
  id: string;
  name: string;
  /** One plain sentence: what it does for the user. */
  summary: string;
  area: FeatureArea;
  entryPoints: readonly FeatureEntryPoint[];
  shortcuts?: readonly FeatureShortcut[];
  /**
   * True only for features that are keyboard by nature (arrow-key navigation,
   * Esc). They are listed in Settings → Shortcuts instead of having a button.
   */
  keyboardNative?: boolean;
  /** First version that shipped it, when known. Feeds "What's New" later. */
  since?: string;
}

export const FEATURE_CATALOG: readonly FeatureCatalogEntry[] = [
  // ── Board & search ──────────────────────────────────────────────────────
  {
    id: 'live-search',
    name: 'Live search',
    summary: 'Find links by title, address, tag or note as you type.',
    area: 'board',
    entryPoints: [
      { kind: 'button', where: 'Top Bar → search box' },
      { kind: 'keyboard', where: '/ or Ctrl+K' },
    ],
    shortcuts: [
      {
        id: 'focus-search',
        group: 'board-search',
        keys: ['/', 'Ctrl+K'],
        joiner: '/',
        label: 'Focus live search bar',
      },
    ],
  },
  {
    id: 'keyboard-spotlight',
    name: 'Keyboard spotlight',
    summary: 'Move between cards with the arrow keys and open one with Enter.',
    area: 'board',
    keyboardNative: true,
    entryPoints: [{ kind: 'keyboard', where: 'Arrow keys, then Enter' }],
    shortcuts: [
      {
        id: 'navigate-cards',
        group: 'board-search',
        keys: ['↑', '↓', '←', '→'],
        joiner: '/',
        label: 'Move between visible cards',
      },
      {
        id: 'open-selected',
        group: 'board-search',
        keys: ['Enter'],
        label: 'Open spotlighted link',
      },
    ],
  },
  {
    id: 'card-keys',
    name: 'Card keys',
    summary:
      'On the card that has focus, star, mark, edit, note, move or delete it with one key.',
    area: 'cards',
    keyboardNative: true,
    entryPoints: [
      { kind: 'keyboard', where: 'S, D, E, N, M or Delete on a card' },
    ],
    shortcuts: [
      { id: 'card-star', group: 'card-keys', keys: ['S'], label: 'Star' },
      {
        id: 'card-done',
        group: 'card-keys',
        keys: ['D'],
        label: 'Done / bought',
      },
      { id: 'card-edit', group: 'card-keys', keys: ['E'], label: 'Quick Edit' },
      { id: 'card-note', group: 'card-keys', keys: ['N'], label: 'Card note' },
      { id: 'card-move', group: 'card-keys', keys: ['M'], label: 'Move menu' },
      {
        id: 'card-move-up',
        group: 'card-keys',
        keys: ['Alt', '↑'],
        joiner: '+',
        label: 'Move up (also a collection, on its Reorder button)',
      },
      {
        id: 'card-move-down',
        group: 'card-keys',
        keys: ['Alt', '↓'],
        joiner: '+',
        label: 'Move down (also a collection, on its Reorder button)',
      },
      {
        id: 'card-delete',
        group: 'card-keys',
        keys: ['Delete'],
        label: 'Delete (Undo available)',
      },
      {
        id: 'card-first-last',
        group: 'card-keys',
        keys: ['Home', 'End'],
        joiner: '/',
        label: 'First / last card',
      },
    ],
  },
  {
    id: 'escape-clear',
    name: 'Esc to clear',
    summary:
      'Esc clears the search, filters and selection, or closes the open window.',
    area: 'board',
    keyboardNative: true,
    entryPoints: [{ kind: 'keyboard', where: 'Esc' }],
    shortcuts: [
      {
        id: 'clear-or-close',
        group: 'board-search',
        keys: ['Esc'],
        label:
          'Clear search, Smart Views, Starred filter, multi-select, or close modal',
      },
    ],
  },
  {
    id: 'shortcuts-help',
    name: 'Keyboard shortcuts list',
    summary: 'See every shortcut and Chrome command in one place.',
    area: 'board',
    entryPoints: [
      { kind: 'button', where: 'Settings → Shortcuts' },
      { kind: 'keyboard', where: '?' },
    ],
    shortcuts: [
      {
        id: 'open-shortcuts',
        group: 'board-search',
        keys: ['?'],
        label: 'Open Keyboard Shortcuts',
      },
    ],
  },
  {
    id: 'spaces',
    name: 'Spaces',
    summary:
      'Keep separate boards for work, home or shopping, each with its own collections.',
    area: 'board',
    entryPoints: [
      { kind: 'button', where: 'Space bar → Space pills and +' },
      {
        kind: 'menu',
        where: 'Space pill → Edit (name, icon, density, delete)',
      },
      { kind: 'keyboard', where: '1–9' },
    ],
    shortcuts: [
      {
        id: 'switch-space',
        group: 'board-search',
        keys: ['1–9'],
        label: 'Switch Space in Space bar order (Notes is the last number)',
      },
    ],
  },
  {
    id: 'starred-filter',
    name: 'Starred filter',
    summary: 'Show only the links you starred.',
    area: 'board',
    entryPoints: [
      {
        kind: 'button',
        where: 'Space bar → Starred (after you star a link)',
      },
      { kind: 'keyboard', where: 'Type is:starred in search' },
    ],
    shortcuts: [
      {
        id: 'starred-token',
        group: 'board-search',
        keys: ['is:starred'],
        label: 'Search token to show starred links only',
      },
    ],
  },
  {
    id: 'search-all-spaces',
    name: 'Search all Spaces',
    summary: 'Search every Space at once instead of only the open one.',
    area: 'board',
    entryPoints: [
      {
        kind: 'button',
        where: 'Top Bar → globe button in the search box (with 2+ Spaces)',
      },
    ],
  },
  {
    id: 'smart-views',
    name: 'Smart Views',
    summary: 'Show recently added, most opened, or untagged links.',
    area: 'board',
    since: '1.20.0',
    entryPoints: [{ kind: 'menu', where: 'Space bar → Views' }],
  },
  {
    id: 'tag-filter',
    name: 'Tag filter',
    summary: 'Click tags to show only the links that carry them.',
    area: 'board',
    entryPoints: [{ kind: 'button', where: 'Tag chips under the Space bar' }],
  },
  {
    id: 'board-layouts',
    name: 'Grid and Details views',
    summary:
      'Switch between visual cards and a compact table, and fold all collections at once.',
    area: 'board',
    entryPoints: [
      { kind: 'button', where: 'Space bar → Grid / Details' },
      { kind: 'button', where: 'Space bar → Collapse / Expand all' },
    ],
  },
  {
    id: 'quick-launch',
    name: 'Quick Launch strip',
    summary: 'Pin daily sites to a small icon strip for one-click opening.',
    area: 'board',
    since: '1.20.0',
    entryPoints: [{ kind: 'button', where: 'Quick Launch strip → Pin' }],
  },

  {
    id: 'guided-tour',
    name: 'Guided tour and tips',
    summary:
      'A short tour of the main features, plus one-time tips the first time you use them.',
    area: 'board',
    since: '1.31.0',
    entryPoints: [
      { kind: 'automatic', where: 'After the first install' },
      { kind: 'button', where: 'Settings → General → Take the tour' },
      { kind: 'button', where: 'Settings → Shortcuts → Take the tour' },
    ],
  },

  // ── Cards ───────────────────────────────────────────────────────────────
  {
    id: 'card-actions',
    name: 'Card actions',
    summary: 'Star, edit, mark done, or delete a link right on its card.',
    area: 'cards',
    entryPoints: [
      {
        kind: 'button',
        where: 'Point at a card → Edit, Done, Delete (top right)',
      },
    ],
  },
  {
    id: 'quick-edit',
    name: 'Quick Edit',
    summary:
      'Change a link’s title, address, note, tags, collection or product details.',
    area: 'cards',
    entryPoints: [{ kind: 'button', where: 'Point at a card → Edit (pencil)' }],
  },
  {
    id: 'done-checked',
    name: 'Done / bought',
    summary:
      'Tick off links you read or items you bought, and hide them if you like.',
    area: 'cards',
    since: '1.19.0',
    entryPoints: [{ kind: 'button', where: 'Point at a card → Done (✓)' }],
  },
  {
    id: 'delete-undo',
    name: 'Delete with Undo',
    summary:
      'Deleted links can be brought back from the toast or from Recently Deleted.',
    area: 'cards',
    entryPoints: [
      { kind: 'button', where: 'Point at a card → Delete' },
      { kind: 'automatic', where: 'Undo toast after every delete' },
    ],
  },
  {
    id: 'hover-preview',
    name: 'Hover preview',
    summary: 'Rest on a card to see a bigger preview of the page.',
    area: 'cards',
    entryPoints: [
      { kind: 'automatic', where: 'Rest the pointer on a card' },
      { kind: 'keyboard', where: 'Space on a card for an instant peek' },
    ],
    shortcuts: [
      {
        id: 'instant-preview',
        group: 'cards-previews',
        keys: ['Space'],
        qualifier: 'on card hover/focus',
        label: 'Instant peek preview',
      },
    ],
  },
  {
    id: 'multi-select',
    name: 'Select many links',
    summary:
      'Select several links and move, tag, star, open or delete them together.',
    area: 'cards',
    since: '1.20.0',
    entryPoints: [
      { kind: 'menu', where: 'Collection ⋯ → Select links' },
      { kind: 'automatic', where: 'Bulk bar appears at the bottom' },
      { kind: 'gesture', where: 'Alt+Click or Shift+Click cards' },
    ],
    shortcuts: [
      {
        id: 'multi-select',
        group: 'cards-previews',
        keys: ['Alt', 'Click'],
        joiner: '+',
        label: 'Toggle multi-select & open Bulk Action Bar',
      },
      {
        id: 'range-select',
        group: 'cards-previews',
        keys: ['Shift', 'Click'],
        joiner: '+',
        label: 'Select a contiguous range of visible links',
      },
    ],
  },
  {
    id: 'drag-organize',
    name: 'Drag to organize',
    summary:
      'Drag cards to reorder them, into another collection, or onto a Space pill.',
    area: 'cards',
    entryPoints: [
      { kind: 'gesture', where: 'Drag a card' },
      { kind: 'button', where: 'Quick Edit → Collection (any Space)' },
      { kind: 'menu', where: 'Collection header → Sort' },
    ],
  },
  {
    id: 'collection-look',
    name: 'Collection look',
    summary: 'Give a collection a tint and icon, or show big cover cards.',
    area: 'cards',
    entryPoints: [
      { kind: 'button', where: 'Collection header → appearance (tint & icon)' },
      { kind: 'button', where: 'Collection header → cover / compact view' },
    ],
  },

  // ── Tabs & sessions ─────────────────────────────────────────────────────
  {
    id: 'open-tabs-rail',
    name: 'Open Tabs rail',
    summary: 'See the tabs open in this window next to your collections.',
    area: 'sessions',
    entryPoints: [
      { kind: 'automatic', where: 'Open Tabs sidebar on the New Tab' },
    ],
  },
  {
    id: 'stash-open-tab',
    name: 'Stash an open tab',
    summary: 'Save an open tab into a collection.',
    area: 'sessions',
    entryPoints: [
      { kind: 'button', where: 'Open Tabs row → Stash to collection' },
      { kind: 'gesture', where: 'Drag a tab onto a collection' },
    ],
    shortcuts: [
      {
        id: 'drag-open-tab',
        group: 'cards-previews',
        keys: ['Drag'],
        qualifier: 'from Open Tabs rail',
        label: 'Stash tab directly into a collection',
      },
    ],
  },
  {
    id: 'save-session',
    name: 'Save Session',
    summary:
      'Save all open tabs into a dated collection, and close them or keep them open.',
    area: 'sessions',
    entryPoints: [
      { kind: 'button', where: 'Open Tabs sidebar → Save buttons' },
    ],
  },
  {
    id: 'session-triage',
    name: 'Session triage',
    summary: 'Sort the links of a saved session into the right collections.',
    area: 'sessions',
    entryPoints: [
      { kind: 'button', where: 'Session collection header → Auto-categorize' },
    ],
  },
  {
    id: 'wake-up',
    name: 'Wake Up',
    summary: 'Open a whole collection as a Chrome tab group or a new window.',
    area: 'sessions',
    entryPoints: [
      { kind: 'menu', where: 'Collection ⋯ → Wake Up (Tab Group)' },
      { kind: 'menu', where: 'Collection ⋯ → Open in New Window' },
    ],
  },
  {
    id: 'move-collection',
    name: 'Move a collection',
    summary: 'Reorder collections or move one to another Space.',
    area: 'sessions',
    entryPoints: [
      { kind: 'menu', where: 'Collection ⋯ → Move to Space' },
      { kind: 'gesture', where: 'Drag the collection grip' },
    ],
  },

  // ── Notes ───────────────────────────────────────────────────────────────
  {
    id: 'standalone-notes',
    name: 'Notes',
    summary: 'Write Markdown notes and checklists next to your links.',
    area: 'notes',
    entryPoints: [{ kind: 'button', where: 'Collection header → Add note' }],
  },
  {
    id: 'card-notes',
    name: 'Card notes',
    summary: 'Attach a note to any link card.',
    area: 'notes',
    entryPoints: [{ kind: 'button', where: 'Card hover → note icon' }],
  },
  {
    id: 'notes-space',
    name: 'Notes Space',
    summary: 'See every note and card note from all Spaces in one place.',
    area: 'notes',
    since: '1.30.0',
    entryPoints: [
      { kind: 'button', where: 'Space bar → Notes' },
      { kind: 'keyboard', where: 'The number after your last Space' },
    ],
  },
  {
    id: 'locate-card',
    name: 'Locate',
    summary: 'Jump from a card note to its card in its own Space.',
    area: 'notes',
    since: '1.30.0',
    entryPoints: [
      { kind: 'button', where: 'Notes Space → card note → Locate' },
    ],
  },
  {
    id: 'copy-note',
    name: 'Copy note',
    summary: 'Copy the text of any note with one click.',
    area: 'notes',
    since: '1.30.0',
    entryPoints: [{ kind: 'button', where: 'Open note → Copy' }],
  },

  // ── Shopping ────────────────────────────────────────────────────────────
  {
    id: 'shopping-fields',
    name: 'Shopping details',
    summary: 'Track store, variant, price and quantity for products.',
    area: 'shopping',
    entryPoints: [
      { kind: 'button', where: 'Quick Edit → product fields' },
      { kind: 'button', where: 'Details view → click a Spec or Price cell' },
    ],
    shortcuts: [
      {
        id: 'inline-details-edit',
        group: 'cards-previews',
        keys: ['Click'],
        qualifier: 'Details Spec or Price cell',
        label: 'Edit product spec, note, or unit price inline',
      },
    ],
  },
  {
    id: 'price-tracking',
    name: 'Totals and price changes',
    summary:
      'See remaining and total cost, and green or red badges when a price changes.',
    area: 'shopping',
    since: '1.19.0',
    entryPoints: [
      { kind: 'automatic', where: 'Details view and collection totals' },
    ],
  },
  {
    id: 'copy-shopping-list',
    name: 'Copy shopping list',
    summary: 'Copy a clean list with items, prices and totals.',
    area: 'shopping',
    since: '1.19.0',
    entryPoints: [{ kind: 'button', where: 'Details view → Copy list' }],
  },

  // ── Side Panel & Chrome ─────────────────────────────────────────────────
  {
    id: 'side-panel',
    name: 'Side Panel',
    summary: 'Use Stash next to any web page.',
    area: 'side-panel',
    entryPoints: [
      { kind: 'chrome', where: 'Chrome toolbar → Stash icon' },
      { kind: 'chrome', where: 'Right-click a page → Open Stash Side Panel' },
      { kind: 'keyboard', where: 'Alt+Shift+S' },
    ],
  },
  {
    id: 'quick-stash',
    name: 'Quick Stash',
    summary:
      'Save the page you are on, with a collection, tags, a note and product details.',
    area: 'side-panel',
    entryPoints: [
      { kind: 'button', where: 'Side Panel → Quick Stash card' },
      { kind: 'keyboard', where: 'Alt+Shift+D' },
    ],
  },
  {
    id: 'omnibox-search',
    name: 'Address bar search',
    summary: 'Search Stash from Chrome’s address bar.',
    area: 'side-panel',
    entryPoints: [
      { kind: 'chrome', where: 'Address bar → type s, Space, then your words' },
    ],
    shortcuts: [
      {
        id: 'omnibox-search',
        group: 'chrome-native',
        keys: ['s', 'Space', 'query'],
        joiner: '+',
        qualifier: 'address bar',
        label: 'Instant omnibox search across Stash',
      },
    ],
  },
  {
    id: 'context-menu-stash',
    name: 'Right-click to stash',
    summary: 'Save any link on a web page from Chrome’s right-click menu.',
    area: 'side-panel',
    entryPoints: [
      { kind: 'chrome', where: 'Right-click a link → Stash this link' },
    ],
    shortcuts: [
      {
        id: 'context-menu-stash',
        group: 'chrome-native',
        keys: ['Right-click link'],
        label: 'Stash this link',
      },
    ],
  },

  // ── Library tools ───────────────────────────────────────────────────────
  {
    id: 'import-bookmarks',
    name: 'Import bookmarks',
    summary: 'Bring in Chrome bookmarks or an exported bookmarks file.',
    area: 'library',
    entryPoints: [
      { kind: 'button', where: 'Welcome screen → Import Chrome Bookmarks' },
      { kind: 'button', where: 'Settings → Backup & Import' },
    ],
  },
  {
    id: 'backup-restore',
    name: 'Backup and restore',
    summary: 'Save your whole library to a file and load it back later.',
    area: 'library',
    entryPoints: [{ kind: 'button', where: 'Settings → Backup & Import' }],
  },
  {
    id: 'auto-categorize',
    name: 'Auto-categorize and rules',
    summary:
      'Rules, words from your saved links, and optional on-device AI choose collections and tags for new links.',
    area: 'library',
    entryPoints: [
      { kind: 'button', where: 'Settings → AI & Rules' },
      { kind: 'button', where: 'Collection header → Auto-tag' },
    ],
  },
  {
    id: 'smart-reorganize',
    name: 'Smart Reorganize',
    summary: 'Get a suggested new set of collections for messy links.',
    area: 'library',
    entryPoints: [{ kind: 'button', where: 'Settings → Library Tools' }],
  },
  {
    id: 'health-check',
    name: 'Library Health Check',
    summary: 'Find dead links, duplicates and clutter.',
    area: 'library',
    entryPoints: [{ kind: 'button', where: 'Settings → Library Tools' }],
  },
  {
    id: 'duplicate-finder',
    name: 'Duplicate Finder',
    summary: 'Find the same address saved in more than one Space.',
    area: 'library',
    since: '1.20.0',
    entryPoints: [{ kind: 'button', where: 'Settings → Library Tools' }],
  },
  {
    id: 'trash',
    name: 'Recently Deleted',
    summary: 'Bring back deleted links and collections for a while.',
    area: 'library',
    entryPoints: [
      { kind: 'button', where: 'Settings → Library Tools → Recently Deleted' },
    ],
  },

  // ── Look & feel ─────────────────────────────────────────────────────────
  {
    id: 'themes',
    name: 'Themes',
    summary: 'Pick a theme, or make and share your own in Theme Studio.',
    area: 'look',
    entryPoints: [
      { kind: 'menu', where: 'Top Bar → palette button' },
      { kind: 'button', where: 'Settings → Appearance' },
    ],
  },
  {
    id: 'backdrop',
    name: 'Backdrop and wallpaper',
    summary: 'Change the board background or use your own picture.',
    area: 'look',
    entryPoints: [{ kind: 'button', where: 'Settings → Appearance' }],
  },
  {
    id: 'motion-effects',
    name: 'Motion and effects',
    summary: 'Choose how lively the board feels, from Off to Arcade.',
    area: 'look',
    entryPoints: [{ kind: 'button', where: 'Settings → Effects' }],
  },
  {
    id: 'sounds',
    name: 'Sounds',
    summary: 'Turn on sound packs or upload your own sounds.',
    area: 'look',
    since: '1.21.0',
    entryPoints: [{ kind: 'button', where: 'Settings → Sounds' }],
  },
];

/** True when a person can find the feature without knowing a secret move. */
export function hasVisibleEntryPoint(entry: FeatureCatalogEntry): boolean {
  return entry.entryPoints.some((point) => VISIBLE_ENTRY_KINDS.has(point.kind));
}

/** One Shortcuts-panel row by its id (used by tooltips to show keys). */
export function findShortcutRow(id: string): FeatureShortcut | undefined {
  for (const entry of FEATURE_CATALOG) {
    const row = entry.shortcuts?.find((shortcut) => shortcut.id === id);
    if (row) return row;
  }
  return undefined;
}

/** All Shortcuts-panel rows of one group, in catalog order. */
export function shortcutsForGroup(
  group: ShortcutGroupId,
): readonly FeatureShortcut[] {
  return FEATURE_CATALOG.flatMap((entry) =>
    (entry.shortcuts ?? []).filter((shortcut) => shortcut.group === group),
  );
}
