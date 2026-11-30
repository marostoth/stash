import { describe, expect, it } from 'vitest';
import { filterHiddenChecked } from '@/lib/utils/checked-filter';

const LINKS = [
  { id: 'a', checked: true },
  { id: 'b', checked: false },
  { id: 'c', checked: true },
];

describe('filterHiddenChecked', () => {
  it('keeps everything when Hide done is off', () => {
    expect(filterHiddenChecked(LINKS, false).map((l) => l.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('hides checked links but keeps the revealed Locate target', () => {
    expect(filterHiddenChecked(LINKS, true).map((l) => l.id)).toEqual(['b']);
    expect(filterHiddenChecked(LINKS, true, 'c').map((l) => l.id)).toEqual([
      'b',
      'c',
    ]);
  });
});
