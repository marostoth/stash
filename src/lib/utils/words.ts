/** Words that end in "s" but are not plurals ("news" must not become "new"). */
const KEEP_AS_IS = new Set([
  'analytics',
  'atlas',
  'bus',
  'canvas',
  'gas',
  'graphics',
  'ios',
  'kubernetes',
  'lens',
  'macos',
  'maths',
  'news',
  'physics',
  'plus',
  'series',
]);

/** "recipes" → "recipe", "categories" → "category"; keeps "glass", "css". */
export function singularWord(word: string): string {
  if (KEEP_AS_IS.has(word)) return word;
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

/**
 * Lower-case words of at least 2 characters, in singular form. Splits on
 * anything that is not a letter or digit (in any alphabet: "café", "für",
 * "кулинария"), so URL paths and kebab tags work.
 */
export function splitWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2)
    .map(singularWord);
}
