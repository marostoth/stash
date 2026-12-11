/** Letter keys on the card that has focus (specs 002 and 003). Keys are lower case. */
export type CardAction = 'star' | 'done' | 'edit' | 'note' | 'delete' | 'move';

export const CARD_ACTION_KEYS: Readonly<Record<string, CardAction>> = {
  s: 'star',
  d: 'done',
  e: 'edit',
  n: 'note',
  m: 'move',
  delete: 'delete',
};

/** Said to screen readers on each link card (`aria-keyshortcuts`). */
export const LINK_CARD_KEYSHORTCUTS =
  'S D E N M Delete Alt+ArrowUp Alt+ArrowDown';
