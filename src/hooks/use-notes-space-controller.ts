import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isTactileMotion } from '@/lib/motion/presets';
import {
  isVirtualNotesSpace,
  selectNotesSpaceSnapshot,
} from '@/lib/notes/notes-space';
import { stashRepo } from '@/lib/storage/repo';
import {
  type Collection,
  DEFAULT_SPACE_ID,
  type LinkItem,
  type MotionMode,
  type Space,
} from '@/lib/types/stash';
import { useUiStore } from '@/store/ui-store';

interface UseNotesSpaceControllerParams {
  spaces: readonly Space[];
  collections: readonly Collection[];
  links: readonly LinkItem[];
  activeSpaceId: string;
  searchQuery: string;
  starredOnly: boolean;
  loading: boolean;
  motionMode: MotionMode;
  onSelectSpace: (spaceId: string) => void;
}

// ~1s at 60fps: covers Space switch + collection uncollapse animation.
const MAX_LOCATE_FRAMES = 60;

/**
 * Encapsulates virtual `Notes` Space derivation, safe fallback when the last
 * note disappears, per-group collapse state, and `Locate` scroll+pulse jumps.
 */
export function useNotesSpaceController({
  spaces,
  collections,
  links,
  activeSpaceId,
  searchQuery,
  starredOnly,
  loading,
  motionMode,
  onSelectSpace,
}: UseNotesSpaceControllerParams) {
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<Set<string>>(
    () => new Set(),
  );
  const locateRafRef = useRef<number | null>(null);

  const snapshot = useMemo(
    () =>
      selectNotesSpaceSnapshot(collections, links, spaces, {
        searchQuery,
        starredOnly,
      }),
    [collections, links, spaces, searchQuery, starredOnly],
  );

  const isNotesSpaceActive =
    isVirtualNotesSpace(activeSpaceId) && snapshot.totalNoteCount > 0;

  // If the user clears/deletes the last note while inside the virtual Notes
  // Space, cleanly switch back to the first real Space.
  useEffect(() => {
    if (loading) return;
    if (isVirtualNotesSpace(activeSpaceId) && snapshot.totalNoteCount === 0) {
      useUiStore
        .getState()
        .setActiveSpaceId(spaces[0]?.id ?? DEFAULT_SPACE_ID, false);
    }
  }, [loading, activeSpaceId, snapshot.totalNoteCount, spaces]);

  useEffect(() => {
    return () => {
      if (locateRafRef.current !== null) {
        cancelAnimationFrame(locateRafRef.current);
      }
    };
  }, []);

  const toggleGroupCollapse = useCallback((collectionId: string) => {
    setCollapsedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(collectionId)) next.delete(collectionId);
      else next.add(collectionId);
      return next;
    });
  }, []);

  const allCollapsed = useMemo(
    () =>
      snapshot.groups.length > 0 &&
      snapshot.groups.every((g) => collapsedGroupIds.has(g.collection.id)),
    [snapshot.groups, collapsedGroupIds],
  );

  const toggleAllCollapsed = useCallback(() => {
    setCollapsedGroupIds((prev) => {
      const allNow =
        snapshot.groups.length > 0 &&
        snapshot.groups.every((g) => prev.has(g.collection.id));
      if (allNow) return new Set();
      return new Set(snapshot.groups.map((g) => g.collection.id));
    });
  }, [snapshot.groups]);

  const handleLocateLink = useCallback(
    (link: LinkItem) => {
      if (locateRafRef.current !== null) {
        cancelAnimationFrame(locateRafRef.current);
        locateRafRef.current = null;
      }

      const parentCollection = collections.find(
        (c) => c.id === link.collectionId,
      );
      const targetSpaceId = parentCollection?.spaceId ?? DEFAULT_SPACE_ID;

      if (parentCollection?.collapsed) {
        void stashRepo.updateCollection(parentCollection.id, {
          collapsed: false,
        });
      }

      const ui = useUiStore.getState();
      ui.setSearchQuery('');
      ui.setStarredOnly(false);
      ui.setSmartFilter('all');
      ui.clearSelectedTags();
      onSelectSpace(targetSpaceId);
      // Set after switching Space (switching clears it): keeps a checked
      // target visible even when the Space has "Hide done" turned on.
      ui.setRevealedLinkId(link.id);

      const selector = `[data-link-id="${CSS.escape(link.id)}"]`;
      const scrollBehavior: ScrollBehavior = isTactileMotion(motionMode)
        ? 'smooth'
        : 'auto';
      let attempts = 0;

      const tryFocusCard = () => {
        const el = document.querySelector<HTMLElement>(selector);
        // Wait until an uncollapsing collection has real height, otherwise
        // scrollIntoView targets the card's collapsed (wrong) position.
        if (el && el.getBoundingClientRect().height > 0) {
          locateRafRef.current = null;
          el.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
          useUiStore.getState().flashLocatedLink(link.id);
          return;
        }
        attempts += 1;
        if (attempts < MAX_LOCATE_FRAMES) {
          locateRafRef.current = requestAnimationFrame(tryFocusCard);
        } else {
          locateRafRef.current = null;
        }
      };

      locateRafRef.current = requestAnimationFrame(tryFocusCard);
    },
    [collections, motionMode, onSelectSpace],
  );

  return {
    snapshot,
    isNotesSpaceActive,
    collapsedGroupIds,
    allCollapsed,
    toggleGroupCollapse,
    toggleAllCollapsed,
    handleLocateLink,
  };
}
