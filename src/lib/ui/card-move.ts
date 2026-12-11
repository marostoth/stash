import type { MoveDirection, ReorderBlock } from '@/config/card-move';
import {
  type Collection,
  DEFAULT_SPACE_ID,
  type Space,
} from '@/lib/types/stash';
import { sortByOrder } from '@/lib/utils/ordering';

interface KeyLike {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  shiftKey?: boolean;
}

/**
 * Alt+Up / Alt+Down move a card or collection one place (spec 003).
 * Never Alt+Left / Alt+Right: Chrome uses them for Back and Forward.
 */
export function moveStepForKey(event: KeyLike): MoveDirection | null {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return null;
  if (event.key === 'ArrowUp') return 'up';
  if (event.key === 'ArrowDown') return 'down';
  return null;
}

/** The index one place earlier or later, or null at the ends (no wrap). */
export function stepTargetIndex(
  index: number,
  count: number,
  direction: MoveDirection,
): number | null {
  if (index < 0 || index >= count) return null;
  const target = direction === 'up' ? index - 1 : index + 1;
  return target >= 0 && target < count ? target : null;
}

/** Why Move up / Move down are off: the same cases that turn drag off. */
export function reorderBlock(state: {
  filtering: boolean;
  sorted: boolean;
  hiddenDone: boolean;
}): ReorderBlock | null {
  if (state.filtering) return 'filtering';
  if (state.sorted) return 'sorted';
  if (state.hiddenDone) return 'hidden-done';
  return null;
}

export interface MoveTargetGroup {
  space: Space;
  collections: Collection[];
}

/** Every collection but the card's own, grouped by Space in board order. */
export function moveTargetGroups(
  spaces: readonly Space[],
  collections: readonly Collection[],
  currentCollectionId: string,
): MoveTargetGroup[] {
  const known = new Set(spaces.map((s) => s.id));
  const fallback = spaces[0]?.id ?? DEFAULT_SPACE_ID;
  return sortByOrder([...spaces])
    .map((space) => ({
      space,
      collections: sortByOrder(
        collections.filter(
          (c) =>
            c.id !== currentCollectionId &&
            (c.spaceId && known.has(c.spaceId) ? c.spaceId : fallback) ===
              space.id,
        ),
      ),
    }))
    .filter((group) => group.collections.length > 0);
}
