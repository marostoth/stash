import { toast } from 'sonner';
import {
  MOVE_MESSAGES,
  type MoveDirection,
  REORDER_BLOCK_TIPS,
  type ReorderBlock,
} from '@/config/card-move';
import { moveFocusAfterDelete } from '@/hooks/use-card-keys';
import { cardIdsInPage, focusAfterDelete } from '@/lib/ui/card-keys';
import { moveCardTo, stepCard } from '@/lib/ui/card-move-actions';
import { useAnnounceStore } from '@/store/announce-store';

/**
 * Moves one card without a drag (spec 003): one place with Alt+Up / Alt+Down
 * or the menu, or to another collection from the menu.
 */
export function useCardMove(
  linkId: string,
  collectionName: string,
  block: ReorderBlock | null,
) {
  const step = async (direction: MoveDirection) => {
    const { announce } = useAnnounceStore.getState();
    if (block) {
      announce(REORDER_BLOCK_TIPS[block]);
      return;
    }
    const place = await stepCard(linkId, direction);
    if (place) {
      announce(
        MOVE_MESSAGES.cardPlace(place.place, place.total, collectionName),
      );
    }
  };

  const moveTo = async (targetCollectionId: string) => {
    const next = focusAfterDelete(cardIdsInPage(), linkId);
    const result = await moveCardTo(linkId, targetCollectionId);
    if (!result.message) return;
    if (!result.ok) {
      toast(result.message);
      return;
    }
    toast.success(result.message);
    moveFocusAfterDelete(next);
  };

  return { step, moveTo };
}
