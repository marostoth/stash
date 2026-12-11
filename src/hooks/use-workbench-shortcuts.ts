import type * as React from 'react';
import { useEffect } from 'react';
import { NOTES_SPACE_ID } from '@/lib/notes/notes-space';
import { spaceIndexFromKey } from '@/lib/shortcuts/shortcut-catalog';
import { stashRepo } from '@/lib/storage/repo';
import { isNoteItem, type LinkItem, type Space } from '@/lib/types/stash';
import { focusCard, focusedCardId, nextCardIndex } from '@/lib/ui/card-keys';
import {
  isKeyEventHandledElsewhere,
  isStashPopoverOpen,
} from '@/lib/utils/popover-guard';
import { toSafeHref } from '@/lib/utils/url';
import { useUiStore } from '@/store/ui-store';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function isAnyModalOpen(): boolean {
  const ui = useUiStore.getState();
  return (
    isStashPopoverOpen() ||
    ui.collectionModal !== null ||
    ui.linkModal !== null ||
    ui.settingsOpen ||
    ui.tourOpen ||
    ui.healthCheckOpen ||
    ui.reorganizeOpen ||
    ui.triageOpen
  );
}

export function getPreferredScrollBehavior(): ScrollBehavior {
  if (typeof document !== 'undefined') {
    const mode = document.documentElement.dataset.motion;
    if (mode === 'off' || mode === 'reduced') return 'auto';
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'auto';
  }
  return 'smooth';
}

function scrollLinkCardIntoView(linkId: string): void {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(
      `[data-link-id="${CSS.escape(linkId)}"]`,
    );
    el?.scrollIntoView({
      behavior: getPreferredScrollBehavior(),
      block: 'nearest',
    });
  });
}

export function useOmniboxSearchHydration(
  searchInputRef: React.RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get('q')?.trim();
    if (!initialQuery) return;
    useUiStore.getState().setSearchQuery(initialQuery);
    params.delete('q');
    const cleanSearch = params.toString();
    const nextUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
    searchInputRef.current?.focus();
  }, [searchInputRef]);
}

interface UseWorkbenchShortcutsOptions {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  hoverPreviews: boolean;
  visibleLinks: readonly LinkItem[];
  spaces: readonly Space[];
  openLinkInNewTab: boolean;
  onSelectSpace?: (spaceId: string) => void;
  /** True while the Notes pill shows in the Space bar (it takes the next number). */
  notesSpaceVisible?: boolean;
}

/**
 * Global keyboard shortcuts for the Stash New Tab workbench:
 * - Ctrl/Cmd+K or `/`: focus live search
 * - 1–9: switch Space by Space bar position (Notes pill last), with slide
 * - ArrowDown / ArrowUp / ArrowLeft / ArrowRight: move focus and the spotlight across visible cards
 * - Home / End (on a card): first / last card
 * - Enter: open the highlighted link card immediately
 * - Space: immediately open hovered link preview
 * - ?: toggle Keyboard Shortcuts panel
 * - Esc: dismiss preview, clear search/spotlight, or reset Starred & Smart Views
 */
export function useWorkbenchShortcuts({
  searchInputRef,
  hoverPreviews,
  visibleLinks,
  spaces,
  openLinkInNewTab,
  onSelectSpace,
  notesSpaceVisible = false,
}: UseWorkbenchShortcutsOptions): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Respect capture-phase Escape handlers (popovers, drags, Clear Tabs) and
      // @dnd-kit keyboard sensor keys that already handled this keydown event.
      if (isKeyEventHandledElsewhere(event)) return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (isAnyModalOpen()) return;
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (
        event.key === '?' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        const ui = useUiStore.getState();
        const otherModalOpen =
          isStashPopoverOpen() ||
          ui.collectionModal !== null ||
          ui.linkModal !== null ||
          ui.healthCheckOpen ||
          ui.reorganizeOpen ||
          ui.triageOpen;
        if (otherModalOpen) return;

        if (ui.settingsOpen && ui.settingsTab === 'shortcuts') {
          event.preventDefault();
          ui.closeSettings();
          return;
        }
        if (!ui.settingsOpen) {
          event.preventDefault();
          ui.openSettings('shortcuts');
          return;
        }
        return;
      }

      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableElement(event.target) &&
        !isAnyModalOpen()
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      const spaceIndex = spaceIndexFromKey(event);
      if (
        spaceIndex !== null &&
        !isEditableElement(event.target) &&
        !isAnyModalOpen()
      ) {
        // Numbers follow the Space bar pills in order; Notes is the last pill.
        const pillIds = [
          ...spaces.map((s) => s.id),
          ...(notesSpaceVisible ? [NOTES_SPACE_ID] : []),
        ];
        const targetId = pillIds[spaceIndex];
        if (targetId) {
          event.preventDefault();
          if (onSelectSpace) {
            onSelectSpace(targetId);
          } else {
            useUiStore.getState().setActiveSpaceId(targetId);
          }
          return;
        }
      }

      const ui = useUiStore.getState();
      const modalOpen = isAnyModalOpen();
      const searchFocused = document.activeElement === searchInputRef.current;
      const editableTarget = isEditableElement(event.target);

      if (!modalOpen && visibleLinks.length > 0) {
        // Never hijack ArrowUp/ArrowDown inside a textarea / input (other than
        // the search box), even while a keyboard spotlight is active.
        const canCycleVertical =
          searchFocused ||
          (!editableTarget &&
            (ui.keyboardFocusedLinkId !== null || event.key === 'ArrowDown'));
        const canCycleHorizontal =
          !searchFocused &&
          !editableTarget &&
          ui.keyboardFocusedLinkId !== null;

        // A card with keyboard focus leads; else the spotlight (spec 002).
        const cardId = focusedCardId();
        const currentId = cardId ?? ui.keyboardFocusedLinkId;
        const isVertical = event.key === 'ArrowDown' || event.key === 'ArrowUp';
        const isHorizontal =
          event.key === 'ArrowRight' || event.key === 'ArrowLeft';
        const isHomeEnd =
          cardId !== null && (event.key === 'Home' || event.key === 'End');
        const canMove =
          isHomeEnd ||
          (isVertical && (canCycleVertical || cardId !== null)) ||
          (isHorizontal && (canCycleHorizontal || cardId !== null));

        if (canMove) {
          const currentIdx = currentId
            ? visibleLinks.findIndex((l) => l.id === currentId)
            : -1;
          const nextIdx = nextCardIndex(
            currentIdx,
            visibleLinks.length,
            event.key,
          );
          const nextLink = nextIdx === null ? undefined : visibleLinks[nextIdx];
          if (nextLink) {
            event.preventDefault();
            ui.setKeyboardFocusedLinkId(nextLink.id);
            if (!searchFocused && focusCard(nextLink.id)) {
              ui.setRovingLinkId(nextLink.id);
            }
            scrollLinkCardIntoView(nextLink.id);
          }
          return;
        }

        const enterId = cardId ?? ui.keyboardFocusedLinkId;
        if (
          event.key === 'Enter' &&
          enterId &&
          (searchFocused || !editableTarget)
        ) {
          const targetLink = visibleLinks.find((l) => l.id === enterId);
          if (targetLink) {
            event.preventDefault();
            ui.dismissPreview();
            if (isNoteItem(targetLink)) {
              ui.openEditLink(targetLink);
              return;
            }
            const safeUrl = toSafeHref(targetLink.url);
            if (!safeUrl) return;
            void stashRepo.markLinkOpened(targetLink.id);
            if (openLinkInNewTab) {
              window.open(safeUrl, '_blank', 'noopener,noreferrer');
            } else {
              window.location.assign(safeUrl);
            }
            return;
          }
        }
      }

      if (
        event.key === ' ' &&
        hoverPreviews &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !editableTarget
      ) {
        if (!modalOpen && ui.hoveredPreviewCandidate) {
          event.preventDefault();
          ui.openPreviewImmediate(ui.hoveredPreviewCandidate);
          return;
        }
      }

      if (event.key === 'Escape') {
        if (ui.activePreview) {
          ui.dismissPreview();
          return;
        }
        if (searchFocused) {
          if (ui.searchQuery) {
            ui.setSearchQuery('');
            return;
          }
          searchInputRef.current?.blur();
          if (ui.keyboardFocusedLinkId) {
            ui.setKeyboardFocusedLinkId(null);
          }
          if (ui.starredOnly) {
            ui.setStarredOnly(false);
          }
          if (ui.smartFilter !== 'all') {
            ui.setSmartFilter('all');
          }
          if (ui.selectedTags.length > 0) {
            ui.clearSelectedTags();
          }
          return;
        }
        if (!modalOpen) {
          if (ui.keyboardFocusedLinkId) {
            ui.setKeyboardFocusedLinkId(null);
            return;
          }
          if (
            ui.starredOnly ||
            ui.smartFilter !== 'all' ||
            ui.selectedTags.length > 0
          ) {
            if (ui.starredOnly) ui.setStarredOnly(false);
            if (ui.smartFilter !== 'all') ui.setSmartFilter('all');
            if (ui.selectedTags.length > 0) ui.clearSelectedTags();
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hoverPreviews,
    notesSpaceVisible,
    onSelectSpace,
    openLinkInNewTab,
    searchInputRef,
    spaces,
    visibleLinks,
  ]);
}
