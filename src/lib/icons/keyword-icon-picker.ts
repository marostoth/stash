import { type CatalogIconEntry, ICON_CATALOG } from '@/lib/icons/catalog';

/** A word in the collection name counts more than a word in its link titles. */
const NAME_WORD_SCORE = 3;
const TITLE_WORD_SCORE = 1;
/** One name word, or two title words, are enough to pick an icon. */
const MIN_SCORE = 2;

function singular(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2)
    .map(singular);
}

function entryWords(entry: CatalogIconEntry): Set<string> {
  return new Set([
    ...toWords(entry.key),
    ...toWords(entry.label),
    ...entry.keywords.flatMap(toWords),
  ]);
}

const ENTRY_WORDS: ReadonlyArray<{ key: string; words: Set<string> }> =
  ICON_CATALOG.map((entry) => ({ key: entry.key, words: entryWords(entry) }));

/**
 * Picks a catalog icon for a collection with plain word matching, no AI.
 * "Recipes" → utensils, "Dev Docs" → code. Returns null when nothing clearly
 * matches, so a collection never gets a random icon.
 */
export function pickIconByKeywords(
  name: string,
  sampleLinkTitles: readonly string[] = [],
): string | null {
  const nameWords = new Set(toWords(name));
  const titleWords = new Set(sampleLinkTitles.flatMap(toWords));
  if (nameWords.size === 0 && titleWords.size === 0) return null;

  let bestKey: string | null = null;
  let bestScore = 0;
  for (const { key, words } of ENTRY_WORDS) {
    let score = 0;
    for (const word of nameWords) {
      if (words.has(word)) score += NAME_WORD_SCORE;
    }
    for (const word of titleWords) {
      if (words.has(word)) score += TITLE_WORD_SCORE;
    }
    // Ties keep the earlier catalog entry, so the result is stable.
    if (score > bestScore) {
      bestScore = score;
      bestKey = key;
    }
  }
  return bestScore >= MIN_SCORE ? bestKey : null;
}
