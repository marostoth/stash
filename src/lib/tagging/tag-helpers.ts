import { isNoteItem, type LinkItem } from '@/lib/types/stash';

/** Pure Auto-Tag helpers shared by the AI and the rule (script) paths. */

export function isEligibleForAutoTag(link: LinkItem): boolean {
  return !isNoteItem(link) && link.tags.length === 0 && !link.tagsLocked;
}

export function filterEligibleLinks(
  links: readonly LinkItem[],
  collectionId?: string,
): LinkItem[] {
  return links.filter(
    (link) =>
      isEligibleForAutoTag(link) &&
      (collectionId === undefined || link.collectionId === collectionId),
  );
}

export function extractTopExistingTags(
  links: readonly LinkItem[],
  limit = 50,
): string[] {
  const counts = new Map<string, number>();
  for (const link of links) {
    for (const raw of link.tags) {
      const normalized = raw.trim().replace(/^#+/, '').toLowerCase();
      if (!normalized) continue;
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag]) => tag);
}

function normalizeTagToken(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._+-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function compactKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function sanitizeGeneratedTags(
  rawTags: readonly string[],
  collectionName?: string,
): string[] {
  const blockedCompact = collectionName ? compactKey(collectionName) : '';
  const blockedKebab = collectionName ? normalizeTagToken(collectionName) : '';

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of rawTags) {
    const cleaned = normalizeTagToken(raw);
    if (!cleaned) continue;
    if (
      (blockedKebab && cleaned === blockedKebab) ||
      (blockedCompact && compactKey(cleaned) === blockedCompact)
    ) {
      continue;
    }
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= 3) break;
  }

  return result;
}
