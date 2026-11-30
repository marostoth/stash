import { describe, expect, it } from 'vitest';
import {
  isNoteBearingItem,
  isVirtualNotesSpace,
  NOTES_SPACE_ID,
  selectNotesKeyboardLinks,
  selectNotesSpaceSnapshot,
} from '@/lib/notes/notes-space';
import {
  type Collection,
  DEFAULT_SPACE_ID,
  type LinkItem,
  type Space,
} from '@/lib/types/stash';

const NOW = '2026-11-30T12:00:00.000Z';

const SPACES: Space[] = [
  {
    id: DEFAULT_SPACE_ID,
    name: 'Main',
    order: 0,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'shopping',
    name: 'Shopping Lists',
    order: 1,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const COLLECTIONS: Collection[] = [
  {
    id: 'col-dev',
    name: 'Dev Docs',
    color: 'blue',
    order: 0,
    collapsed: false,
    spaceId: DEFAULT_SPACE_ID,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'col-empty',
    name: 'No Notes Here',
    color: 'grey',
    order: 1,
    collapsed: false,
    spaceId: DEFAULT_SPACE_ID,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'col-gear',
    name: 'Camera Gear',
    color: 'green',
    order: 2,
    collapsed: false,
    spaceId: 'shopping',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

function makeLink(overrides: Partial<LinkItem> & { id: string }): LinkItem {
  return {
    collectionId: 'col-dev',
    url: 'https://example.com',
    title: 'Example Link',
    note: '',
    tags: [],
    order: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('virtual Notes Space selector', () => {
  it('returns totalNoteCount === 0 and hides the virtual Space when no notes exist', () => {
    expect(isVirtualNotesSpace(NOTES_SPACE_ID)).toBe(true);
    expect(isVirtualNotesSpace(DEFAULT_SPACE_ID)).toBe(false);

    const links: LinkItem[] = [
      makeLink({
        id: 'l-1',
        collectionId: 'col-dev',
        title: 'Plain link',
        note: 'Short subtitle is not a cardNote',
        cardNote: '   ',
      }),
    ];

    const snap = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES);
    expect(snap.totalNoteCount).toBe(0);
    expect(snap.filteredNoteCount).toBe(0);
    expect(snap.groups).toEqual([]);
  });

  it('aggregates standalone notes and attached cardNotes across multiple Spaces and Collections', () => {
    const links: LinkItem[] = [
      makeLink({
        id: 'l-plain',
        collectionId: 'col-empty',
        title: 'Plain bookmark',
      }),
      makeLink({
        id: 'l-attached',
        collectionId: 'col-dev',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API',
        title: 'View Transitions API',
        cardNote: '- [ ] Test rapid theme switching\n- [x] Freeze transitions',
        order: 1,
      }),
      makeLink({
        id: 'n-standalone',
        collectionId: 'col-dev',
        kind: 'note',
        url: '',
        title: 'Release Checklist',
        note: 'Verify 4 gates before zipping.',
        order: 0,
      }),
      makeLink({
        id: 'l-gear-note',
        collectionId: 'col-gear',
        url: 'https://bhphotovideo.com/lens',
        title: '35mm f/1.4 Lens',
        cardNote: 'Check Black Friday price drop.',
        starred: true,
        order: 0,
      }),
    ];

    const snap = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES);
    expect(snap.totalNoteCount).toBe(3);
    expect(snap.filteredNoteCount).toBe(3);
    expect(snap.groups).toHaveLength(2);

    // Preserves collection order and skips empty non-note collections
    expect(snap.groups[0]?.collection.id).toBe('col-dev');
    expect(snap.groups[0]?.spaceName).toBe('Main');
    expect(snap.groups[0]?.items.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'standalone:n-standalone',
      'attached:l-attached',
    ]);

    expect(snap.groups[1]?.collection.id).toBe('col-gear');
    expect(snap.groups[1]?.spaceId).toBe('shopping');
    expect(snap.groups[1]?.spaceName).toBe('Shopping Lists');
    expect(snap.groups[1]?.items.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'attached:l-gear-note',
    ]);
  });

  it('filters by search query across note content, titles, domains, and collection/space names while preserving totalNoteCount', () => {
    const links: LinkItem[] = [
      makeLink({
        id: 'n-1',
        collectionId: 'col-dev',
        kind: 'note',
        url: '',
        title: 'Architecture Notes',
        note: 'Uses View Transitions API',
      }),
      makeLink({
        id: 'l-2',
        collectionId: 'col-gear',
        url: 'https://bhphotovideo.com/tripod',
        title: 'Carbon Tripod',
        cardNote: 'Compare weight under 1.2kg',
        starred: true,
      }),
    ];

    // Match by domain
    const byDomain = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES, {
      searchQuery: 'bhphotovideo',
    });
    expect(byDomain.totalNoteCount).toBe(2);
    expect(byDomain.filteredNoteCount).toBe(1);
    expect(byDomain.groups[0]?.items[0]?.item.id).toBe('l-2');

    // Match by note content
    const byContent = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES, {
      searchQuery: 'transitions',
    });
    expect(byContent.filteredNoteCount).toBe(1);
    expect(byContent.groups[0]?.items[0]?.item.id).toBe('n-1');

    // Match by collection name
    const byCol = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES, {
      searchQuery: 'camera gear',
    });
    expect(byCol.filteredNoteCount).toBe(1);
    expect(byCol.groups[0]?.collection.id).toBe('col-gear');

    // Starred-only filter
    const byStar = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES, {
      starredOnly: true,
    });
    expect(byStar.totalNoteCount).toBe(2);
    expect(byStar.filteredNoteCount).toBe(1);
    expect(byStar.groups[0]?.items[0]?.item.id).toBe('l-2');
  });

  it('drops totalNoteCount to 0 cleanly when the final note is cleared or deleted', () => {
    const initial: LinkItem[] = [
      makeLink({
        id: 'l-only',
        collectionId: 'col-dev',
        title: 'Last Note Link',
        cardNote: 'Temporary note',
      }),
    ];
    expect(
      selectNotesSpaceSnapshot(COLLECTIONS, initial, SPACES).totalNoteCount,
    ).toBe(1);

    // Clearing cardNote leaves the parent link intact but removes it from Notes Space
    const afterClear = initial.map((l) => ({ ...l, cardNote: '' }));
    const clearedSnap = selectNotesSpaceSnapshot(
      COLLECTIONS,
      afterClear,
      SPACES,
    );
    expect(clearedSnap.totalNoteCount).toBe(0);
    expect(clearedSnap.groups).toEqual([]);

    // Deleting the item also yields 0
    const deletedSnap = selectNotesSpaceSnapshot(COLLECTIONS, [], SPACES);
    expect(deletedSnap.totalNoteCount).toBe(0);
    expect(deletedSnap.groups).toEqual([]);
  });

  it('scopes keyboard links to standalone notes in expanded Grid groups and never leaks plain bookmarks', () => {
    const links: LinkItem[] = [
      makeLink({ id: 'plain', title: 'Plain Bookmark' }),
      makeLink({ id: 'attached', cardNote: 'remember this', order: 1 }),
      makeLink({
        id: 'standalone',
        kind: 'note',
        url: '',
        title: 'Todo',
        note: '- [ ] a',
        order: 2,
      }),
    ];
    expect(links.map(isNoteBearingItem)).toEqual([false, true, true]);

    const snap = selectNotesSpaceSnapshot(COLLECTIONS, links, SPACES);
    expect(
      selectNotesKeyboardLinks(snap, new Set(), 'grid').map((l) => l.id),
    ).toEqual(['standalone']);
    expect(
      selectNotesKeyboardLinks(snap, new Set(['col-dev']), 'grid'),
    ).toEqual([]);
    expect(selectNotesKeyboardLinks(snap, new Set(), 'details')).toEqual([]);
  });
});
