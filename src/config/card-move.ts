/** Words and keys for moving cards and collections without a drag (spec 003). */

export type MoveDirection = 'up' | 'down';

/** Why Move up / Move down are off: the same cases that turn drag off. */
export type ReorderBlock = 'filtering' | 'sorted' | 'hidden-done';

export const REORDER_BLOCK_TIPS: Readonly<Record<ReorderBlock, string>> = {
  filtering: 'Clear the search to reorder',
  sorted: 'This collection sorts itself',
  'hidden-done': 'Show done items to reorder',
};

export const MOVE_LABELS = {
  button: 'Move',
  up: 'Move up',
  down: 'Move down',
  moveTo: 'Move to',
  upKeys: 'Alt+↑',
  downKeys: 'Alt+↓',
} as const;

export const MOVE_MESSAGES = {
  movedTo: (collection: string) => `Moved to ${collection}`,
  movedToInSpace: (collection: string, space: string) =>
    `Moved to ${collection} in ${space}`,
  alreadyIn: (collection: string) => `Already in ${collection}`,
  cardPlace: (place: number, total: number, collection: string) =>
    `Moved to place ${place} of ${total} in ${collection}`,
  collectionPlace: (collection: string, place: number, total: number) =>
    `Moved ${collection} to place ${place} of ${total}`,
} as const;

/**
 * What screen readers hear on a drag handle. It replaces the drag library's
 * "press the space bar" hint: its keyboard grab mode is off (spec 003).
 */
export const DRAG_HANDLE_HINT =
  'To move with the keyboard, press Alt+Up or Alt+Down. On a card, M opens the move menu.';
