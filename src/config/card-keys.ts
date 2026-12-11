/** Letter keys on the card that has focus (spec 002). Keys are lower case. */
export type CardAction = 'star' | 'done' | 'edit' | 'note' | 'delete';

export const CARD_ACTION_KEYS: Readonly<Record<string, CardAction>> = {
  s: 'star',
  d: 'done',
  e: 'edit',
  n: 'note',
  delete: 'delete',
};

/** Said to screen readers on each link card (`aria-keyshortcuts`). */
export const LINK_CARD_KEYSHORTCUTS = 'S D E N Delete';
