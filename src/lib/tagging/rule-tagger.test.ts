import { describe, expect, it } from 'vitest';
import { suggestRuleTags } from '@/lib/tagging/rule-tagger';

const tagsFor = (url: string, title: string, own: string[] = []) =>
  suggestRuleTags({ url, title }, own);

describe('suggestRuleTags', () => {
  it('tags known sites, including subdomains', () => {
    expect(tagsFor('https://github.com/a/b', 'Repo')).toEqual(['code']);
    expect(tagsFor('https://m.youtube.com/watch?v=1', 'Clip')).toEqual([
      'video',
    ]);
    expect(tagsFor('https://www.amazon.co.uk/dp/B0', 'Thing')).toEqual([
      'shopping',
    ]);
  });

  it('does not match a site that only ends with the same letters', () => {
    expect(tagsFor('https://notgithub.com/x', 'Repo')).toEqual([]);
  });

  it('finds whole words in the title and the URL path', () => {
    expect(tagsFor('https://example.com/how-to-bake', 'Bread')).toEqual([
      'tutorial',
      'recipe',
    ]);
    // "class" and "javascript" inside other words do not count.
    expect(
      tagsFor('https://example.com', 'World classic javascripted'),
    ).toEqual([]);
  });

  it("puts the user's own tags first when their word is in the title", () => {
    expect(
      tagsFor('https://example.com', 'Bambu Lab P1S setup', [
        'bambu-lab',
        'pc',
      ]),
    ).toEqual(['bambu-lab']);
  });

  it('matches own tags with dots, plus signs and accents', () => {
    const own = ['next.js', 'c++', 'káva'];
    expect(
      suggestRuleTags(
        { url: 'https://example.com', title: 'Next.js and C++ notes' },
        own,
      ).slice(0, 2),
    ).toEqual(['next.js', 'c++']);
    expect(
      suggestRuleTags(
        { url: 'https://example.com/káva-doma', title: 'Recept' },
        own,
      ),
    ).toEqual(['káva']);
    expect(
      suggestRuleTags({ url: 'https://example.com', title: 'Get started' }, [
        'art',
        'c++',
      ]),
    ).toEqual([]);
  });

  it('adds docs, blog and pdf from the URL shape', () => {
    expect(tagsFor('https://docs.example.com/start', 'Start')).toEqual([
      'docs',
    ]);
    expect(tagsFor('https://example.com/blog/post', 'Post')).toEqual(['blog']);
    expect(tagsFor('https://example.com/file.pdf', 'Paper')).toEqual(['pdf']);
  });

  it('returns nothing for a bad URL with no matching words', () => {
    expect(tagsFor('not a url', 'Hello')).toEqual([]);
  });
});
