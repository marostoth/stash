import { describe, expect, it } from 'vitest';
import { TYPE_SCALE } from '@/lib/utils/cn';

/**
 * Guard for the Milestone I type scale: components may only use the six
 * `text-<token>` sizes from globals.css (plus `text-xl` for the empty-state
 * hero and relative `em` sizes). Fixed pixel sizes and Tailwind's default
 * `text-xs/sm/base/lg` let the scale drift again.
 */
const sources = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
);

const BANNED =
  /(?:^|[\s'"`:!{])text-(?:\[\d+(?:\.\d+)?(?:px|rem)\]|xs|sm|base|lg|2xl|3xl)(?=$|[\s'"`}])/gm;

describe('type scale guard', () => {
  it('reads the app sources', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(100);
  });

  it('uses only the six type tokens for font sizes', () => {
    const offenders: string[] = [];
    for (const [path, text] of Object.entries(sources)) {
      for (const match of text.matchAll(BANNED)) {
        const line = text.slice(0, match.index).split('\n').length;
        offenders.push(`${path}:${line} ${match[0].trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('has exactly six tokens', () => {
    expect(TYPE_SCALE).toEqual([
      'micro',
      'meta',
      'ui',
      'body',
      'title',
      'heading',
    ]);
  });
});
