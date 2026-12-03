import { describe, expect, it } from 'vitest';
import {
  extractNotePreviewText,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  toggleMarkdownCheckboxLine,
} from '@/lib/utils/mini-markdown';

describe('mini-markdown parser & helpers', () => {
  it('parses headings, paragraphs, bullet lists, and checklists with exact line indices', () => {
    const md = [
      '# Sprint Notes',
      '## Checklist',
      '- [ ] Buy milk',
      '- [x] Ship release',
      '',
      'First line',
      'Second line',
      '',
      '- Bullet one',
      '* Bullet two',
    ].join('\n');

    const blocks = parseMarkdownBlocks(md);
    expect(blocks).toEqual([
      { type: 'heading', level: 1, text: 'Sprint Notes', lineIndex: 0 },
      { type: 'heading', level: 2, text: 'Checklist', lineIndex: 1 },
      {
        type: 'checklist',
        items: [
          { text: 'Buy milk', checked: false, lineIndex: 2 },
          { text: 'Ship release', checked: true, lineIndex: 3 },
        ],
      },
      {
        type: 'paragraph',
        lines: [
          { text: 'First line', lineIndex: 5 },
          { text: 'Second line', lineIndex: 6 },
        ],
      },
      {
        type: 'list',
        items: [
          { text: 'Bullet one', lineIndex: 8 },
          { text: 'Bullet two', lineIndex: 9 },
        ],
      },
    ]);
  });

  it('parses inline bold, italic, code, markdown links, and bare http(s) URLs while rejecting unsafe schemes', () => {
    const tokens = parseInlineMarkdown(
      'Check **bold**, *italic*, `code`, [Docs](https://example.com/docs), https://stash.dev/app. Also [bad](javascript:alert(1))!',
    );

    expect(tokens).toEqual([
      { type: 'text', value: 'Check ' },
      { type: 'bold', value: 'bold' },
      { type: 'text', value: ', ' },
      { type: 'italic', value: 'italic' },
      { type: 'text', value: ', ' },
      { type: 'code', value: 'code' },
      { type: 'text', value: ', ' },
      { type: 'link', label: 'Docs', href: 'https://example.com/docs' },
      { type: 'text', value: ', ' },
      {
        type: 'link',
        label: 'https://stash.dev/app',
        href: 'https://stash.dev/app',
      },
      { type: 'text', value: '. Also [bad](javascript:alert(1))!' },
    ]);
  });

  it('toggles checklist items on the exact 0-based line without touching surrounding lines', () => {
    const md = ['# Tasks', '- [ ] First', '- [x] Second'].join('\n');
    const toggled1 = toggleMarkdownCheckboxLine(md, 1);
    expect(toggled1).toBe(
      ['# Tasks', '- [x] First', '- [x] Second'].join('\n'),
    );

    const toggled2 = toggleMarkdownCheckboxLine(toggled1, 2);
    expect(toggled2).toBe(
      ['# Tasks', '- [x] First', '- [ ] Second'].join('\n'),
    );

    // Non-checklist line is untouched
    expect(toggleMarkdownCheckboxLine(md, 0)).toBe(md);
  });

  it('extracts clean plain-text single-line previews', () => {
    const preview = extractNotePreviewText(
      '## Plan\n- [ ] Review **PR** with `vitest`\n[Link](https://example.com)',
    );
    expect(preview).toBe('Plan · ☐ Review PR with vitest · Link');
  });

  it('shows finished tasks as ticked in previews', () => {
    const preview = extractNotePreviewText(
      ['- [x] Boots', '* [X] Jacket', '- [ ] Camera'].join('\n'),
    );
    expect(preview).toBe('☑ Boots · ☑ Jacket · ☐ Camera');
  });

  it('parses strikethrough, ordered lists, blockquotes, dividers, and fenced code blocks', () => {
    const inline = parseInlineMarkdown('~~old~~ **new**');
    expect(inline).toEqual([
      { type: 'strike', value: 'old' },
      { type: 'text', value: ' ' },
      { type: 'bold', value: 'new' },
    ]);

    const blocks = parseMarkdownBlocks(
      '1. Step one\n2. Step two\n\n> Remember this\n\n---\n\n```ts\nconst x = 1;\n```',
    );
    expect(blocks.map((b) => b.type)).toEqual([
      'ordered-list',
      'blockquote',
      'divider',
      'code-block',
    ]);
    const codeBlock = blocks[3];
    expect(codeBlock?.type === 'code-block' && codeBlock.code).toBe(
      'const x = 1;',
    );
  });
});
