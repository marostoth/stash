import { describe, expect, it } from 'vitest';
import {
  DETAILS_GRID_CLASS,
  DETAILS_GRID_WITH_PRICE_CLASS,
} from '@/config/details-grid';

const ROW_GAP_PX = 14;
/** `px-3.5` on both sides and a 1px section border on both sides. */
const ROW_EDGES_PX = 30;
/** 1024px window, minus Open Tabs (280), page edges (64) and scrollbar (8). */
const SMALLEST_BOARD_PX = 672;

interface Layout {
  below: number;
  columns: string[];
}

/** The layouts for windows of at least 768px, widest first. */
function layoutsOf(className: string): Layout[] {
  const layouts = [
    ...className.matchAll(/(\S*?)grid-cols-\[(\S+?)\](?=\s|$)/g),
  ].flatMap(([, variant = '', columns = '']) => {
    const below = /^md:@max-\[(\d+)px\]:$/.exec(variant)?.[1];
    if (variant !== '' && below === undefined) return [];
    return [
      {
        below: below === undefined ? Number.POSITIVE_INFINITY : Number(below),
        columns: columns.split('_'),
      },
    ];
  });
  return layouts.sort((a, b) => b.below - a.below);
}

function smallestWidth(columns: string[]): number {
  const widths = columns.map((column) => Number(/(\d+)px/.exec(column)?.[1]));
  return (
    widths.reduce((sum, width) => sum + width, 0) +
    (columns.length - 1) * ROW_GAP_PX +
    ROW_EDGES_PX
  );
}

describe.each([
  ['with prices', DETAILS_GRID_WITH_PRICE_CLASS, 8, 6],
  ['without prices', DETAILS_GRID_CLASS, 6, 5],
])('Details columns %s', (_name, className, fullColumns, narrowColumns) => {
  const layouts = layoutsOf(className);

  it('shows every column on a wide board', () => {
    expect(layouts[0]?.columns).toHaveLength(fullColumns);
  });

  it('never needs more width than the board has', () => {
    layouts.forEach((layout, index) => {
      const narrowest = layouts[index + 1]?.below;
      if (narrowest === undefined) return;
      expect(smallestWidth(layout.columns)).toBeLessThanOrEqual(narrowest);
    });
  });

  it('fits a 1024px window with Open Tabs open', () => {
    const layout = layouts
      .filter(({ below }) => SMALLEST_BOARD_PX < below)
      .at(-1);
    expect(smallestWidth(layout?.columns ?? [])).toBeLessThanOrEqual(
      SMALLEST_BOARD_PX,
    );
    expect(layout?.columns).toHaveLength(narrowColumns);
  });
});
