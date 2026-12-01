import {
  NON_TOPIC_NAMES,
  STOP_WORDS,
} from '@/lib/categorizer/keyword-word-lists';
import {
  isGenericHost,
  type LibraryMatchResult,
} from '@/lib/categorizer/library-matcher';
import type { CategorizationTarget } from '@/lib/categorizer/types';
import { suggestRuleTags } from '@/lib/tagging/rule-tagger';
import type { Collection, LinkItem } from '@/lib/types/stash';
import { normalizeUrlForComparison } from '@/lib/utils/url';
import { splitWords } from '@/lib/utils/words';

/**
 * Tier 1.75 (scripts only): picks a collection for a page from shared words.
 * The page gives words from its title, URL path and script tags. Each
 * collection gives words from its name, description, and the titles, tags and
 * paths of its links. A link's own tags count double: they are the user's
 * topic labels. A word that many collections share counts less.
 */

/** A page word in the collection name is strong evidence. */
const NAME_WORD_SCORE = 4;
const DESCRIPTION_WORD_SCORE = 2;
/** A word in a link's tags counts more than one in its title or URL. */
const LINK_TAG_WEIGHT = 2;
const LINK_TEXT_WEIGHT = 1;
/** One word adds at most this much link evidence for one collection. */
const MAX_LINK_EVIDENCE_PER_WORD = 4;
/** One name word, one tag, or two title words only this collection uses. */
const MIN_SCORE = 2;
/** The winner must clearly beat the next collection, or there is no guess. */
const CLEAR_LEAD_RATIO = 1.5;

function topicWords(...texts: readonly string[]): string[] {
  return texts
    .flatMap(splitWords)
    .filter((word) => !STOP_WORDS.has(word) && !/^\d+$/.test(word));
}

/** Endings in two parts ("co.uk", "com.au"): the site name comes before them. */
const SECOND_LEVEL_LABELS = new Set([
  'ac',
  'co',
  'com',
  'edu',
  'gov',
  'ltd',
  'net',
  'org',
  'plc',
]);

/**
 * The site name of a host: "app.todoist.com" → "todoist", "bbc.co.uk" →
 * "bbc". Subdomains such as "app", "blog", "docs" or "shop" say nothing
 * about the topic, so they are not used.
 */
function siteLabel(host: string): string {
  const parts = host.split('.').filter((part) => part.length > 0);
  if (parts.length <= 2) return parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  const secondLast = parts[parts.length - 2] ?? '';
  const twoPartEnding =
    last.length === 2 && SECOND_LEVEL_LABELS.has(secondLast);
  return parts[parts.length - (twoPartEnding ? 3 : 2)] ?? '';
}

function readUrlWords(rawUrl: string): string[] {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let path = parsed.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {
      // Keep the raw path when it has a broken escape.
    }
    // "bbcgoodfood.com" → "bbcgoodfood". Big sites cover every topic: skip.
    const hostLabel = isGenericHost(host) ? '' : siteLabel(host);
    return topicWords(hostLabel, path);
  } catch {
    return [];
  }
}

/** word → weight for one link (a word counts once per link). */
function linkWords(link: LinkItem): Map<string, number> {
  const weights = new Map<string, number>();
  for (const word of [...topicWords(link.title), ...readUrlWords(link.url)]) {
    weights.set(word, LINK_TEXT_WEIGHT);
  }
  for (const word of topicWords(...link.tags)) {
    weights.set(word, LINK_TAG_WEIGHT);
  }
  return weights;
}

interface CollectionProfile {
  collection: Collection;
  nameWords: Set<string>;
  descriptionWords: Set<string>;
  /** word → summed link weight in this collection. */
  linkWordWeights: Map<string, number>;
}

interface KeywordIndex {
  profiles: CollectionProfile[];
  /** word → number of collections whose links use it. */
  collectionsPerWord: Map<string, number>;
}

function isTopicCollection(collection: Collection): boolean {
  if (collection.isSession || collection.isAutoInbox) return false;
  return !NON_TOPIC_NAMES.has(collection.name.trim().toLowerCase());
}

function buildKeywordIndex(
  collections: readonly Collection[],
  links: readonly LinkItem[],
): KeywordIndex {
  const profiles = new Map<string, CollectionProfile>();
  for (const collection of collections) {
    if (!isTopicCollection(collection)) continue;
    profiles.set(collection.id, {
      collection,
      nameWords: new Set(topicWords(collection.name)),
      descriptionWords: new Set(topicWords(collection.description ?? '')),
      linkWordWeights: new Map(),
    });
  }

  for (const link of links) {
    const profile = profiles.get(link.collectionId);
    if (!profile || link.kind === 'note') continue;
    for (const [word, weight] of linkWords(link)) {
      profile.linkWordWeights.set(
        word,
        (profile.linkWordWeights.get(word) ?? 0) + weight,
      );
    }
  }

  const collectionsPerWord = new Map<string, number>();
  for (const profile of profiles.values()) {
    for (const word of profile.linkWordWeights.keys()) {
      collectionsPerWord.set(word, (collectionsPerWord.get(word) ?? 0) + 1);
    }
  }
  return { profiles: [...profiles.values()], collectionsPerWord };
}

// Auto-Categorize asks once per link with the same arrays: build the index once.
let cachedIndex: {
  collections: readonly Collection[];
  links: readonly LinkItem[];
  index: KeywordIndex;
} | null = null;

function getKeywordIndex(
  collections: readonly Collection[],
  links: readonly LinkItem[],
): KeywordIndex {
  if (
    cachedIndex &&
    cachedIndex.collections === collections &&
    cachedIndex.links === links
  ) {
    return cachedIndex.index;
  }
  const index = buildKeywordIndex(collections, links);
  cachedIndex = { collections, links, index };
  return index;
}

function scoreProfile(
  profile: CollectionProfile,
  pageWords: ReadonlySet<string>,
  index: KeywordIndex,
  ownLinkWeights: ReadonlyMap<string, number>,
  ownOnlySpread: ReadonlyMap<string, number>,
): number {
  let score = 0;
  for (const word of pageWords) {
    if (profile.nameWords.has(word)) score += NAME_WORD_SCORE;
    if (profile.descriptionWords.has(word)) score += DESCRIPTION_WORD_SCORE;
    // The page's own saved copy must not vote for where it already is.
    const evidence =
      (profile.linkWordWeights.get(word) ?? 0) -
      (ownLinkWeights.get(word) ?? 0);
    if (evidence > 0) {
      // Collections that use the word only through the page's own copy
      // do not count toward its spread.
      const spread = Math.max(
        1,
        (index.collectionsPerWord.get(word) ?? 1) -
          (ownOnlySpread.get(word) ?? 0),
      );
      score += Math.min(MAX_LINK_EVIDENCE_PER_WORD, evidence) / spread;
    }
  }
  return score;
}

/**
 * Suggests the collection that clearly shares the most topic words with the
 * page, or null when no collection clearly wins. No AI, no network.
 */
export function matchByKeywords(
  target: CategorizationTarget,
  collections: readonly Collection[],
  links: readonly LinkItem[],
): LibraryMatchResult | null {
  const pageWords = new Set([
    ...topicWords(target.title, ...suggestRuleTags(target)),
    ...readUrlWords(target.url),
  ]);
  if (pageWords.size === 0) return null;

  const index = getKeywordIndex(collections, links);

  // Words of this page's own saved copies, per collection (usually none).
  // Compare normalized URLs: "/a/" and "/a" are the same page.
  const targetUrl = normalizeUrlForComparison(target.url);
  const ownWordsByCollection = new Map<string, Map<string, number>>();
  for (const link of links) {
    if (link.kind === 'note') continue;
    if (normalizeUrlForComparison(link.url) !== targetUrl) continue;
    const counts =
      ownWordsByCollection.get(link.collectionId) ?? new Map<string, number>();
    for (const [word, weight] of linkWords(link)) {
      counts.set(word, (counts.get(word) ?? 0) + weight);
    }
    ownWordsByCollection.set(link.collectionId, counts);
  }

  // word → number of collections that have the word only from the own copy.
  const ownOnlySpread = new Map<string, number>();
  for (const [collectionId, ownWords] of ownWordsByCollection) {
    const profile = index.profiles.find(
      (item) => item.collection.id === collectionId,
    );
    if (!profile) continue;
    for (const [word, weight] of ownWords) {
      if ((profile.linkWordWeights.get(word) ?? 0) - weight <= 0) {
        ownOnlySpread.set(word, (ownOnlySpread.get(word) ?? 0) + 1);
      }
    }
  }

  let best: { profile: CollectionProfile; score: number } | null = null;
  let secondScore = 0;
  const noOwnWords = new Map<string, number>();

  for (const profile of index.profiles) {
    const score = scoreProfile(
      profile,
      pageWords,
      index,
      ownWordsByCollection.get(profile.collection.id) ?? noOwnWords,
      ownOnlySpread,
    );
    if (!best || score > best.score) {
      secondScore = best?.score ?? 0;
      best = { profile, score };
    } else if (score > secondScore) {
      secondScore = score;
    }
  }

  if (!best || best.score < MIN_SCORE) return null;
  if (secondScore > 0 && best.score < secondScore * CLEAR_LEAD_RATIO) {
    return null;
  }
  return {
    collectionId: best.profile.collection.id,
    collectionName: best.profile.collection.name,
    reason: 'keywords',
  };
}
