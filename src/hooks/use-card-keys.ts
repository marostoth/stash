import { useEffect } from 'react';
import type { CardAction } from '@/config/card-keys';
import type { MoveDirection } from '@/config/card-move';
import {
  CARD_FOCUS_ATTR,
  cardActionForKey,
  cardIdsInPage,
  focusAfterDelete,
  focusCard,
  rovingTabIndex,
} from '@/lib/ui/card-keys';
import { moveStepForKey } from '@/lib/ui/card-move';
import { useUiStore } from '@/store/ui-store';

/** The search box gets focus when the last card on the board goes. */
const BOARD_SEARCH_SELECTOR = '[data-board-search]';

/**
 * Props for the one element of a card that takes keyboard focus (spec 002):
 * the roving Tab stop, its marker, and "this is the last card used" on focus.
 * The spotlight frame follows keyboard focus only, not a mouse click.
 */
export function useCardFocus(linkId: string) {
  const rovingId = useUiStore((s) =>
    s.rovingLinkId === linkId ? linkId : null,
  );
  return {
    tabIndex: rovingTabIndex(linkId, rovingId),
    [CARD_FOCUS_ATTR]: linkId,
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      const ui = useUiStore.getState();
      if (ui.rovingLinkId !== linkId) ui.setRovingLinkId(linkId);
      if (
        event.currentTarget.matches(':focus-visible') &&
        ui.keyboardFocusedLinkId !== linkId
      ) {
        ui.setKeyboardFocusedLinkId(linkId);
      }
    },
  };
}

/** Moves focus to the card after `linkId`, once `linkId` is deleted or moved away. */
export function moveFocusAfterDelete(next: string | null): void {
  requestAnimationFrame(() => {
    const ui = useUiStore.getState();
    ui.setRovingLinkId(next);
    ui.setKeyboardFocusedLinkId(next);
    if (next && focusCard(next)) return;
    document.querySelector<HTMLElement>(BOARD_SEARCH_SELECTOR)?.focus();
  });
}

/**
 * Key handler for a link card's focus element: S, D, E, N, M and Delete,
 * and Alt+Up / Alt+Down to move the card one place (spec 003).
 */
export function useCardKeyDown(
  linkId: string,
  actions: Readonly<Record<CardAction, () => void>>,
  onStep?: (direction: MoveDirection) => void,
) {
  return (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = onStep ? moveStepForKey(event) : null;
    if (step && onStep) {
      event.preventDefault();
      event.stopPropagation();
      onStep(step);
      return;
    }
    const action = cardActionForKey(event, false);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (action === 'delete') {
      const next = focusAfterDelete(cardIdsInPage(), linkId);
      actions.delete();
      moveFocusAfterDelete(next);
      return;
    }
    actions[action]();
  };
}

/**
 * Keeps exactly one card on the page as the board's Tab stop. When the last
 * card used leaves (deleted, filtered, another Space), the first card takes it.
 */
export function useRovingCardFallback(): void {
  useEffect(() => {
    let frame = 0;
    const fix = () => {
      frame = 0;
      if (document.querySelector(`[${CARD_FOCUS_ATTR}][tabindex="0"]`)) return;
      const first = document
        .querySelector(`[${CARD_FOCUS_ATTR}]`)
        ?.getAttribute(CARD_FOCUS_ATTR);
      const ui = useUiStore.getState();
      if (ui.rovingLinkId !== (first ?? null))
        ui.setRovingLinkId(first ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fix);
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
}
