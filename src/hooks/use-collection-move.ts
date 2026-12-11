import { MOVE_MESSAGES, type MoveDirection } from '@/config/card-move';
import { moveStepForKey } from '@/lib/ui/card-move';
import { stepCollection } from '@/lib/ui/card-move-actions';
import { useAnnounceStore } from '@/store/announce-store';

/**
 * Moves a collection one place in its Space without a drag (spec 003):
 * Alt+Up / Alt+Down on its Reorder button, or its "..." menu.
 */
export function useCollectionMove(collectionId: string, name: string) {
  const step = async (direction: MoveDirection) => {
    const place = await stepCollection(collectionId, direction);
    if (place) {
      useAnnounceStore
        .getState()
        .announce(
          MOVE_MESSAGES.collectionPlace(name, place.place, place.total),
        );
    }
  };

  const onHandleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const direction = moveStepForKey(event);
    if (!direction) return;
    event.preventDefault();
    event.stopPropagation();
    void step(direction);
  };

  return { step, onHandleKeyDown };
}
