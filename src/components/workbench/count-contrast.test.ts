import { describe, expect, it } from 'vitest';

// Screen review 2026-12-03, finding 7: muted text on a raised chip, or accent
// text on the accent tint, reads below 4.5:1 in some themes (measured in
// src/lib/themes/contrast.test.ts). So a count on such a chip must switch to
// the normal text colour when the chip is raised or tinted.
const sources = import.meta.glob<string>(
  ['./space-bar.tsx', './top-bar-app-actions.tsx'],
  { query: '?raw', import: 'default', eager: true },
);

/** The className source of every count span (`tabular-nums text-meta`). */
function countSpans(text = ''): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(/<span\s+className=(\{[^}]*\}|"[^"]*")/g)) {
    const cls = match[1] ?? '';
    if (cls.includes('tabular-nums text-meta')) found.push(cls);
  }
  return found;
}

describe('counts on raised or tinted chips', () => {
  it('the Space and Notes chip counts change colour with the chip', () => {
    const spans = countSpans(sources['./space-bar.tsx']);
    expect(spans.length).toBeGreaterThanOrEqual(2);
    for (const span of spans) {
      expect(span, 'a fixed muted count').not.toMatch(/^"/);
      expect(span).toContain("'text-fg'");
    }
  });

  it('the Open Tabs count uses the normal text colour when the sidebar shows', () => {
    const spans = countSpans(sources['./top-bar-app-actions.tsx']);
    expect(spans).toHaveLength(1);
    expect(spans[0]).toMatch(/sidebarVisible && 'text-fg'/);
  });
});
