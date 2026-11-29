import { describe, expect, it } from 'vitest';
import {
  applyMarkdownFormat,
  handleMarkdownEnterKey,
  resolveMarkdownShortcutAction,
} from '@/lib/utils/markdown-editor';

describe('Mini Markdown editor helpers', () => {
  it('wraps and unwraps inline bold, italic, strike, code, and links cleanly', () => {
    const bolded = applyMarkdownFormat('hello world', 6, 11, 'bold');
    expect(bolded.value).toBe('hello **world**');
    expect(bolded.value.slice(bolded.selectionStart, bolded.selectionEnd)).toBe(
      'world',
    );

    const unbolded = applyMarkdownFormat(
      bolded.value,
      bolded.selectionStart,
      bolded.selectionEnd,
      'bold',
    );
    expect(unbolded.value).toBe('hello world');

    const struck = applyMarkdownFormat('hello world', 6, 11, 'strike');
    expect(struck.value).toBe('hello ~~world~~');

    const emptyCode = applyMarkdownFormat('', 0, 0, 'code');
    expect(emptyCode.value).toBe('`code`');
    expect(
      emptyCode.value.slice(emptyCode.selectionStart, emptyCode.selectionEnd),
    ).toBe('code');

    const linkFromUrl = applyMarkdownFormat(
      'https://example.com',
      0,
      19,
      'link',
    );
    expect(linkFromUrl.value).toBe('[link](https://example.com)');
  });

  it('supports H1/H2/H3/normal, ordered lists, checklists, quotes, code blocks, and dividers', () => {
    const h1 = applyMarkdownFormat('Title', 0, 5, 'h1');
    expect(h1.value).toBe('# Title');
    const h3 = applyMarkdownFormat(h1.value, 2, 7, 'h3');
    expect(h3.value).toBe('### Title');
    const normal = applyMarkdownFormat(h3.value, 4, 9, 'normal');
    expect(normal.value).toBe('Title');

    const numbered = applyMarkdownFormat(
      'First\nSecond',
      0,
      12,
      'ordered-list',
    );
    expect(numbered.value).toBe('1. First\n2. Second');
    const unnumbered = applyMarkdownFormat(
      numbered.value,
      numbered.selectionStart,
      numbered.selectionEnd,
      'ordered-list',
    );
    expect(unnumbered.value).toBe('First\nSecond');

    const checked = applyMarkdownFormat(
      'Buy milk\nShip v1.30',
      0,
      18,
      'checklist',
    );
    expect(checked.value).toBe('- [ ] Buy milk\n- [ ] Ship v1.30');

    const quoted = applyMarkdownFormat('Important', 0, 9, 'quote');
    expect(quoted.value).toBe('> Important');

    const fenced = applyMarkdownFormat('const a = 1', 0, 11, 'codeblock');
    expect(fenced.value).toBe('```\nconst a = 1\n```');

    const divided = applyMarkdownFormat('Top', 3, 3, 'divider');
    expect(divided.value).toBe('Top\n\n---\n');
  });

  it('auto-continues checklists, numbered lists, bullets, and quotes on Enter', () => {
    const nextTask = handleMarkdownEnterKey('- [x] Done task', 15, 15);
    expect(nextTask?.value).toBe('- [x] Done task\n- [ ] ');

    const clearedEmpty = handleMarkdownEnterKey('- [ ] ', 6, 6);
    expect(clearedEmpty?.value).toBe('');
    expect(clearedEmpty?.selectionStart).toBe(0);

    const nextNum = handleMarkdownEnterKey('1. First step', 13, 13);
    expect(nextNum?.value).toBe('1. First step\n2. ');

    const clearedNum = handleMarkdownEnterKey('2. ', 3, 3);
    expect(clearedNum?.value).toBe('');

    const nextQuote = handleMarkdownEnterKey('> Thought', 9, 9);
    expect(nextQuote?.value).toBe('> Thought\n> ');

    const normalText = handleMarkdownEnterKey('Just a sentence', 15, 15);
    expect(normalText).toBeNull();
  });

  it('resolves standard formatting keyboard shortcuts cleanly', () => {
    const base = {
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    };
    expect(resolveMarkdownShortcutAction({ ...base, key: 'b' })).toBe('bold');
    expect(resolveMarkdownShortcutAction({ ...base, key: 'i' })).toBe('italic');
    expect(resolveMarkdownShortcutAction({ ...base, key: 'e' })).toBe('code');
    expect(resolveMarkdownShortcutAction({ ...base, key: 'k' })).toBe('link');
    expect(
      resolveMarkdownShortcutAction({ ...base, shiftKey: true, key: 'X' }),
    ).toBe('strike');
    expect(resolveMarkdownShortcutAction({ ...base, key: 'z' })).toBeNull();
  });
});
