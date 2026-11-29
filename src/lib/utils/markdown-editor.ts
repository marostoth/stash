export type MarkdownFormatAction =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'normal'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'codeblock'
  | 'list'
  | 'ordered-list'
  | 'checklist'
  | 'quote'
  | 'divider'
  | 'link';

export interface TextEditResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

const LINE_PREFIX_MAP = {
  h1: '# ',
  h2: '## ',
  h3: '### ',
  list: '- ',
  checklist: '- [ ] ',
  quote: '> ',
} as const;

const EXISTING_LINE_PREFIX_RE =
  /^(?:#{1,3}\s+|>\s?|-\s+\[[ xX]\]\s+|[-*]\s+|\d+\.\s+)/;

function applyLinePrefix(
  value: string,
  start: number,
  end: number,
  targetPrefix: string,
): TextEditResult {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const nextNewline = value.indexOf('\n', end);
  const blockEnd = nextNewline === -1 ? value.length : nextNewline;
  const block = value.slice(lineStart, blockEnd);
  const lines = block.split('\n');

  const allHavePrefix =
    targetPrefix.length > 0 &&
    lines.every((line) => line.startsWith(targetPrefix));
  const updatedLines = lines.map((line) => {
    if (allHavePrefix) {
      return line.slice(targetPrefix.length);
    }
    const stripped = line.replace(EXISTING_LINE_PREFIX_RE, '');
    return targetPrefix ? `${targetPrefix}${stripped}` : stripped;
  });

  const replacement = updatedLines.join('\n');
  const nextValue =
    value.slice(0, lineStart) + replacement + value.slice(blockEnd);

  if (lines.length === 1) {
    const delta = replacement.length - block.length;
    const nextStart = Math.max(lineStart, start + delta);
    const nextEnd = Math.max(nextStart, end + delta);
    return {
      value: nextValue,
      selectionStart: nextStart,
      selectionEnd: nextEnd,
    };
  }

  return {
    value: nextValue,
    selectionStart: lineStart,
    selectionEnd: lineStart + replacement.length,
  };
}

function applyOrderedList(
  value: string,
  start: number,
  end: number,
): TextEditResult {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const nextNewline = value.indexOf('\n', end);
  const blockEnd = nextNewline === -1 ? value.length : nextNewline;
  const block = value.slice(lineStart, blockEnd);
  const lines = block.split('\n');

  const allOrdered = lines.every((line) => /^\d+\.\s+/.test(line));
  const updatedLines = lines.map((line, idx) => {
    if (allOrdered) {
      return line.replace(/^\d+\.\s+/, '');
    }
    const stripped = line.replace(EXISTING_LINE_PREFIX_RE, '');
    return `${idx + 1}. ${stripped}`;
  });

  const replacement = updatedLines.join('\n');
  const nextValue =
    value.slice(0, lineStart) + replacement + value.slice(blockEnd);

  if (lines.length === 1) {
    const delta = replacement.length - block.length;
    const nextStart = Math.max(lineStart, start + delta);
    const nextEnd = Math.max(nextStart, end + delta);
    return {
      value: nextValue,
      selectionStart: nextStart,
      selectionEnd: nextEnd,
    };
  }

  return {
    value: nextValue,
    selectionStart: lineStart,
    selectionEnd: lineStart + replacement.length,
  };
}

function applyInlineWrap(
  value: string,
  start: number,
  end: number,
  marker: string,
  placeholder: string,
): TextEditResult {
  const selected = value.slice(start, end);
  const mLen = marker.length;

  if (
    start >= mLen &&
    value.slice(start - mLen, start) === marker &&
    value.slice(end, end + mLen) === marker
  ) {
    const nextValue =
      value.slice(0, start - mLen) + selected + value.slice(end + mLen);
    return {
      value: nextValue,
      selectionStart: start - mLen,
      selectionEnd: end - mLen,
    };
  }

  if (
    selected.length >= mLen * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker)
  ) {
    const inner = selected.slice(mLen, selected.length - mLen);
    const nextValue = value.slice(0, start) + inner + value.slice(end);
    return {
      value: nextValue,
      selectionStart: start,
      selectionEnd: start + inner.length,
    };
  }

  if (selected.length > 0) {
    const wrapped = `${marker}${selected}${marker}`;
    const nextValue = value.slice(0, start) + wrapped + value.slice(end);
    return {
      value: nextValue,
      selectionStart: start + mLen,
      selectionEnd: start + mLen + selected.length,
    };
  }

  const inserted = `${marker}${placeholder}${marker}`;
  const nextValue = value.slice(0, start) + inserted + value.slice(end);
  return {
    value: nextValue,
    selectionStart: start + mLen,
    selectionEnd: start + mLen + placeholder.length,
  };
}

function applyCodeBlock(
  value: string,
  start: number,
  end: number,
): TextEditResult {
  const selected = value.slice(start, end);
  const inner = selected.length > 0 ? selected : 'code';
  const prefix = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
  const suffix = end < value.length && value[end] !== '\n' ? '\n' : '';
  const inserted = `${prefix}\`\`\`\n${inner}\n\`\`\`${suffix}`;
  const nextValue = value.slice(0, start) + inserted + value.slice(end);
  const innerStart = start + prefix.length + 4;
  return {
    value: nextValue,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

function applyDivider(
  value: string,
  start: number,
  end: number,
): TextEditResult {
  const prefix = start === 0 ? '' : value[start - 1] === '\n' ? '\n' : '\n\n';
  const inserted = `${prefix}---\n`;
  const nextValue = value.slice(0, start) + inserted + value.slice(end);
  const cursor = start + inserted.length;
  return {
    value: nextValue,
    selectionStart: cursor,
    selectionEnd: cursor,
  };
}

function applyLinkFormat(
  value: string,
  start: number,
  end: number,
): TextEditResult {
  const selected = value.slice(start, end).trim();
  if (/^https?:\/\//i.test(selected)) {
    const inserted = `[link](${selected})`;
    const nextValue = value.slice(0, start) + inserted + value.slice(end);
    return {
      value: nextValue,
      selectionStart: start + 1,
      selectionEnd: start + 5,
    };
  }
  if (selected.length > 0) {
    const urlPlaceholder = 'https://';
    const inserted = `[${selected}](${urlPlaceholder})`;
    const nextValue = value.slice(0, start) + inserted + value.slice(end);
    const urlStart = start + selected.length + 3;
    return {
      value: nextValue,
      selectionStart: urlStart,
      selectionEnd: urlStart + urlPlaceholder.length,
    };
  }

  const inserted = '[link](https://)';
  const nextValue = value.slice(0, start) + inserted + value.slice(end);
  return {
    value: nextValue,
    selectionStart: start + 1,
    selectionEnd: start + 5,
  };
}

/**
 * Pure Markdown selection/cursor formatter shared by Note Cards, Card Note
 * popovers, and Quick Edit modal textareas.
 */
export function applyMarkdownFormat(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  action: MarkdownFormatAction,
): TextEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  switch (action) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'list':
    case 'checklist':
    case 'quote':
      return applyLinePrefix(value, start, end, LINE_PREFIX_MAP[action]);
    case 'normal':
      return applyLinePrefix(value, start, end, '');
    case 'ordered-list':
      return applyOrderedList(value, start, end);
    case 'bold':
      return applyInlineWrap(value, start, end, '**', 'bold');
    case 'italic':
      return applyInlineWrap(value, start, end, '*', 'italic');
    case 'strike':
      return applyInlineWrap(value, start, end, '~~', 'strikethrough');
    case 'code':
      return applyInlineWrap(value, start, end, '`', 'code');
    case 'codeblock':
      return applyCodeBlock(value, start, end);
    case 'divider':
      return applyDivider(value, start, end);
    case 'link':
      return applyLinkFormat(value, start, end);
  }
}

/**
 * Maps standard editor keyboard shortcuts (`Ctrl/Cmd+B`, `I`, `E`, `K`,
 * `Shift+X`) to a `MarkdownFormatAction`, or returns `null`.
 */
export function resolveMarkdownShortcutAction(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): MarkdownFormatAction | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const lower = event.key.toLowerCase();
  if (!event.shiftKey) {
    if (lower === 'b') return 'bold';
    if (lower === 'i') return 'italic';
    if (lower === 'e') return 'code';
    if (lower === 'k') return 'link';
    return null;
  }
  if (lower === 'x') return 'strike';
  return null;
}

/**
 * Smart Enter continuation for Markdown checklists (`- [ ] `), numbered lists
 * (`1. ` -> `2. `), bullet lists (`- ` / `* `), and blockquotes (`> `).
 * Pressing Enter on an empty prefix clears the marker cleanly.
 */
export function handleMarkdownEnterKey(
  value: string,
  selectionStart: number,
  selectionEnd: number,
): TextEditResult | null {
  if (selectionStart !== selectionEnd) return null;

  const lineStart =
    value.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
  const lineBeforeCursor = value.slice(lineStart, selectionStart);
  const nextNewline = value.indexOf('\n', selectionStart);
  const lineEnd = nextNewline === -1 ? value.length : nextNewline;
  const lineAfterCursor = value.slice(selectionStart, lineEnd);

  const clearLine = (): TextEditResult => ({
    value: value.slice(0, lineStart) + value.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart,
  });

  const insertContinuation = (insertion: string): TextEditResult => {
    const nextValue =
      value.slice(0, selectionStart) + insertion + value.slice(selectionStart);
    const nextCursor = selectionStart + insertion.length;
    return {
      value: nextValue,
      selectionStart: nextCursor,
      selectionEnd: nextCursor,
    };
  };

  const checklistMatch = /^(\s*)-\s+\[[ xX]\]\s+(.*)$/.exec(lineBeforeCursor);
  if (checklistMatch) {
    const indent = checklistMatch[1] ?? '';
    const contentBefore = checklistMatch[2] ?? '';
    if (
      contentBefore.trim().length === 0 &&
      lineAfterCursor.trim().length === 0
    ) {
      return clearLine();
    }
    return insertContinuation(`\n${indent}- [ ] `);
  }

  const orderedMatch = /^(\s*)(\d+)\.\s+(.*)$/.exec(lineBeforeCursor);
  if (orderedMatch) {
    const indent = orderedMatch[1] ?? '';
    const currentNum = Number.parseInt(orderedMatch[2] ?? '1', 10) || 1;
    const contentBefore = orderedMatch[3] ?? '';
    if (
      contentBefore.trim().length === 0 &&
      lineAfterCursor.trim().length === 0
    ) {
      return clearLine();
    }
    return insertContinuation(`\n${indent}${currentNum + 1}. `);
  }

  const bulletMatch = /^(\s*[-*]\s+)(.*)$/.exec(lineBeforeCursor);
  if (bulletMatch) {
    const prefix = bulletMatch[1] ?? '- ';
    const contentBefore = bulletMatch[2] ?? '';
    if (
      contentBefore.trim().length === 0 &&
      lineAfterCursor.trim().length === 0
    ) {
      return clearLine();
    }
    return insertContinuation(`\n${prefix}`);
  }

  const quoteMatch = /^(\s*>\s+)(.*)$/.exec(lineBeforeCursor);
  if (quoteMatch) {
    const prefix = quoteMatch[1] ?? '> ';
    const contentBefore = quoteMatch[2] ?? '';
    if (
      contentBefore.trim().length === 0 &&
      lineAfterCursor.trim().length === 0
    ) {
      return clearLine();
    }
    return insertContinuation(`\n${prefix}`);
  }

  return null;
}

/**
 * Shared React textarea `onKeyDown` helper that wires `Ctrl/Cmd+B/I/E/K/Shift+X`
 * formatting shortcuts and smart `Enter` list/checklist/quote continuation.
 * Returns `true` when the keydown event was handled.
 */
export function handleMarkdownTextareaKeyDown(
  event: {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    preventDefault: () => void;
    currentTarget: HTMLTextAreaElement;
  },
  value: string,
  onChange: (nextValue: string) => void,
  onAfterEdit?: () => void,
): boolean {
  const target = event.currentTarget;
  const shortcutAction = resolveMarkdownShortcutAction(event);
  if (shortcutAction) {
    event.preventDefault();
    const next = applyMarkdownFormat(
      value,
      target.selectionStart,
      target.selectionEnd,
      shortcutAction,
    );
    onChange(next.value);
    requestAnimationFrame(() => {
      target.setSelectionRange(next.selectionStart, next.selectionEnd);
      onAfterEdit?.();
    });
    return true;
  }

  if (
    event.key === 'Enter' &&
    !event.shiftKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey
  ) {
    const next = handleMarkdownEnterKey(
      value,
      target.selectionStart,
      target.selectionEnd,
    );
    if (next) {
      event.preventDefault();
      onChange(next.value);
      requestAnimationFrame(() => {
        target.setSelectionRange(next.selectionStart, next.selectionEnd);
        onAfterEdit?.();
      });
      return true;
    }
  }

  return false;
}
