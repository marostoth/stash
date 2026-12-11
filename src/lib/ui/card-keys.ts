import { CARD_ACTION_KEYS, type CardAction } from '@/config/card-keys';

/** Marks the one element per card that takes keyboard focus; holds the link id. */
export const CARD_FOCUS_ATTR = 'data-card-focus';

/**
 * Where focus goes from card `current` (-1: none yet) among `count` cards.
 * All four arrows step in reading order and wrap; Home and End jump.
 */
export function nextCardIndex(
  current: number,
  count: number,
  key: string,
): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return current < 0 ? 0 : (current + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return current <= 0 ? count - 1 : current - 1;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

interface KeyLike {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

/** The card action a key press asks for, or null. Note cards take none (spec 002). */
export function cardActionForKey(
  event: KeyLike,
  isNote: boolean,
): CardAction | null {
  if (isNote || event.ctrlKey || event.altKey || event.metaKey) return null;
  return CARD_ACTION_KEYS[event.key.toLowerCase()] ?? null;
}

/** The card to focus after `deletedId` goes: the next, else the one before. */
export function focusAfterDelete(
  ids: readonly string[],
  deletedId: string,
): string | null {
  const at = ids.indexOf(deletedId);
  if (at < 0) return ids[0] ?? null;
  return ids[at + 1] ?? ids[at - 1] ?? null;
}

/** One Tab stop for the board: only the roving card takes Tab. */
export function rovingTabIndex(id: string, rovingId: string | null): 0 | -1 {
  return id === rovingId ? 0 : -1;
}

/** The card ids in page order, as the board shows them. */
export function cardIdsInPage(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(`[${CARD_FOCUS_ATTR}]`),
    (el) => el.getAttribute(CARD_FOCUS_ATTR) ?? '',
  );
}

/** Puts keyboard focus on a card. Returns false if it is not on the page. */
export function focusCard(id: string): boolean {
  const el = document.querySelector<HTMLElement>(
    `[${CARD_FOCUS_ATTR}="${CSS.escape(id)}"]`,
  );
  if (!el) return false;
  el.focus({ preventScroll: true });
  return true;
}

/** The id of the card that has focus, if any. */
export function focusedCardId(): string | null {
  const active = document.activeElement;
  return active instanceof HTMLElement
    ? active.getAttribute(CARD_FOCUS_ATTR)
    : null;
}
