import { toast } from 'sonner';
import { playDrop, playError } from '@/lib/audio/foley';
import type { DragItemData, DropTargetData } from '@/lib/dnd/types';
import { stashRepo } from '@/lib/storage/repo';
import { triggerAutoTagSingleLink } from '@/lib/tagging/trigger-auto-tag';
import { DEFAULT_SPACE_ID, type MotionMode } from '@/lib/types/stash';

interface SpacePillDropContext {
  soundEffects: boolean;
  motionMode: MotionMode;
  settleLink: (linkId: string) => void;
  triggerSpaceSwallow: (spaceId: string, label: string) => void;
  onSwitchSpace: (spaceId: string) => void;
}

/**
 * Handles dropping a collection, open tab, or link card onto a Space pill:
 * collections move to that Space; tabs and links land in its Inbox.
 */
export function handleSpacePillDrop(
  sourceData: DragItemData,
  targetData: Extract<DropTargetData, { kind: 'space-drop' }>,
  {
    soundEffects,
    motionMode,
    settleLink,
    triggerSpaceSwallow,
    onSwitchSpace,
  }: SpacePillDropContext,
): void {
  const { spaceId, spaceName } = targetData;

  if (sourceData.kind === 'collection') {
    const currentSpaceId = sourceData.collection.spaceId ?? DEFAULT_SPACE_ID;
    if (currentSpaceId === spaceId) return;
    void stashRepo
      .moveCollectionToSpace(sourceData.collection.id, spaceId)
      .then((moved) => {
        if (!moved) return;
        playDrop(soundEffects, motionMode);
        triggerSpaceSwallow(spaceId, '+1 col');
        toast.success(`Moved "${moved.name}" to ${spaceName}`, {
          action: {
            label: 'Open Space',
            onClick: () => onSwitchSpace(spaceId),
          },
        });
      });
    return;
  }

  if (sourceData.kind === 'open-tab') {
    void (async () => {
      const inbox = await stashRepo.getOrCreateSpaceInbox(spaceId);
      const result = await stashRepo.addLink({
        collectionId: inbox.id,
        url: sourceData.tab.url,
        title: sourceData.tab.title,
        faviconUrl: sourceData.tab.favIconUrl,
      });
      if (!result.ok) {
        playError(soundEffects);
        toast.info(`Already in ${spaceName} → ${inbox.name}`);
        return;
      }
      playDrop(soundEffects, motionMode);
      settleLink(result.link.id);
      triggerSpaceSwallow(spaceId, '+1');
      toast.success(`Stashed to ${spaceName} → ${inbox.name}`, {
        action: {
          label: 'Open Space',
          onClick: () => onSwitchSpace(spaceId),
        },
      });
      void triggerAutoTagSingleLink(result.link.id);
    })();
    return;
  }

  if (sourceData.kind === 'link') {
    void (async () => {
      const inbox = await stashRepo.getOrCreateSpaceInbox(spaceId);
      if (sourceData.collectionId === inbox.id) return;
      const result = await stashRepo.moveOrReorderLink(
        sourceData.link.id,
        inbox.id,
      );
      if (!result.ok && result.reason === 'duplicate') {
        playError(soundEffects);
        toast.info(`Already in ${spaceName} → ${inbox.name}`);
        return;
      }
      if (result.ok) {
        playDrop(soundEffects, motionMode);
        settleLink(sourceData.link.id);
        triggerSpaceSwallow(spaceId, '+1');
        toast.success(`Moved to ${spaceName} → ${inbox.name}`, {
          action: {
            label: 'Open Space',
            onClick: () => onSwitchSpace(spaceId),
          },
        });
      }
    })();
    return;
  }
}
