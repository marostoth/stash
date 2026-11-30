import { isNoteItem, type LinkItem } from '@/lib/types/stash';
import { normalizeUrlForComparison } from '@/lib/utils/url';

/**
 * Single source of truth for the Duplicate URL Guard.
 *
 * Rules (SPEC §2.2):
 * - Two items are duplicates only inside the SAME collection.
 * - URLs are compared after light normalization (`normalizeUrlForComparison`).
 * - Standalone notes (`kind: 'note'`, `url: ''`) and empty URLs never take
 *   part in duplicate checks, so any number of notes can share a collection.
 *
 * Every add / move / restore / import / reorganize path must use these helpers
 * instead of comparing URLs by hand.
 */

type UrlItem = Pick<LinkItem, 'url'> & Partial<Pick<LinkItem, 'kind'>>;
type PlacedUrlItem = UrlItem & Pick<LinkItem, 'collectionId'>;

/** Comparable URL key, or `null` for items exempt from duplicate checks. */
export function duplicateUrlKey(item: UrlItem): string | null {
  if (isNoteItem(item)) return null;
  const key = normalizeUrlForComparison(item.url);
  return key.length > 0 ? key : null;
}

/**
 * Finds an existing link in `collectionId` with the same normalized URL as
 * `candidate`. Always `undefined` for notes / empty URLs.
 */
export function findDuplicateLink(
  links: readonly LinkItem[],
  collectionId: string,
  candidate: UrlItem,
  excludeLinkId?: string,
): LinkItem | undefined {
  const key = duplicateUrlKey(candidate);
  if (key === null) return undefined;
  return links.find(
    (item) =>
      item.collectionId === collectionId &&
      item.id !== excludeLinkId &&
      duplicateUrlKey(item) === key,
  );
}

/** URL-string convenience wrapper used by add/update/Quick Stash flows. */
export function findDuplicateLinkInList(
  links: readonly LinkItem[],
  collectionId: string,
  url: string,
  excludeLinkId?: string,
): LinkItem | undefined {
  return findDuplicateLink(links, collectionId, { url }, excludeLinkId);
}

export interface CollectionUrlIndex {
  /**
   * Records `item` in its collection and returns `true` when it may be kept,
   * or returns `false` (recording nothing) when it duplicates an earlier URL
   * in the same collection. Notes / empty URLs are always kept.
   */
  claim(item: PlacedUrlItem): boolean;
}

/** Per-collection URL index for batch flows (restore, merge, import, reorganize). */
export function createCollectionUrlIndex(
  seed: readonly PlacedUrlItem[] = [],
): CollectionUrlIndex {
  const keysByCollection = new Map<string, Set<string>>();

  const claim = (item: PlacedUrlItem): boolean => {
    const key = duplicateUrlKey(item);
    if (key === null) return true;
    let keys = keysByCollection.get(item.collectionId);
    if (!keys) {
      keys = new Set<string>();
      keysByCollection.set(item.collectionId, keys);
    }
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  };

  for (const item of seed) claim(item);
  return { claim };
}
