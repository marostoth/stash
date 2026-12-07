import type { LinkItem } from '@/lib/types/stash';

/**
 * Script Auto-Tag (no AI). Tags come, in this order, from:
 * 1. the user's own tags whose word appears in the link title or path,
 * 2. a small site map (github.com → code),
 * 3. common words in the title or path (tutorial, recipe, react...).
 * The caller cleans and caps the list (`sanitizeGeneratedTags`, max 3).
 */

/** Host suffix → tags. A host matches its own name and any subdomain. */
const SITE_TAGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['github.com', ['code']],
  ['gitlab.com', ['code']],
  ['bitbucket.org', ['code']],
  ['stackoverflow.com', ['dev', 'q-and-a']],
  ['stackexchange.com', ['q-and-a']],
  ['npmjs.com', ['dev', 'npm']],
  ['developer.mozilla.org', ['docs', 'web']],
  ['dev.to', ['dev', 'article']],
  ['medium.com', ['article']],
  ['substack.com', ['newsletter']],
  ['news.ycombinator.com', ['news', 'tech']],
  ['youtube.com', ['video']],
  ['youtu.be', ['video']],
  ['vimeo.com', ['video']],
  ['twitch.tv', ['video', 'stream']],
  ['netflix.com', ['film']],
  ['imdb.com', ['film']],
  ['spotify.com', ['music']],
  ['soundcloud.com', ['music']],
  ['reddit.com', ['forum']],
  ['wikipedia.org', ['wiki']],
  ['arxiv.org', ['paper', 'research']],
  ['figma.com', ['design']],
  ['dribbble.com', ['design', 'inspiration']],
  ['behance.net', ['design', 'inspiration']],
  ['x.com', ['social']],
  ['twitter.com', ['social']],
  ['linkedin.com', ['social', 'career']],
  ['coursera.org', ['course']],
  ['udemy.com', ['course']],
  ['khanacademy.org', ['course']],
  ['bbc.co.uk', ['news']],
  ['theguardian.com', ['news']],
  ['nytimes.com', ['news']],
  ['amazon.com', ['shopping']],
  ['amazon.co.uk', ['shopping']],
  ['amazon.de', ['shopping']],
  ['ebay.com', ['shopping']],
  ['ebay.co.uk', ['shopping']],
  ['etsy.com', ['shopping']],
  ['aliexpress.com', ['shopping']],
  ['argos.co.uk', ['shopping']],
  ['halfords.com', ['shopping', 'car']],
  ['ikea.com', ['shopping', 'home']],
  ['booking.com', ['travel']],
  ['airbnb.com', ['travel']],
  ['airbnb.co.uk', ['travel']],
  ['tripadvisor.com', ['travel']],
  ['bbcgoodfood.com', ['recipe']],
  ['allrecipes.com', ['recipe']],
];

/** Word pattern (whole words, lower case) → tag. */
const WORD_TAGS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(tutorial|how to|guide|walkthrough|step by step)\b/, 'tutorial'],
  [/\b(docs|documentation|reference|api reference)\b/, 'docs'],
  [/\b(recipes?|cooking|bake|baking)\b/, 'recipe'],
  [/\b(review|reviews|vs|versus|comparison)\b/, 'review'],
  [/\b(podcast|episode)\b/, 'podcast'],
  [/\b(course|lesson|lecture)\b/, 'course'],
  [/\b(jobs?|careers?|hiring|vacanc(y|ies))\b/, 'career'],
  [/\b(react|next\.?js|jsx)\b/, 'react'],
  [/\b(typescript|ts)\b/, 'typescript'],
  [/\b(javascript|js|node\.?js)\b/, 'javascript'],
  [/\b(python|django|flask)\b/, 'python'],
  [/\b(rust|cargo)\b/, 'rust'],
  [/\b(css|tailwind|flexbox|grid layout)\b/, 'css'],
  [/\b(ai|llm|gpt|machine learning|neural)\b/, 'ai'],
  [/\b(ui|ux|design system|typography|figma)\b/, 'design'],
  [/\b(3d print(ing|er)?|filament|pla|petg)\b/, '3d-printing'],
  [/\b(diy|repair)\b/, 'diy'],
  [/\b(travel|flights?|hotels?|itinerary)\b/, 'travel'],
  [/\b(workout|fitness|gym|training plan)\b/, 'fitness'],
  [/\b(finance|budget|invest(ing|ment)?|tax)\b/, 'finance'],
];

const MIN_OWN_TAG_LENGTH = 3;

function readUrlParts(rawUrl: string): { host: string; path: string } {
  try {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname.toLowerCase().replace(/^www\./, ''),
      path: decodeURIComponent(parsed.pathname).toLowerCase(),
    };
  } catch {
    return { host: '', path: '' };
  }
}

function hostMatches(host: string, site: string): boolean {
  return host === site || host.endsWith(`.${site}`);
}

/** Lower-case text with URL and kebab separators turned into spaces. */
function toSearchText(...parts: string[]): string {
  return ` ${parts
    .join(' ')
    .toLowerCase()
    .replace(/[-_/.+]+/g, ' ')} `;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Suggests tags for one link with rules only. `ownTags` are the library's
 * existing tags (most used first), so Stash reuses the user's own words.
 */
export function suggestRuleTags(
  link: Pick<LinkItem, 'url' | 'title'>,
  ownTags: readonly string[] = [],
): string[] {
  const { host, path } = readUrlParts(link.url);
  const text = toSearchText(link.title, path);
  // Own tags keep "." and "+" ("next.js", "c++"), so they need their own text.
  const ownText = `${link.title} ${path}`.toLowerCase().replace(/[-_/]+/g, ' ');
  const tags: string[] = [];

  for (const tag of ownTags) {
    const word = tag.replace(/^#+/, '').toLowerCase();
    if (word.length < MIN_OWN_TAG_LENGTH) continue;
    const spaced = escapeRegExp(word.replace(/[-_]+/g, ' '));
    // Not `\b`: it fails next to "+" and on letters such as "á".
    const whole = new RegExp(
      `(?<![\\p{L}\\p{N}])${spaced}(?![\\p{L}\\p{N}])`,
      'u',
    );
    if (whole.test(ownText)) tags.push(word);
  }

  for (const [site, siteTags] of SITE_TAGS) {
    if (hostMatches(host, site)) {
      tags.push(...siteTags);
      break;
    }
  }
  if (host.startsWith('docs.')) tags.push('docs');
  if (host.startsWith('blog.') || /\/blog\//.test(path)) tags.push('blog');

  for (const [pattern, tag] of WORD_TAGS) {
    if (pattern.test(text)) tags.push(tag);
  }
  if (path.endsWith('.pdf')) tags.push('pdf');

  return tags;
}
