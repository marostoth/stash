import { describe, expect, it } from 'vitest';

/**
 * Guard for Milestone J (shape and focus):
 * - corners use the theme tokens (`rounded-inner`, `-control`, `-card`,
 *   `-pill`, `-full`), so Sharp and Soft themes reach every part;
 * - keyboard focus uses the one ring in globals.css, so components do not
 *   add their own `focus-visible:ring-*` or hide it with `outline-none`.
 */
const sources = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
);

const BANNED_TOKENS: readonly RegExp[] = [
  /^rounded(?:-(?:sm|md|lg|xl|2xl|3xl))?$/,
  /^rounded(?:-[trbl]{1,2})?-\[\d+(?:\.\d+)?px\]$/,
  /^(?:[a-z0-9-]+:)*focus-visible:(?:ring-.+|outline-none)$/,
];

/** Drops comments so prose such as "rounded cutouts" is not read as a class. */
function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => (line.trim().startsWith('//') ? '' : line))
    .join('\n');
}

/** Class lists: string literals with at least one space between tokens. */
function* classTokens(
  text: string,
): Generator<{ token: string; line: number }> {
  const literal = /(["'`])((?:(?!\1)[^\n\\]|\\.)*)\1/g;
  for (const match of text.matchAll(literal)) {
    const body = match[2] ?? '';
    if (!/\S\s+\S/.test(body)) continue;
    const line = text.slice(0, match.index).split('\n').length;
    for (const token of body.split(/\s+/)) {
      if (token) yield { token, line };
    }
  }
}

describe('shape and focus guard', () => {
  it('reads the app sources', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(100);
  });

  it('uses theme corner tokens and the shared focus ring only', () => {
    const offenders: string[] = [];
    for (const [path, raw] of Object.entries(sources)) {
      const text = stripComments(raw);
      for (const { token, line } of classTokens(text)) {
        if (BANNED_TOKENS.some((re) => re.test(token))) {
          offenders.push(`${path}:${line} ${token}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
