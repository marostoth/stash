import { describe, expect, it } from 'vitest';
import { categorizeLink } from '@/lib/categorizer/categorizer';
import { matchByKeywords } from '@/lib/categorizer/keyword-matcher';
import type { Collection, LinkItem } from '@/lib/types/stash';
import { singularWord, splitWords } from '@/lib/utils/words';

const NOW = '2026-12-01T10:00:00.000Z';

function collection(
  id: string,
  name: string,
  extra: Partial<Collection> = {},
): Collection {
  return {
    id,
    name,
    color: 'blue',
    order: 0,
    collapsed: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...extra,
  };
}

function link(
  collectionId: string,
  url: string,
  title: string,
  tags: string[] = [],
): LinkItem {
  return {
    id: `${collectionId}-${url}`,
    collectionId,
    url,
    title,
    note: '',
    tags,
    order: 0,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

const collections: Collection[] = [
  collection('col-recipes', 'Recipes'),
  collection('col-dev', 'Dev Docs'),
  collection('col-print', '3D Printing'),
  collection('col-inbox', 'Inbox', { isAutoInbox: true }),
  collection('col-session', 'Session Jan 5', { isSession: true }),
];

const links: LinkItem[] = [
  link(
    'col-recipes',
    'https://www.bbcgoodfood.com/recipes/lasagne',
    'Easy lasagne',
    ['recipe'],
  ),
  link('col-recipes', 'https://www.seriouseats.com/pasta', 'Fresh pasta'),
  link('col-dev', 'https://react.dev/learn', 'Quick Start – React', [
    'react',
    'docs',
  ]),
  link(
    'col-dev',
    'https://www.typescriptlang.org/docs/handbook',
    'TypeScript Handbook',
    ['typescript'],
  ),
  link('col-print', 'https://www.printables.com/model/1', 'Benchy model', [
    'filament',
  ]),
  link('col-inbox', 'https://example.com/react-hooks', 'React hooks'),
  link('col-session', 'https://example.com/react-a', 'React a'),
];

describe('splitWords & singularWord', () => {
  it('splits URL paths and tags, makes words singular, and keeps "news"', () => {
    expect(splitWords('/recipes/easy-pasta_bakes')).toEqual([
      'recipe',
      'easy',
      'pasta',
      'bake',
    ]);
    expect(singularWord('categories')).toBe('category');
    expect(singularWord('news')).toBe('news');
    expect(singularWord('glass')).toBe('glass');
  });
});

describe('matchByKeywords', () => {
  it('matches a new recipe site from the URL path and the collection name', () => {
    const hit = matchByKeywords(
      {
        url: 'https://www.jamieoliver.com/recipes/pasta/carbonara/',
        title: 'Carbonara in 15 minutes',
      },
      collections,
      links,
    );
    expect(hit).toEqual({
      collectionId: 'col-recipes',
      collectionName: 'Recipes',
      reason: 'keywords',
    });
  });

  it('matches a YouTube video by its title, not by the site', () => {
    const hit = matchByKeywords(
      {
        url: 'https://www.youtube.com/watch?v=abc123',
        title: 'React 19 tutorial: hooks and TypeScript',
      },
      collections,
      links,
    );
    expect(hit?.collectionId).toBe('col-dev');
  });

  it('matches through a script tag (filament → 3d-printing)', () => {
    const hit = matchByKeywords(
      {
        url: 'https://shop.example.net/p/1234',
        title: 'Matte PLA filament 1kg',
      },
      collections,
      links,
    );
    expect(hit?.collectionId).toBe('col-print');
  });

  it("counts a link's tag double, so one tagged link can decide", () => {
    const cols = [
      collection('col-dev', 'Dev Docs'),
      collection('col-food', 'Food'),
    ];
    const lib = [
      link('col-dev', 'https://developer.mozilla.org/grid', 'MDN Grid', [
        'css',
      ]),
      link('col-dev', 'https://vite.dev/guide/', 'Vite guide'),
      link('col-food', 'https://example.com/sourdough', 'Sourdough guide'),
    ];
    const target = {
      url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
      title: 'CSS-Tricks: A Complete Guide to Flexbox',
    };
    expect(matchByKeywords(target, cols, lib)?.collectionId).toBe('col-dev');
    // Without the tag, "css" is only one title word: no clear guess.
    const untagged = lib.map((item) => ({ ...item, tags: [] }));
    expect(
      matchByKeywords(target, cols, [
        ...untagged.slice(0, 1).map((item) => ({ ...item, title: 'MDN Grid' })),
        ...untagged.slice(1),
      ]),
    ).toBeNull();
  });

  it('returns null when no collection clearly wins', () => {
    const tied = [
      collection('col-a', 'Dev Docs'),
      collection('col-b', 'Design Docs'),
    ];
    expect(
      matchByKeywords(
        { url: 'https://docs.example.org/', title: 'Docs' },
        tied,
        [],
      ),
    ).toBeNull();
  });

  it('returns null for weak evidence and for pages with no topic words', () => {
    expect(
      matchByKeywords(
        { url: 'https://example.org/', title: 'Fresh ideas' },
        collections,
        links,
      ),
    ).toBeNull();
    expect(
      matchByKeywords(
        { url: 'https://example.org/', title: 'The best of 2026' },
        collections,
        links,
      ),
    ).toBeNull();
  });

  it('never picks Inbox, catch-all, or tab-session collections', () => {
    const onlyCatchAll = [
      collection('col-inbox', 'Inbox', { isAutoInbox: true }),
      collection('col-misc', 'Misc'),
      collection('col-session', 'Session Jan 5', { isSession: true }),
    ];
    expect(
      matchByKeywords(
        { url: 'https://example.com/react', title: 'React hooks guide' },
        onlyCatchAll,
        links,
      ),
    ).toBeNull();
  });

  it("does not let a page's own saved copy vote for its current collection", () => {
    const own = link(
      'col-print',
      'https://example.com/sourdough',
      'Sourdough starter',
      ['sourdough', 'bread'],
    );
    expect(
      matchByKeywords({ url: own.url, title: own.title }, collections, [
        ...links,
        own,
      ]),
    ).toBeNull();
  });
});

describe('categorizeLink without AI', () => {
  it('returns a keyword match as a library suggestion', async () => {
    const result = await categorizeLink(
      {
        url: 'https://www.jamieoliver.com/recipes/pasta/carbonara/',
        title: 'Carbonara in 15 minutes',
      },
      { rules: [], collections, links, enableOnDeviceAi: false },
    );
    expect(result).toEqual({
      source: 'library',
      collectionId: 'col-recipes',
      matchedLibraryReason: 'keywords',
      tags: [],
      summaryNote: undefined,
    });
  });
});
