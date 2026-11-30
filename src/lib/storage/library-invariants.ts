import type { StashSnapshot } from '@/lib/storage/repo-types';
import { DEFAULT_SPACE_ID } from '@/lib/types/stash';
import { duplicateUrlKey } from '@/lib/utils/link-duplicates';

/**
 * Library-wide safety rules shared by the randomized data-safety suite and the
 * legacy-upgrade tests. Returns a list of human-readable problems (empty = OK).
 * Test-only helper: not imported by app code.
 */
export function findLibraryViolations(snap: StashSnapshot): string[] {
  const problems: string[] = [];
  const spaceIds = new Set(snap.spaces.map((s) => s.id));
  const collectionIds = new Set(snap.collections.map((c) => c.id));

  if (collectionIds.size !== snap.collections.length) {
    problems.push('duplicate collection ids');
  }
  const linkIds = new Set(snap.links.map((l) => l.id));
  if (linkIds.size !== snap.links.length) problems.push('duplicate link ids');

  for (const col of snap.collections) {
    const spaceId = col.spaceId ?? DEFAULT_SPACE_ID;
    if (!spaceIds.has(spaceId)) {
      problems.push(`collection ${col.name} points to missing space`);
    }
  }

  const keysByCollection = new Map<string, Set<string>>();
  const ordersByCollection = new Map<string, number[]>();
  for (const link of snap.links) {
    if (!collectionIds.has(link.collectionId)) {
      problems.push(`orphan link "${link.title}" (${link.id})`);
    }
    if (link.kind === 'note' && link.url !== '') {
      problems.push(`note ${link.id} has a url`);
    }
    const key = duplicateUrlKey(link);
    if (key !== null) {
      const keys = keysByCollection.get(link.collectionId) ?? new Set();
      if (keys.has(key)) {
        problems.push(`duplicate url ${key} in ${link.collectionId}`);
      }
      keys.add(key);
      keysByCollection.set(link.collectionId, keys);
    }
    const orders = ordersByCollection.get(link.collectionId) ?? [];
    orders.push(link.order);
    ordersByCollection.set(link.collectionId, orders);
  }

  for (const [colId, orders] of ordersByCollection) {
    if (new Set(orders).size !== orders.length) {
      problems.push(`repeated link order in ${colId}: ${orders.join(',')}`);
    }
  }
  return problems;
}
