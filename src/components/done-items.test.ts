import { describe, expect, it } from 'vitest';

// Screen review 2026-12-03, finding 11: done items faded the whole row, so
// their muted text read at about 2.6:1 (rule 4.5:1). Muted text alone passes
// (src/lib/themes/contrast.test.ts), so a done item must not fade its text.
// The strike-through and the ticked box still show that it is done.
const sources = import.meta.glob<string>(
  [
    './workbench/details-row.tsx',
    './workbench/link-card.tsx',
    './sidepanel/side-panel-link-row.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
);

describe('done items keep readable text', () => {
  for (const [file, text] of Object.entries(sources)) {
    it(`${file}: a done item does not fade with opacity`, () => {
      expect(text, 'the strike-through on done text').toMatch(/line-through/);
      const faded = text
        .split('\n')
        .filter((line) => line.includes('isChecked') && /opacity-/.test(line));
      expect(faded).toEqual([]);
    });
  }
});
