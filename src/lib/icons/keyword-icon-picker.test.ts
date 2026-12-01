import { describe, expect, it } from 'vitest';
import { isValidCatalogIcon } from '@/lib/icons/catalog';
import { pickIconByKeywords } from '@/lib/icons/keyword-icon-picker';

describe('pickIconByKeywords', () => {
  it('matches collection names to catalog icons', () => {
    for (const [name, icon] of [
      ['Recipes', 'utensils'],
      ['Music', 'music'],
      ['Travel plans', 'plane'],
    ] as const) {
      const picked = pickIconByKeywords(name);
      expect(picked, name).toBe(icon);
      expect(isValidCatalogIcon(picked ?? '')).toBe(true);
    }
  });

  it('uses link titles when the name alone is not clear', () => {
    expect(
      pickIconByKeywords('Weekend', ['Best recipe', 'Cooking pasta']),
    ).toBe('utensils');
  });

  it('returns null when nothing clearly matches', () => {
    expect(pickIconByKeywords('Zxqv')).toBeNull();
    expect(pickIconByKeywords('', [])).toBeNull();
  });
});
