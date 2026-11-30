import { describe, expect, it } from 'vitest';
import type { LinkItem } from '@/lib/types/stash';
import {
  createCollectionUrlIndex,
  duplicateUrlKey,
  findDuplicateLink,
  findDuplicateLinkInList,
} from '@/lib/utils/link-duplicates';

const NOW = '2026-11-30T12:00:00.000Z';

function makeItem(overrides: Partial<LinkItem> & { id: string }): LinkItem {
  return {
    collectionId: 'col-a',
    url: 'https://example.com/docs',
    title: 'Docs',
    note: '',
    tags: [],
    order: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('Duplicate URL Guard (shared rule)', () => {
  it('exempts standalone notes and empty URLs from duplicate keys', () => {
    expect(duplicateUrlKey({ url: '', kind: 'note' })).toBeNull();
    expect(duplicateUrlKey({ url: '' })).toBeNull();
    expect(duplicateUrlKey({ url: 'https://Example.com/docs/' })).toBe(
      'https://example.com/docs',
    );
  });

  it('matches normalized URLs only inside the same collection', () => {
    const links = [
      makeItem({ id: 'a' }),
      makeItem({ id: 'b', collectionId: 'col-b' }),
      makeItem({ id: 'n', kind: 'note', url: '' }),
    ];
    expect(
      findDuplicateLinkInList(links, 'col-a', 'https://EXAMPLE.com/docs/')?.id,
    ).toBe('a');
    expect(
      findDuplicateLinkInList(links, 'col-a', 'https://example.com/docs', 'a'),
    ).toBeUndefined();
    expect(
      findDuplicateLink(links, 'col-a', { url: '', kind: 'note' }),
    ).toBeUndefined();
  });

  it('index keeps every note and drops repeated URLs per collection', () => {
    const index = createCollectionUrlIndex([makeItem({ id: 'seed' })]);
    expect(
      index.claim({ collectionId: 'col-a', url: 'https://example.com/docs/' }),
    ).toBe(false);
    expect(
      index.claim({ collectionId: 'col-b', url: 'https://example.com/docs' }),
    ).toBe(true);
    expect(
      index.claim({ collectionId: 'col-b', url: 'https://example.com/docs' }),
    ).toBe(false);
    for (let i = 0; i < 3; i += 1) {
      expect(
        index.claim({ collectionId: 'col-a', url: '', kind: 'note' }),
      ).toBe(true);
    }
  });
});
