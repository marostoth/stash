import type { LinkItem } from '@/lib/types/stash';

/**
 * Applies a Space's "Hide done" toggle while keeping one explicitly revealed
 * link (e.g. the target of a Notes Space `Locate` jump) visible.
 */
export function filterHiddenChecked<T extends Pick<LinkItem, 'id' | 'checked'>>(
  links: readonly T[],
  hideChecked: boolean,
  revealedLinkId: string | null = null,
): T[] {
  if (!hideChecked) return [...links];
  return links.filter(
    (link) => link.checked !== true || link.id === revealedLinkId,
  );
}
