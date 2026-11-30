import { isNoteItem, type LinkItem } from '@/lib/types/stash';

/**
 * Builds before standalone notes existed (pre-v1.26) could save a "link" with
 * an empty URL, which people used as a makeshift note. Those items render as
 * broken cards and were silently dropped by JSON restore. This turns them into
 * real standalone notes so their title and text are never lost.
 *
 * Idempotent: real notes and links with a URL are returned unchanged.
 */
export function upgradeLegacyEmptyUrlLink(link: LinkItem): LinkItem {
  if (isNoteItem(link) || (link.url ?? '').trim() !== '') return link;
  const {
    cardNote,
    pinnedToDock: _dock,
    product: _product,
    faviconUrl: _icon,
    ...rest
  } = link;
  const extra = cardNote?.trim();
  return {
    ...rest,
    kind: 'note',
    url: '',
    note: extra ? [link.note, extra].filter(Boolean).join('\n\n') : link.note,
  };
}

export function upgradeLegacyEmptyUrlLinks(
  links: readonly LinkItem[],
): LinkItem[] {
  return links.map(upgradeLegacyEmptyUrlLink);
}
