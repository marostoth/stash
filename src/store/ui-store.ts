import { create } from 'zustand';
import { markOverlayClosed, shouldSkipHoverDelay } from '@/lib/motion/presets';
import { isVirtualNotesSpace } from '@/lib/notes/notes-space';
import { stashRepo } from '@/lib/storage/repo';
import {
  type Collection,
  DEFAULT_SPACE_ID,
  type LinkItem,
  type LinkItemKind,
  type SpaceViewMode,
} from '@/lib/types/stash';
import type { SmartFilter } from '@/lib/utils/search';
import { type CardCuesSlice, createCardCuesSlice } from '@/store/ui-card-cues';
import type {
  CollectionModalState,
  LinkModalState,
  PreviewTarget,
  SettingsTab,
} from '@/store/ui-store-types';

export type {
  CollectionModalState,
  LinkModalState,
  PreviewAnchorRect,
  PreviewTarget,
  SettingsTab,
} from '@/store/ui-store-types';

const ACTIVE_SPACE_LOCAL_KEY = 'stash_active_space_id';

function readInitialActiveSpaceId(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(ACTIVE_SPACE_LOCAL_KEY);
      if (saved?.trim()) return saved.trim();
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return DEFAULT_SPACE_ID;
}

function writeLocalActiveSpaceId(spaceId: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ACTIVE_SPACE_LOCAL_KEY, spaceId);
    }
  } catch {
    // Ignore storage access errors
  }
}

interface UiStoreState extends CardCuesSlice {
  activeSpaceId: string;
  notesViewMode: SpaceViewMode;
  searchQuery: string;
  starredOnly: boolean;
  smartFilter: SmartFilter;
  selectedTags: string[];
  searchAllSpaces: boolean;
  keyboardFocusedLinkId: string | null;
  /** The one card that takes Tab on the board: the last card used (spec 002). */
  rovingLinkId: string | null;
  collectionModal: CollectionModalState;
  linkModal: LinkModalState;
  settingsOpen: boolean;
  settingsTab: SettingsTab;
  healthCheckOpen: boolean;
  reorganizeOpen: boolean;
  triageCollectionId: string | null;
  triageOpen: boolean;
  hoveredPreviewCandidate: PreviewTarget | null;
  activePreview: PreviewTarget | null;
  previewSkipEnterAnim: boolean;
  tourOpen: boolean;
  setActiveSpaceId: (spaceId: string, persist?: boolean) => void;
  setNotesViewMode: (mode: SpaceViewMode) => void;
  setSearchQuery: (query: string) => void;
  setStarredOnly: (starredOnly: boolean) => void;
  toggleStarredOnly: () => void;
  setSmartFilter: (filter: SmartFilter) => void;
  toggleSelectedTag: (tag: string) => void;
  clearSelectedTags: () => void;
  setSearchAllSpaces: (allSpaces: boolean) => void;
  toggleSearchAllSpaces: () => void;
  setKeyboardFocusedLinkId: (linkId: string | null) => void;
  setRovingLinkId: (linkId: string | null) => void;
  openCreateCollection: () => void;
  openEditCollection: (collection: Collection) => void;
  closeCollectionModal: () => void;
  openCreateLink: (collectionId: string, initialKind?: LinkItemKind) => void;
  openEditLink: (link: LinkItem, options?: { expandProduct?: boolean }) => void;
  closeLinkModal: () => void;
  openSettings: (tab?: SettingsTab) => void;
  setSettingsTab: (tab: SettingsTab) => void;
  closeSettings: () => void;
  openHealthCheck: () => void;
  closeHealthCheck: () => void;
  openReorganize: () => void;
  closeReorganize: () => void;
  openTriage: (collectionId: string) => void;
  reopenTriage: () => void;
  closeTriage: () => void;
  clearTriage: () => void;
  schedulePreview: (target: PreviewTarget) => void;
  openPreviewImmediate: (target: PreviewTarget) => void;
  dismissPreview: () => void;
  /** Guided tour overlay (closes Settings and previews when it starts). */
  startTour: () => void;
  endTour: () => void;
}

const HOVER_PREVIEW_DELAY_MS = 500;

let previewTimer: ReturnType<typeof setTimeout> | null = null;

function clearPreviewTimer(): void {
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
}

export const useUiStore = create<UiStoreState>((set, get) => ({
  ...createCardCuesSlice(set),
  activeSpaceId: readInitialActiveSpaceId(),
  notesViewMode: 'grid',
  searchQuery: '',
  starredOnly: false,
  smartFilter: 'all',
  selectedTags: [],
  searchAllSpaces: false,
  keyboardFocusedLinkId: null,
  rovingLinkId: null,
  collectionModal: null,
  linkModal: null,
  settingsOpen: false,
  settingsTab: 'general',
  healthCheckOpen: false,
  reorganizeOpen: false,
  triageCollectionId: null,
  triageOpen: false,
  hoveredPreviewCandidate: null,
  activePreview: null,
  previewSkipEnterAnim: false,
  tourOpen: false,

  setActiveSpaceId: (spaceId, persist = true) => {
    const trimmed = spaceId.trim() || DEFAULT_SPACE_ID;
    if (!isVirtualNotesSpace(trimmed)) {
      writeLocalActiveSpaceId(trimmed);
      if (persist) {
        void stashRepo.setActiveSpaceId(trimmed).catch(() => undefined);
      }
    }
    const leaving = get().activeSpaceId !== trimmed;
    // The hovered card unmounts on a Space switch, so its pointer-leave never
    // fires: close any pending or open link preview here instead.
    if (leaving) clearPreviewTimer();
    set((state) => ({
      activeSpaceId: trimmed,
      selectedTags: [],
      keyboardFocusedLinkId: null,
      revealedLinkId: // Locate reveal lasts only while staying in that Space
        state.activeSpaceId === trimmed ? state.revealedLinkId : null,
      ...(leaving
        ? { hoveredPreviewCandidate: null, activePreview: null }
        : {}),
    }));
  },
  setNotesViewMode: (notesViewMode) => set({ notesViewMode }),
  setSearchQuery: (query) =>
    set({ searchQuery: query, keyboardFocusedLinkId: null }),
  setStarredOnly: (starredOnly) =>
    set({ starredOnly, keyboardFocusedLinkId: null }),
  toggleStarredOnly: () =>
    set((state) => ({
      starredOnly: !state.starredOnly,
      keyboardFocusedLinkId: null,
    })),
  setSmartFilter: (smartFilter) =>
    set({ smartFilter, keyboardFocusedLinkId: null }),
  toggleSelectedTag: (rawTag) => {
    const tag = rawTag.trim().toLowerCase();
    if (!tag) return;
    set((state) => ({
      selectedTags: state.selectedTags.includes(tag)
        ? state.selectedTags.filter((t) => t !== tag)
        : [...state.selectedTags, tag],
      keyboardFocusedLinkId: null,
    }));
  },
  clearSelectedTags: () =>
    set({ selectedTags: [], keyboardFocusedLinkId: null }),
  setSearchAllSpaces: (allSpaces) =>
    set({ searchAllSpaces: allSpaces, keyboardFocusedLinkId: null }),
  toggleSearchAllSpaces: () =>
    set((state) => ({
      searchAllSpaces: !state.searchAllSpaces,
      keyboardFocusedLinkId: null,
    })),
  setKeyboardFocusedLinkId: (linkId) => set({ keyboardFocusedLinkId: linkId }),
  setRovingLinkId: (linkId) => set({ rovingLinkId: linkId }),

  openCreateCollection: () => {
    clearPreviewTimer();
    set({
      collectionModal: { mode: 'create' },
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  openEditCollection: (collection) => {
    clearPreviewTimer();
    set({
      collectionModal: { mode: 'edit', collection },
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  closeCollectionModal: () => set({ collectionModal: null }),

  openCreateLink: (collectionId, initialKind) => {
    clearPreviewTimer();
    set({
      linkModal: {
        mode: 'create',
        defaultCollectionId: collectionId,
        ...(initialKind ? { initialKind } : {}),
      },
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  openEditLink: (link, options) => {
    clearPreviewTimer();
    set({
      linkModal: {
        mode: 'edit',
        link,
        expandProduct: options?.expandProduct,
      },
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  closeLinkModal: () => set({ linkModal: null }),

  openSettings: (tab) => {
    clearPreviewTimer();
    set({
      settingsOpen: true,
      settingsTab: typeof tab === 'string' ? tab : 'general',
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  setSettingsTab: (tab) => set({ settingsTab: tab }),
  closeSettings: () => set({ settingsOpen: false }),
  startTour: () => {
    clearPreviewTimer();
    set({
      tourOpen: true,
      settingsOpen: false,
      keyboardFocusedLinkId: null,
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  endTour: () => set({ tourOpen: false }),

  openHealthCheck: () => {
    clearPreviewTimer();
    set({
      settingsOpen: false,
      reorganizeOpen: false,
      healthCheckOpen: true,
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  closeHealthCheck: () => set({ healthCheckOpen: false }),

  openReorganize: () => {
    clearPreviewTimer();
    set({
      settingsOpen: false,
      healthCheckOpen: false,
      reorganizeOpen: true,
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  closeReorganize: () => set({ reorganizeOpen: false }),

  openTriage: (collectionId) => {
    clearPreviewTimer();
    set({
      triageCollectionId: collectionId,
      triageOpen: true,
      hoveredPreviewCandidate: null,
      activePreview: null,
    });
  },
  reopenTriage: () => {
    clearPreviewTimer();
    set((state) =>
      state.triageCollectionId
        ? {
            triageOpen: true,
            hoveredPreviewCandidate: null,
            activePreview: null,
          }
        : state,
    );
  },
  closeTriage: () => set({ triageOpen: false }),
  clearTriage: () => set({ triageOpen: false, triageCollectionId: null }),

  schedulePreview: (target) => {
    clearPreviewTimer();
    const skipDelay = get().activePreview !== null || shouldSkipHoverDelay();
    if (skipDelay) {
      set({
        hoveredPreviewCandidate: target,
        activePreview: target,
        previewSkipEnterAnim: true,
      });
      return;
    }
    set({ hoveredPreviewCandidate: target, previewSkipEnterAnim: false });
    previewTimer = setTimeout(() => {
      previewTimer = null;
      set((state) =>
        state.hoveredPreviewCandidate?.id === target.id
          ? { activePreview: target, previewSkipEnterAnim: false }
          : state,
      );
    }, HOVER_PREVIEW_DELAY_MS);
  },

  openPreviewImmediate: (target) => {
    clearPreviewTimer();
    set({
      hoveredPreviewCandidate: target,
      activePreview: target,
      previewSkipEnterAnim: shouldSkipHoverDelay(),
    });
  },

  dismissPreview: () => {
    clearPreviewTimer();
    if (get().activePreview !== null) {
      markOverlayClosed();
    }
    set((state) =>
      state.activePreview === null && state.hoveredPreviewCandidate === null
        ? state
        : {
            hoveredPreviewCandidate: null,
            activePreview: null,
            previewSkipEnterAnim: false,
          },
    );
  },
}));
