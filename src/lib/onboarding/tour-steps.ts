/**
 * Guided tour steps and one-time feature tips. Every id is a Feature Catalog
 * id; tour targets carry `data-tour="<id>"` in the UI. A step whose target is
 * missing or hidden (e.g. the Open Tabs sidebar is off) is skipped.
 */

export interface TourStep {
  /** Feature Catalog id; also the `data-tour` value of the target. */
  featureId: string;
  title: string;
  body: string;
  /** No target: the card shows in the middle of the screen. */
  centered?: boolean;
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    featureId: 'spaces',
    title: 'Spaces',
    body: 'Spaces keep work, home and shopping apart. Press 1–9 to jump between them. Notes is the last number.',
  },
  {
    featureId: 'live-search',
    title: 'Search everything',
    body: 'Search titles, addresses, tags and notes. Press / or Ctrl+K from anywhere on the board.',
  },
  {
    featureId: 'card-actions',
    title: 'Card actions',
    body: 'Rest on a card for a preview. Move to the star in the corner and Edit, Done and Delete slide out. Right-click a card to edit it fast.',
  },
  {
    featureId: 'multi-select',
    title: 'Work on many links',
    body: 'Open ⋯ and choose Select links, or Alt+Click cards. A bar appears to move, tag, star or delete them together.',
  },
  {
    featureId: 'save-session',
    title: 'Save your tabs',
    body: 'Save all open tabs as a dated collection. You can also drag any tab onto a collection.',
  },
  {
    featureId: 'standalone-notes',
    title: 'Notes',
    body: 'Add Markdown notes and checklists next to your links. Every card can carry its own note too.',
  },
  {
    featureId: 'side-panel',
    title: 'Stash while you browse',
    body: 'Click the Stash icon in Chrome’s toolbar, or press Alt+Shift+S, to save the page you are on with tags, a note and a price.',
    centered: true,
  },
  {
    featureId: 'shortcuts-help',
    title: 'Settings and shortcuts',
    body: 'Themes, backups, sounds and this tour live in Settings. Press ? to see every shortcut.',
  },
];

export interface FeatureTip {
  /** Feature Catalog id. */
  featureId: string;
  text: string;
}

/** One-time hints, each shown once the first time its trigger happens. */
export const FEATURE_TIPS: readonly FeatureTip[] = [
  {
    featureId: 'spaces',
    text: 'Tip: press 1–9 to jump between Spaces. Notes is the last number.',
  },
  {
    featureId: 'live-search',
    text: 'Tip: press / or Ctrl+K to search from anywhere on the board.',
  },
  {
    featureId: 'hover-preview',
    text: 'Tip: press Space on a card to open its preview at once.',
  },
  {
    featureId: 'multi-select',
    text: 'Tip: to handle many links at once, open a collection’s ⋯ menu and choose Select links, or Alt+Click cards.',
  },
];

export function findFeatureTip(featureId: string): FeatureTip | undefined {
  return FEATURE_TIPS.find((tip) => tip.featureId === featureId);
}
