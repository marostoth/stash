import { describe, expect, it, vi } from 'vitest';
import { categorizeLink } from '@/lib/categorizer/categorizer';
import { matchByKeywords } from '@/lib/categorizer/keyword-matcher';
import type { NanoCategorizerSession } from '@/lib/categorizer/nano-engine';
import type { CategorizationSuggestion } from '@/lib/categorizer/types';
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

  it('keeps letters with accents and other alphabets', () => {
    expect(splitWords('Café für Pasta')).toEqual(['café', 'für', 'pasta']);
    expect(splitWords('Кулинария рецепты')).toEqual(['кулинария', 'рецепты']);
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

  it('ignores common words such as "was", "has", "use" and "like"', () => {
    const cols = [
      collection('col-cook', 'Cooking'),
      collection('col-dev', 'Dev Docs'),
    ];
    const lib = [
      link('col-cook', 'https://example.org/iron', 'How we use cast iron'),
      link('col-cook', 'https://example.org/story', 'What it was like'),
      link('col-cook', 'https://example.org/oven', 'Who has the oven'),
    ];
    expect(
      matchByKeywords(
        {
          url: 'https://linuxjournal.com/x',
          title: 'Why we use Linux – what it was like, has it',
        },
        cols,
        lib,
      ),
    ).toBeNull();
  });

  it('uses the site name, not a subdomain such as "app" or "mail"', () => {
    const cols = [
      collection('col-apps', 'Apps'),
      collection('col-mail', 'Mail'),
    ];
    expect(
      matchByKeywords(
        { url: 'https://app.todoist.com/today', title: 'Today' },
        cols,
        [],
      ),
    ).toBeNull();
    expect(
      matchByKeywords(
        { url: 'https://mail.example.net/2026/', title: 'Inbox zero' },
        cols,
        [],
      ),
    ).toBeNull();
  });

  it('finds the own saved copy when the URL differs by a trailing slash', () => {
    const own = link(
      'col-print',
      'https://example.com/sourdough/',
      'Sourdough starter',
      ['sourdough', 'bread'],
    );
    expect(
      matchByKeywords(
        { url: 'https://example.com/sourdough', title: own.title },
        collections,
        [...links, own],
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

describe('categorizeLink with AI on and a word match', () => {
  const carbonara = {
    url: 'https://www.jamieoliver.com/recipes/pasta/carbonara/',
    title: 'Carbonara in 15 minutes',
  };

  function fakeNano(answer: CategorizationSuggestion | null) {
    const categorize = vi.fn(async () => answer);
    const session: NanoCategorizerSession = { categorize, destroy: () => {} };
    return { session, categorize };
  }

  it('lets the AI choose the collection before the word guess', async () => {
    const nano = fakeNano({
      source: 'nano',
      collectionId: 'col-dev',
      tags: ['pasta'],
    });
    const result = await categorizeLink(carbonara, {
      rules: [],
      collections,
      links,
      enableOnDeviceAi: true,
      nanoSession: nano.session,
    });
    expect(nano.categorize).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      source: 'nano',
      collectionId: 'col-dev',
      tags: ['pasta'],
    });
  });

  it('keeps the word guess and the AI tags when the AI picks no collection', async () => {
    const nano = fakeNano({
      source: 'nano',
      suggestedNewCollection: 'Italian Food',
      tags: ['pasta', 'italian'],
      summaryNote: 'A quick pasta dish.',
    });
    const result = await categorizeLink(carbonara, {
      rules: [],
      collections,
      links,
      enableOnDeviceAi: true,
      nanoSession: nano.session,
    });
    expect(result).toEqual({
      source: 'library',
      collectionId: 'col-recipes',
      matchedLibraryReason: 'keywords',
      tags: ['pasta', 'italian'],
      summaryNote: 'A quick pasta dish.',
    });
  });

  it('falls back to the word guess when the AI gives no answer', async () => {
    const nano = fakeNano(null);
    const result = await categorizeLink(carbonara, {
      rules: [],
      collections,
      links,
      enableOnDeviceAi: true,
      nanoSession: nano.session,
    });
    expect(result.source).toBe('library');
    expect(result.collectionId).toBe('col-recipes');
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
