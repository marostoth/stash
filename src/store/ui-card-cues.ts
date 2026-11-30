/**
 * Short-lived visual cues on cards and collections (duplicate pulse, Locate
 * ring, drop settle, auto-tag shimmer, deal-in cascade, fresh collection).
 * Composed into `useUiStore` as a slice; the public store API is unchanged.
 */

export interface CardCuesSlice {
  highlightedLinkId: string | null;
  /** Notes Space `Locate`: accent-ringed card, and checked card kept visible despite Hide done. */
  locatedLinkId: string | null;
  revealedLinkId: string | null;
  settledLinkId: string | null;
  settledSeq: number;
  taggingLinkIds: string[];
  cascadingCollectionIds: string[];
  freshCollectionIds: string[];
  pulseLink: (linkId: string) => void;
  setRevealedLinkId: (linkId: string | null) => void;
  flashLocatedLink: (linkId: string) => void;
  settleLink: (linkId: string) => void;
  addTaggingLink: (linkId: string) => void;
  removeTaggingLink: (linkId: string) => void;
  triggerCollectionCascade: (collectionId: string) => void;
  markCollectionFresh: (collectionId: string) => void;
}

type CueState = Omit<
  CardCuesSlice,
  | 'pulseLink'
  | 'setRevealedLinkId'
  | 'flashLocatedLink'
  | 'settleLink'
  | 'addTaggingLink'
  | 'removeTaggingLink'
  | 'triggerCollectionCascade'
  | 'markCollectionFresh'
>;

type CueSet = (
  partial:
    | Partial<CueState>
    | ((state: CueState) => Partial<CueState> | CueState),
) => void;

type Timer = ReturnType<typeof setTimeout>;

let pulseTimer: Timer | null = null;
let locateTimer: Timer | null = null;
let settleTimer: Timer | null = null;
const cascadeTimers = new Map<string, Timer>();
const freshCollectionTimers = new Map<string, Timer>();

/** Adds `id` to a list cue, then removes it after `ms` (re-arming on repeat). */
function flashListCue(
  set: CueSet,
  key: 'cascadingCollectionIds' | 'freshCollectionIds',
  timers: Map<string, Timer>,
  id: string,
  ms: number,
): void {
  const existing = timers.get(id);
  if (existing) clearTimeout(existing);
  // Returning `state` itself when unchanged keeps Zustand from notifying.
  set((state) =>
    state[key].includes(id) ? state : { [key]: [...state[key], id] },
  );
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      set((state) => ({ [key]: state[key].filter((x) => x !== id) }));
    }, ms),
  );
}

export function createCardCuesSlice(set: CueSet): CardCuesSlice {
  return {
    highlightedLinkId: null,
    locatedLinkId: null,
    revealedLinkId: null,
    settledLinkId: null,
    settledSeq: 0,
    taggingLinkIds: [],
    cascadingCollectionIds: [],
    freshCollectionIds: [],

    pulseLink: (linkId) => {
      if (pulseTimer) clearTimeout(pulseTimer);
      set({ highlightedLinkId: linkId });
      pulseTimer = setTimeout(() => {
        set((state) =>
          state.highlightedLinkId === linkId
            ? { highlightedLinkId: null }
            : state,
        );
        pulseTimer = null;
      }, 2300);
    },

    setRevealedLinkId: (revealedLinkId) => set({ revealedLinkId }),

    flashLocatedLink: (linkId) => {
      if (locateTimer) clearTimeout(locateTimer);
      set({ locatedLinkId: linkId });
      locateTimer = setTimeout(() => {
        set((state) =>
          state.locatedLinkId === linkId ? { locatedLinkId: null } : state,
        );
        locateTimer = null;
      }, 2300);
    },

    settleLink: (linkId) => {
      if (settleTimer) clearTimeout(settleTimer);
      set((state) => ({
        settledLinkId: linkId,
        settledSeq: state.settledSeq + 1,
      }));
      settleTimer = setTimeout(() => {
        set((state) =>
          state.settledLinkId === linkId ? { settledLinkId: null } : state,
        );
        settleTimer = null;
      }, 720);
    },

    addTaggingLink: (linkId) =>
      set((state) =>
        state.taggingLinkIds.includes(linkId)
          ? state
          : { taggingLinkIds: [...state.taggingLinkIds, linkId] },
      ),

    removeTaggingLink: (linkId) =>
      set((state) => ({
        taggingLinkIds: state.taggingLinkIds.filter((id) => id !== linkId),
      })),

    triggerCollectionCascade: (collectionId) =>
      flashListCue(
        set,
        'cascadingCollectionIds',
        cascadeTimers,
        collectionId,
        1050,
      ),

    markCollectionFresh: (collectionId) =>
      flashListCue(
        set,
        'freshCollectionIds',
        freshCollectionTimers,
        collectionId,
        900,
      ),
  };
}
