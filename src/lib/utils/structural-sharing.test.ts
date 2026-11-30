import { describe, expect, it } from 'vitest';
import {
  jsonEqual,
  propsEqualWithShallowArrays,
  reuseUnchangedItems,
} from '@/lib/utils/structural-sharing';

describe('jsonEqual', () => {
  it('compares nested JSON data by value', () => {
    expect(jsonEqual({ a: [1, { b: 'x' }] }, { a: [1, { b: 'x' }] })).toBe(
      true,
    );
    expect(jsonEqual({ a: [1, { b: 'x' }] }, { a: [1, { b: 'y' }] })).toBe(
      false,
    );
    expect(jsonEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(jsonEqual([1], { 0: 1 })).toBe(false);
    expect(jsonEqual(null, {})).toBe(false);
  });
});

describe('reuseUnchangedItems', () => {
  const a = { id: 'a', title: 'A', tags: ['x'] };
  const b = { id: 'b', title: 'B', tags: [] as string[] };

  it('keeps old objects for unchanged items after a fresh parse', () => {
    const fresh = JSON.parse(JSON.stringify([a, b, { id: 'c', title: 'C' }]));
    const result = reuseUnchangedItems<{ id: string }>([a, b], fresh);
    expect(result[0]).toBe(a);
    expect(result[1]).toBe(b);
    expect(result[2]).toBe(fresh[2]);
  });

  it('uses the new object when an item changed', () => {
    const changed = { ...a, title: 'A2' };
    const result = reuseUnchangedItems([a, b], [changed, { ...b }]);
    expect(result[0]).toBe(changed);
    expect(result[1]).toBe(b);
  });

  it('returns the previous array when nothing changed', () => {
    const prev = [a, b];
    expect(reuseUnchangedItems(prev, [{ ...a }, { ...b }])).toBe(prev);
  });

  it('follows the new order and drops removed items', () => {
    const result = reuseUnchangedItems([a, b], [{ ...b }]);
    expect(result).toEqual([b]);
    expect(result[0]).toBe(b);
  });
});

describe('propsEqualWithShallowArrays', () => {
  it('treats arrays with the same items as equal', () => {
    const item = { id: 'a' };
    expect(
      propsEqualWithShallowArrays(
        { links: [item], n: 1 },
        { links: [item], n: 1 },
      ),
    ).toBe(true);
    expect(
      propsEqualWithShallowArrays(
        { links: [item], n: 1 },
        { links: [{ id: 'a' }], n: 1 },
      ),
    ).toBe(false);
    expect(
      propsEqualWithShallowArrays({ links: [item] }, { links: [item, item] }),
    ).toBe(false);
  });
});
