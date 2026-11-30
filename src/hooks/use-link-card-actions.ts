import type * as React from 'react';
import { showFeatureTipOnce } from '@/components/onboarding/feature-tips';
import { showDeletedLinkToast } from '@/components/workbench/card-effects';
import { playDelete, playTagPop, playUncheck } from '@/lib/audio/foley';
import { isArcadeMotion, isTactileMotion } from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { spawnDeleteForElement } from '@/lib/vfx/engine';
import { useFxStore } from '@/store/fx-store';
import { useSelectionStore } from '@/store/selection-store';
import { useUiStore } from '@/store/ui-store';

interface UseLinkCardActionsOptions {
  link: LinkItem;
  motionMode: MotionMode;
  soundEffects: boolean;
  fxDeskJolt: boolean;
  fxAmbientWaves: boolean;
  cardMeasureRef: React.RefObject<HTMLDivElement | null>;
  vaporizing: boolean;
  setVaporizing: (value: boolean) => void;
}

/**
 * Click / keyboard actions for a grid `LinkCard`: open (with Shift/Alt
 * multi-select), right-click edit, star, done/bought, and vaporize-delete
 * with Undo toast.
 */
export function useLinkCardActions({
  link,
  motionMode,
  soundEffects,
  fxDeskJolt,
  fxAmbientWaves,
  cardMeasureRef,
  vaporizing,
  setVaporizing,
}: UseLinkCardActionsOptions) {
  const { openEditLink, dismissPreview } = useUiStore.getState();
  const {
    triggerStarFlash,
    triggerVacuumImplosion,
    recordComboHit,
    triggerContainerShake,
  } = useFxStore.getState();
  const selectionMode = useSelectionStore((s) => s.selectedIds.length > 0);
  const { toggleSelect, selectRangeTo } = useSelectionStore.getState();
  const arcade = isArcadeMotion(motionMode);
  const tactile = isTactileMotion(motionMode);
  const isStarred = Boolean(link.starred);
  const isChecked = Boolean(link.checked);

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    openEditLink(link);
  };

  const handleOpen = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.shiftKey) {
      event.preventDefault();
      selectRangeTo(link.id);
      return;
    }
    if (event.altKey || selectionMode) {
      event.preventDefault();
      toggleSelect(link.id);
      return;
    }
    dismissPreview();
    void stashRepo.markLinkOpened(link.id);
  };

  const handleToggleStar = async () => {
    const nextStarred = !isStarred;
    const res = await stashRepo.updateLink(link.id, { starred: nextStarred });
    if (res.ok && nextStarred) {
      playTagPop(soundEffects, motionMode);
      if (tactile && fxAmbientWaves) triggerStarFlash(link.id);
    }
  };

  const handleToggleChecked = async () => {
    const nextChecked = !isChecked;
    const res = await stashRepo.updateLink(link.id, { checked: nextChecked });
    if (!res.ok) return;
    if (nextChecked) {
      playTagPop(soundEffects, motionMode);
      if (arcade && recordComboHit() >= 5 && fxDeskJolt)
        triggerContainerShake('combo');
    } else {
      playUncheck(soundEffects);
    }
  };

  const handleQuickDelete = async () => {
    if (vaporizing) return;
    showFeatureTipOnce('multi-select');
    const snapshot: LinkItem = { ...link, tags: [...link.tags] };
    dismissPreview();
    playDelete();

    if (motionMode !== 'off') {
      if (arcade) spawnDeleteForElement(cardMeasureRef.current);
      setVaporizing(true);
      if (arcade && fxDeskJolt)
        triggerVacuumImplosion(link.id, link.collectionId);
      await new Promise((resolve) =>
        setTimeout(resolve, motionMode === 'reduced' ? 115 : 145),
      );
    }

    const deleted = await stashRepo.deleteLink(snapshot.id);
    if (!deleted) {
      setVaporizing(false);
      return;
    }

    showDeletedLinkToast(snapshot, {
      soundEffects,
      motionMode,
      fxDeskJolt,
    });
  };

  return {
    handleContextMenu,
    handleOpen,
    handleToggleStar,
    handleToggleChecked,
    handleQuickDelete,
  };
}
