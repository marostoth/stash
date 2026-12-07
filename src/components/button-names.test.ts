import { describe, expect, it } from 'vitest';

// Screen reviews found icon-only buttons that screen readers announce as just
// "button". A tooltip (Tip) is not a name: it shows on hover only. This scan
// catches a plain <button> whose content is only icons and has no aria-label.
const sources = import.meta.glob<string>(
  ['/src/**/*.tsx', '!/src/**/*.test.tsx'],
  { query: '?raw', import: 'default', eager: true },
);

/** Index of the `>` that ends a JSX opening tag, skipping `>` inside {...}. */
function tagEnd(text: string, from: number): number {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
    else if (text[i] === '>' && depth === 0) return i;
  }
  return -1;
}

/** True when the button body holds only self-closing tags (icons), no text. */
function onlyIcons(body: string): boolean {
  let rest = body;
  for (let i = 0; i < 5; i++) rest = rest.replace(/<[A-Za-z][^<>]*?\/>/g, '');
  rest = rest.replace(/<\/?[A-Za-z][\s\S]*?>/g, '');
  return rest.replace(/\s+/g, '') === '';
}

function unnamedIconButtons(text: string): number[] {
  const lines: number[] = [];
  let from = 0;
  for (;;) {
    const start = text.indexOf('<button', from);
    if (start < 0) return lines;
    const end = tagEnd(text, start);
    if (end < 0) return lines;
    from = end + 1;
    const attrs = text.slice(start, end);
    if (attrs.endsWith('/')) continue;
    if (/aria-label|aria-labelledby|\{\.\.\./.test(attrs)) continue;
    const close = text.indexOf('</button>', end);
    if (close < 0) return lines;
    if (onlyIcons(text.slice(end + 1, close))) {
      lines.push(text.slice(0, start).split('\n').length);
    }
  }
}

describe('icon-only buttons have a name', () => {
  it('finds an unnamed icon button, and accepts a named one', () => {
    const unnamed = `<Tip label="Sort"><button type="button" onClick={() => go()}>
      <Star className="h-3 w-3" />
    </button></Tip>`;
    const named = '<button type="button" aria-label="Sort"><Star /></button>';
    const withText = '<button type="button"><Star /> Sort</button>';
    expect(unnamedIconButtons(unnamed)).toEqual([1]);
    expect(unnamedIconButtons(named)).toEqual([]);
    expect(unnamedIconButtons(withText)).toEqual([]);
  });

  it('every icon-only button in src has an aria-label', () => {
    const found = Object.entries(sources).flatMap(([file, text]) =>
      unnamedIconButtons(text).map((line) => `${file}:${line}`),
    );
    expect(found).toEqual([]);
  });
});
