/**
 * Keeps unchanged objects identical across storage updates.
 *
 * `chrome.storage` hands every watcher a freshly parsed copy of the whole
 * list, so one new collection (e.g. a 48-tab Save Session) would otherwise
 * give every existing link a new object and redraw every card on the board.
 * Reusing the old object when nothing in it changed lets `memo` cards skip.
 */

/** Deep equality for plain JSON-like data (objects, arrays, primitives). */
export function jsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null
  ) {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    return a.every((item, i) => jsonEqual(item, b[i]));
  }
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const keys = Object.keys(aRecord);
  if (keys.length !== Object.keys(bRecord).length) return false;
  return keys.every(
    (key) => key in bRecord && jsonEqual(aRecord[key], bRecord[key]),
  );
}

/**
 * Returns `next`, but with every item that is deep-equal to the item with the
 * same `id` in `prev` replaced by that old object. Returns `prev` itself when
 * nothing changed at all.
 */
export function reuseUnchangedItems<T extends { id: string }>(
  prev: T[],
  next: T[],
): T[] {
  if (prev.length === 0) return next;
  const prevById = new Map(prev.map((item) => [item.id, item]));
  let allSame = prev.length === next.length;
  const result = next.map((item, i) => {
    const old = prevById.get(item.id);
    const kept = old !== undefined && jsonEqual(old, item) ? old : item;
    if (kept !== prev[i]) allSame = false;
    return kept;
  });
  return allSame ? prev : result;
}

/**
 * `memo` comparator: props are equal by identity, except arrays, which are
 * equal when they hold the same items in the same order (so a freshly
 * filtered list of unchanged links does not force a redraw).
 */
export function propsEqualWithShallowArrays<P extends object>(
  prev: Readonly<P>,
  next: Readonly<P>,
): boolean {
  const keys = Object.keys(prev) as (keyof P)[];
  if (keys.length !== Object.keys(next).length) return false;
  return keys.every((key) => {
    const a = prev[key];
    const b = next[key];
    if (Object.is(a, b)) return true;
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, i) => Object.is(item, b[i]))
    );
  });
}
