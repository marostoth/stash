import { LinkCard } from '@/components/workbench/link-card';
import { NoteCard } from '@/components/workbench/note-card';
import type { ReorderBlock } from '@/config/card-move';
import {
  type CardDensity,
  type CollectionViewMode,
  isNoteItem,
  type LinkItem,
  type MotionMode,
} from '@/lib/types/stash';

interface CollectionGridItemProps {
  link: LinkItem;
  index: number;
  showInsertBefore: boolean;
  openInNewTab: boolean;
  density: CardDensity;
  dragDisabled: boolean;
  motionMode: MotionMode;
  fxDeskJolt: boolean;
  fxHoverSheen: boolean;
  fxAmbientWaves: boolean;
  soundEffects: boolean;
  cascadeActive: boolean;
  wakeWaveActive: boolean;
  hoverPreviews: boolean;
  viewMode: CollectionViewMode;
  collectionTint?: string;
  collectionName: string;
  moveBlock: ReorderBlock | null;
}

/**
 * Direct-child dispatcher returning either `<NoteCard>` or `<LinkCard>` with
 * zero intermediate wrapper DOM node so `@dnd-kit`'s `OptimisticSortingPlugin`
 * sees every card directly inside the CSS grid.
 */
export function CollectionGridItem({
  link,
  index,
  showInsertBefore,
  openInNewTab,
  density,
  dragDisabled,
  motionMode,
  fxDeskJolt,
  fxHoverSheen,
  fxAmbientWaves,
  soundEffects,
  cascadeActive,
  wakeWaveActive,
  hoverPreviews,
  viewMode,
  collectionTint,
  collectionName,
  moveBlock,
}: CollectionGridItemProps) {
  if (isNoteItem(link)) {
    return (
      <NoteCard
        link={link}
        index={index}
        showInsertBefore={showInsertBefore}
        density={density}
        dragDisabled={dragDisabled}
        motionMode={motionMode}
        fxDeskJolt={fxDeskJolt}
        fxHoverSheen={fxHoverSheen}
        fxAmbientWaves={fxAmbientWaves}
        soundEffects={soundEffects}
        cascadeActive={cascadeActive}
        viewMode={viewMode}
        collectionTint={collectionTint}
      />
    );
  }

  return (
    <LinkCard
      link={link}
      index={index}
      showInsertBefore={showInsertBefore}
      openInNewTab={openInNewTab}
      density={density}
      dragDisabled={dragDisabled}
      motionMode={motionMode}
      fxDeskJolt={fxDeskJolt}
      fxHoverSheen={fxHoverSheen}
      fxAmbientWaves={fxAmbientWaves}
      soundEffects={soundEffects}
      cascadeActive={cascadeActive}
      wakeWaveActive={wakeWaveActive}
      hoverPreviews={hoverPreviews}
      viewMode={viewMode}
      collectionTint={collectionTint}
      collectionName={collectionName}
      moveBlock={moveBlock}
    />
  );
}
