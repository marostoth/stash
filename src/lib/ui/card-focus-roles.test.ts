import { describe, expect, it } from 'vitest';

/**
 * Spec 002 guard (screen findings 5 and 6):
 * - each drag wrapper sets its own `role`, so the drag library does not wrap
 *   a card or an open tab row in `role="button"` (no buttons inside buttons);
 * - a card has one roving Tab stop; its star, drawer and note buttons skip Tab.
 */
const sources = import.meta.glob<string>(
  [
    '/src/components/workbench/link-card.tsx',
    '/src/components/workbench/note-card.tsx',
    '/src/components/workbench/open-tab-row.tsx',
    '/src/components/workbench/card-action-drawer.tsx',
    '/src/components/workbench/card-note-popover.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
);

const read = (name: string): string => {
  const text = sources[`/src/components/workbench/${name}`];
  if (!text) throw new Error(`missing source ${name}`);
  return text;
};

/** The JSX tag that receives the drag library's `ref`. */
function dragHostTag(text: string, refName: string): string {
  const at = text.indexOf(`ref={${refName}}`);
  expect(at).toBeGreaterThan(-1);
  const open = text.lastIndexOf('<', at);
  const close = text.indexOf('>', at);
  return text.slice(open, close);
}

describe('drag wrappers set their own role', () => {
  it.each([
    ['link-card.tsx', 'ref'],
    ['note-card.tsx', 'setOuterSlotRef'],
    ['open-tab-row.tsx', 'ref'],
  ])('%s', (file, refName) => {
    expect(dragHostTag(read(file), refName)).toMatch(/\brole="listitem"/);
  });
});

describe('one Tab stop per board', () => {
  it('the link card link uses the roving Tab stop', () => {
    const text = read('link-card.tsx');
    expect(text).toMatch(/useCardFocus\(link\.id\)/);
    expect(text).toMatch(/<a\s[^>]*\{\.\.\.cardFocus\}/);
  });

  it('the note card uses the roving Tab stop on its drag wrapper', () => {
    const text = read('note-card.tsx');
    expect(text).toMatch(/useCardFocus\(link\.id\)/);
    expect(dragHostTag(text, 'setOuterSlotRef')).toContain('{...cardFocus}');
  });

  it('the five drawer buttons always skip Tab (Move: spec 003)', () => {
    const drawer = read('card-action-drawer.tsx');
    expect(drawer.match(/tabIndex=\{-1\}/g)?.length).toBe(5);
    expect(drawer).not.toMatch(/tabIndex=\{expanded/);
  });

  it('the card note button skips Tab', () => {
    expect(read('card-note-popover.tsx')).toMatch(/tabIndex=\{-1\}/);
  });
});
