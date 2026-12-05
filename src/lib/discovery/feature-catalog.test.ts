import { describe, expect, it } from 'vitest';
import {
  FEATURE_CATALOG,
  hasVisibleEntryPoint,
} from '@/lib/discovery/feature-catalog';
import { SHORTCUT_GROUPS } from '@/lib/shortcuts/shortcut-catalog';

describe('Feature Catalog', () => {
  it('has unique feature ids and unique shortcut row ids', () => {
    const featureIds = FEATURE_CATALOG.map((entry) => entry.id);
    expect(new Set(featureIds).size).toBe(featureIds.length);

    const shortcutIds = FEATURE_CATALOG.flatMap((entry) =>
      (entry.shortcuts ?? []).map((row) => row.id),
    );
    expect(new Set(shortcutIds).size).toBe(shortcutIds.length);
  });

  it('gives every feature a name and a one-sentence summary', () => {
    for (const entry of FEATURE_CATALOG) {
      expect(entry.name.trim(), entry.id).not.toBe('');
      expect(entry.summary.trim(), entry.id).toMatch(/^[A-Z].*\.$/);
      expect(entry.entryPoints.length, entry.id).toBeGreaterThan(0);
      for (const point of entry.entryPoints) {
        expect(point.where.trim(), entry.id).not.toBe('');
      }
    }
  });

  it('has no feature that only a secret move can reach', () => {
    const hidden = FEATURE_CATALOG.filter(
      (entry) => !entry.keyboardNative && !hasVisibleEntryPoint(entry),
    ).map((entry) => entry.id);
    expect(hidden).toEqual([]);
  });

  it('lists every keyboard-native feature in the Shortcuts panel', () => {
    for (const entry of FEATURE_CATALOG.filter((e) => e.keyboardNative)) {
      expect(entry.shortcuts?.length ?? 0, entry.id).toBeGreaterThan(0);
    }
  });

  it('gives multi-select a visible menu entry, not only Alt/Shift+Click', () => {
    const multiSelect = FEATURE_CATALOG.find((e) => e.id === 'multi-select');
    expect(multiSelect?.entryPoints.some((p) => p.kind === 'menu')).toBe(true);
  });

  it('uses plain x.y.z versions for "since"', () => {
    for (const entry of FEATURE_CATALOG) {
      if (entry.since !== undefined) {
        expect(entry.since, entry.id).toMatch(/^\d+\.\d+\.\d+$/);
      }
    }
  });

  it('feeds every catalog shortcut row into the Shortcuts panel', () => {
    const catalogRows = FEATURE_CATALOG.flatMap((e) => e.shortcuts ?? []);
    const panelRows = SHORTCUT_GROUPS.flatMap((group) => group.items);
    expect(panelRows.map((row) => row.id).sort()).toEqual(
      catalogRows.map((row) => row.id).sort(),
    );
  });
});

describe('Quick Edit ways in (spec 001)', () => {
  it('lists the pencil on a card, and not right-click', () => {
    const quickEdit = FEATURE_CATALOG.find(
      (entry) => entry.id === 'quick-edit',
    );
    const ways = (quickEdit?.entryPoints ?? []).map((point) => point.where);
    expect(ways.some((where) => /pencil/i.test(where))).toBe(true);
    expect(ways.some((where) => /right-click/i.test(where))).toBe(false);
  });
});
