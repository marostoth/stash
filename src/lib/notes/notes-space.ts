import {
  type Collection,
  DEFAULT_SPACE_ID,
  isNoteItem,
  type LinkItem,
  type Space,
  type SpaceViewMode,
} from '@/lib/types/stash';
import { extractDomain } from '@/lib/utils/url';

/**
 * Reserved sentinel ID for the auto-generated virtual `Notes` Space.
 * Strictly ephemeral — never persisted into `spaces` storage, never exported
 * in JSON backup `spaces` arrays, and excluded from Space CRUD menus.
 */
export const NOTES_SPACE_ID = '__notes__' as const;

export function isVirtualNotesSpace(spaceId: string): boolean {
  return spaceId === NOTES_SPACE_ID;
}

export type NotesSpaceEntry =
  | { kind: 'standalone'; item: LinkItem }
  | { kind: 'attached'; item: LinkItem };

export interface NotesSpaceGroup {
  collection: Collection;
  spaceId: string;
  spaceName: string;
  items: NotesSpaceEntry[];
}

export interface NotesSpaceSnapshot {
  /** Total standalone notes + attached link `cardNote`s across all collections (unfiltered). */
  totalNoteCount: number;
  /** Parent collections containing at least one matching note, in persisted collection order. */
  groups: NotesSpaceGroup[];
  /** Count of note entries matching the active search/filter criteria. */
  filteredNoteCount: number;
}

export interface NotesSpaceFilterOptions {
  searchQuery?: string;
  starredOnly?: boolean;
}

export function hasAttachedCardNote(link: LinkItem): boolean {
  return !isNoteItem(link) && Boolean(link.cardNote?.trim());
}

export function toNotesSpaceEntry(link: LinkItem): NotesSpaceEntry | null {
  if (isNoteItem(link)) {
    return { kind: 'standalone', item: link };
  }
  if (hasAttachedCardNote(link)) {
    return { kind: 'attached', item: link };
  }
  return null;
}

function matchesNotesSearch(
  entry: NotesSpaceEntry,
  collectionName: string,
  spaceName: string,
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) return true;
  const { item } = entry;
  const haystack = [
    item.title,
    entry.kind === 'standalone' ? item.note : (item.cardNote ?? ''),
    entry.kind === 'attached' ? extractDomain(item.url) : '',
    entry.kind === 'attached' ? item.note : '',
    item.tags.join(' '),
    collectionName,
    spaceName,
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

/**
 * Pure selector deriving the virtual `Notes` Space directly from existing
 * collections, links, and spaces with zero schema changes.
 */
export function selectNotesSpaceSnapshot(
  collections: readonly Collection[],
  links: readonly LinkItem[],
  spaces: readonly Space[],
  options: NotesSpaceFilterOptions = {},
): NotesSpaceSnapshot {
  const spaceNameById = new Map<string, string>();
  for (const space of spaces) {
    spaceNameById.set(space.id, space.name);
  }

  const orderedCollections = [...collections].sort((a, b) => a.order - b.order);
  const linksByCollection = new Map<string, LinkItem[]>();
  for (const link of links) {
    const bucket = linksByCollection.get(link.collectionId);
    if (bucket) bucket.push(link);
    else linksByCollection.set(link.collectionId, [link]);
  }

  const queryTokens = (options.searchQuery ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const starredOnly = options.starredOnly === true;

  let totalNoteCount = 0;
  let filteredNoteCount = 0;
  const groups: NotesSpaceGroup[] = [];

  for (const collection of orderedCollections) {
    const colLinks = linksByCollection.get(collection.id);
    if (!colLinks || colLinks.length === 0) continue;

    const sortedLinks = [...colLinks].sort((a, b) => a.order - b.order);
    const spaceId = collection.spaceId ?? DEFAULT_SPACE_ID;
    const spaceName = spaceNameById.get(spaceId) ?? 'Main';
    const matchedItems: NotesSpaceEntry[] = [];

    for (const link of sortedLinks) {
      const entry = toNotesSpaceEntry(link);
      if (!entry) continue;
      totalNoteCount += 1;

      if (starredOnly && link.starred !== true) continue;
      if (!matchesNotesSearch(entry, collection.name, spaceName, queryTokens)) {
        continue;
      }
      matchedItems.push(entry);
    }

    if (matchedItems.length > 0) {
      filteredNoteCount += matchedItems.length;
      groups.push({
        collection,
        spaceId,
        spaceName,
        items: matchedItems,
      });
    }
  }

  return { totalNoteCount, groups, filteredNoteCount };
}

/** True for any item shown in the virtual `Notes` Space (standalone note or link with a card note). */
export function isNoteBearingItem(link: LinkItem): boolean {
  return toNotesSpaceEntry(link) !== null;
}

/**
 * Items the keyboard spotlight may cycle through inside the virtual `Notes`
 * Space: only standalone Note cards rendered in Grid mode inside expanded
 * groups (the only Notes surfaces that render a spotlight-able card). Never
 * falls back to a real Space's bookmarks.
 */
export function selectNotesKeyboardLinks(
  snapshot: NotesSpaceSnapshot,
  collapsedGroupIds: ReadonlySet<string>,
  viewMode: SpaceViewMode,
): LinkItem[] {
  if (viewMode !== 'grid') return [];
  return snapshot.groups.flatMap((group) =>
    collapsedGroupIds.has(group.collection.id)
      ? []
      : group.items
          .filter((entry) => entry.kind === 'standalone')
          .map((entry) => entry.item),
  );
}
