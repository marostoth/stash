import {
  type ProposedCategory,
  UNCATEGORIZED_CATEGORY_NAME,
} from '@/lib/reorganize/digest';
import type { Collection, LinkItem } from '@/lib/types/stash';
import { extractDomain } from '@/lib/utils/url';

/** Pure helpers for the Smart Reorganize wizard (no React, easy to test). */

/** Keeps still-valid picks; otherwise preselects an import/session collection. */
export function pickDefaultScopeSelection(
  prev: ReadonlySet<string>,
  collections: readonly Collection[],
): Set<string> {
  const valid = Array.from(prev).filter((id) =>
    collections.some((c) => c.id === id),
  );
  if (valid.length > 0) return new Set(valid);
  const imported = collections.find((c) =>
    /import|bookmark|session/i.test(c.name),
  );
  const fallback = imported ?? collections[0];
  return fallback ? new Set([fallback.id]) : new Set();
}

export function countDistinctDomains(links: readonly LinkItem[]): number {
  const domains = new Set<string>();
  for (const link of links) {
    domains.add(extractDomain(link.url).toLowerCase());
  }
  return domains.size;
}

/** Destination names for the preview dropdowns, de-duplicated (case-insensitive). */
export function buildTargetCategoryOptions(
  categories: readonly ProposedCategory[],
  untouchedCollectionNames: readonly string[],
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];
  for (const cat of categories) {
    const trimmed = cat.name.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      options.push(trimmed);
    }
  }
  for (const name of untouchedCollectionNames) {
    const key = name.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      options.push(name.trim());
    }
  }
  if (!seen.has(UNCATEGORIZED_CATEGORY_NAME.toLowerCase())) {
    options.push(UNCATEGORIZED_CATEGORY_NAME);
  }
  return options;
}

/**
 * Categories the AI may sort into: the approved categories plus (optionally)
 * untouched existing collections. Returns `null` when no category has a name.
 */
export function buildSortingBuckets(
  categories: readonly ProposedCategory[],
  collections: readonly Collection[],
  options: {
    keepUntouchedTargets: boolean;
    selectedCollectionIds: ReadonlySet<string>;
  },
): ProposedCategory[] | null {
  const cleanCategories = categories
    .map((c) => ({
      ...c,
      name: c.name.trim(),
      description: c.description.trim(),
    }))
    .filter((c) => c.name.length > 0);
  if (cleanCategories.length === 0) return null;

  const seen = new Set(cleanCategories.map((c) => c.name.toLowerCase()));
  const buckets: ProposedCategory[] = [...cleanCategories];
  if (!options.keepUntouchedTargets) return buckets;
  for (const col of collections) {
    const key = col.name.trim().toLowerCase();
    if (!options.selectedCollectionIds.has(col.id) && !seen.has(key)) {
      seen.add(key);
      buckets.push({
        id: col.id,
        name: col.name.trim(),
        description: col.description ?? '',
      });
    }
  }
  return buckets;
}
