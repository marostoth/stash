import { MOVE_MESSAGES, type MoveDirection } from '@/config/card-move';
import { stashRepo } from '@/lib/storage/repo';
import { DEFAULT_SPACE_ID } from '@/lib/types/stash';
import { stepTargetIndex } from '@/lib/ui/card-move';
import { sortByOrder } from '@/lib/utils/ordering';

/** Where a moved card or collection is now (1-based), for screen readers. */
export interface MovePlace {
  place: number;
  total: number;
}

/**
 * Moves a card one place in its collection (spec 003). Reads the order from
 * storage, not the screen, so a stale view cannot move the wrong card.
 */
export async function stepCard(
  linkId: string,
  direction: MoveDirection,
): Promise<MovePlace | null> {
  const links = await stashRepo.getLinks();
  const card = links.find((l) => l.id === linkId);
  if (!card) return null;
  const siblings = sortByOrder(
    links.filter((l) => l.collectionId === card.collectionId),
  );
  const from = siblings.findIndex((l) => l.id === linkId);
  const target = stepTargetIndex(from, siblings.length, direction);
  if (target === null) return null;
  const result = await stashRepo.moveOrReorderLink(
    linkId,
    card.collectionId,
    target,
  );
  return result.ok ? { place: target + 1, total: siblings.length } : null;
}

/** Moves a card to the end of another collection; the message says where. */
export async function moveCardTo(
  linkId: string,
  targetCollectionId: string,
): Promise<{ ok: boolean; message: string }> {
  const [collections, spaces, links] = await Promise.all([
    stashRepo.getCollections(),
    stashRepo.getSpaces(),
    stashRepo.getLinks(),
  ]);
  const target = collections.find((c) => c.id === targetCollectionId);
  const card = links.find((l) => l.id === linkId);
  const from = collections.find((c) => c.id === card?.collectionId);
  if (!target || !card) return { ok: false, message: '' };

  const result = await stashRepo.moveOrReorderLink(linkId, target.id);
  if (!result.ok) {
    return { ok: false, message: MOVE_MESSAGES.alreadyIn(target.name) };
  }
  const spaceOf = (spaceId?: string) => spaceId ?? DEFAULT_SPACE_ID;
  const otherSpace =
    spaceOf(target.spaceId) !== spaceOf(from?.spaceId)
      ? spaces.find((s) => s.id === spaceOf(target.spaceId))
      : undefined;
  return {
    ok: true,
    message: otherSpace
      ? MOVE_MESSAGES.movedToInSpace(target.name, otherSpace.name)
      : MOVE_MESSAGES.movedTo(target.name),
  };
}

/** Moves a collection one place among the collections of its Space. */
export async function stepCollection(
  collectionId: string,
  direction: MoveDirection,
): Promise<MovePlace | null> {
  const collections = await stashRepo.getCollections();
  const current = collections.find((c) => c.id === collectionId);
  if (!current) return null;
  const spaceId = current.spaceId ?? DEFAULT_SPACE_ID;
  const siblings = sortByOrder(
    collections.filter((c) => (c.spaceId ?? DEFAULT_SPACE_ID) === spaceId),
  );
  const from = siblings.findIndex((c) => c.id === collectionId);
  const target = stepTargetIndex(from, siblings.length, direction);
  if (target === null) return null;
  await stashRepo.reorderCollections(collectionId, target, spaceId);
  return { place: target + 1, total: siblings.length };
}
