import { isSafeHttpUrl } from '@/lib/utils/url';

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export interface ChecklistItem {
  text: string;
  checked: boolean;
  lineIndex: number;
}

export interface ListItem {
  text: string;
  lineIndex: number;
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string; lineIndex: number }
  | { type: 'checklist'; items: ChecklistItem[] }
  | { type: 'list'; items: ListItem[] }
  | { type: 'paragraph'; lines: ListItem[] };

const CHECKBOX_LINE_RE = /^(\s*[-*]\s+\[)([ xX])(\]\s+)(.*)$/;
const BULLET_LINE_RE = /^\s*[-*]\s+(.*)$/;
const HEADING_LINE_RE = /^(#{1,3})\s+(.*)$/;

/**
 * Pure left-to-right inline Markdown scanner supporting `` `code` ``,
 * `[label](https://...)`, bare `http(s)://...`, `**bold**`, and `*italic*`.
 * Rejects non-http(s) URLs so unsafe schemes render strictly as plain text.
 */
export function parseInlineMarkdown(raw: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let cursor = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      tokens.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  while (cursor < raw.length) {
    const ch = raw[cursor];

    // 1. Inline code: `...`
    if (ch === '`') {
      const end = raw.indexOf('`', cursor + 1);
      if (end > cursor + 1) {
        flushText();
        tokens.push({ type: 'code', value: raw.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
    }

    // 2. Markdown link: [label](url)
    if (ch === '[') {
      const closeBracket = raw.indexOf(']', cursor + 1);
      if (closeBracket > cursor + 1 && raw[closeBracket + 1] === '(') {
        const closeParen = raw.indexOf(')', closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const label = raw.slice(cursor + 1, closeBracket);
          const href = raw.slice(closeBracket + 2, closeParen).trim();
          if (isSafeHttpUrl(href)) {
            flushText();
            tokens.push({ type: 'link', label, href });
            cursor = closeParen + 1;
            continue;
          }
        }
      }
    }

    // 3. Bare http(s):// URL
    if (
      (raw.startsWith('https://', cursor) ||
        raw.startsWith('http://', cursor)) &&
      (cursor === 0 || /[\s([{"']/.test(raw[cursor - 1] ?? ''))
    ) {
      let end = cursor;
      while (end < raw.length && !/[\s<>()[\]"']/.test(raw[end] ?? '')) {
        end += 1;
      }
      // Trim common trailing sentence punctuation
      while (end > cursor && /[.,;:!?]/.test(raw[end - 1] ?? '')) {
        end -= 1;
      }
      const href = raw.slice(cursor, end);
      if (isSafeHttpUrl(href)) {
        flushText();
        tokens.push({ type: 'link', label: href, href });
        cursor = end;
        continue;
      }
    }

    // 4. Bold: **...**
    if (ch === '*' && raw[cursor + 1] === '*') {
      const end = raw.indexOf('**', cursor + 2);
      if (end > cursor + 2) {
        flushText();
        tokens.push({ type: 'bold', value: raw.slice(cursor + 2, end) });
        cursor = end + 2;
        continue;
      }
    }

    // 5. Italic: *...*
    if (ch === '*' && raw[cursor + 1] !== '*') {
      const end = raw.indexOf('*', cursor + 1);
      if (end > cursor + 1 && raw[cursor + 1] !== ' ') {
        flushText();
        tokens.push({ type: 'italic', value: raw.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
    }

    textBuf += ch ?? '';
    cursor += 1;
  }

  flushText();
  return tokens;
}

/**
 * Parses lightweight Markdown text into structured blocks while retaining exact
 * 0-based source `lineIndex` values so checklist checkboxes toggle cleanly.
 */
export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const normalized = raw.replace(/\r\n?/g, '\n');
  const rawLines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    const headingMatch = HEADING_LINE_RE.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1] ?? '#';
      const text = (headingMatch[2] ?? '').trim();
      const level = Math.min(3, Math.max(1, hashes.length)) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, text, lineIndex: i });
      continue;
    }

    const checkboxMatch = CHECKBOX_LINE_RE.exec(line);
    if (checkboxMatch) {
      const checked = (checkboxMatch[2] ?? '').toLowerCase() === 'x';
      const text = checkboxMatch[4] ?? '';
      const last = blocks[blocks.length - 1];
      if (last?.type === 'checklist') {
        last.items.push({ text, checked, lineIndex: i });
      } else {
        blocks.push({
          type: 'checklist',
          items: [{ text, checked, lineIndex: i }],
        });
      }
      continue;
    }

    const bulletMatch = BULLET_LINE_RE.exec(line);
    if (bulletMatch) {
      const text = bulletMatch[1] ?? '';
      const last = blocks[blocks.length - 1];
      if (last?.type === 'list') {
        last.items.push({ text, lineIndex: i });
      } else {
        blocks.push({
          type: 'list',
          items: [{ text, lineIndex: i }],
        });
      }
      continue;
    }

    const prevLine = i > 0 ? (rawLines[i - 1] ?? '').trim() : '';
    const last = blocks[blocks.length - 1];
    if (last?.type === 'paragraph' && prevLine !== '') {
      last.lines.push({ text: trimmed, lineIndex: i });
    } else {
      blocks.push({
        type: 'paragraph',
        lines: [{ text: trimmed, lineIndex: i }],
      });
    }
  }

  return blocks;
}

/**
 * Toggles `- [ ] ` <-> `- [x] ` on a specific 0-based line index without
 * disturbing any surrounding lines or formatting.
 */
export function toggleMarkdownCheckboxLine(
  markdown: string,
  lineIndex: number,
): string {
  const usesCrLf = markdown.includes('\r\n');
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const target = lines[lineIndex];
  if (target === undefined) return markdown;

  const match = CHECKBOX_LINE_RE.exec(target);
  if (!match) return markdown;

  const isChecked = (match[2] ?? '').toLowerCase() === 'x';
  lines[lineIndex] =
    `${match[1] ?? '- ['}${isChecked ? ' ' : 'x'}${match[3] ?? '] '}${match[4] ?? ''}`;
  return lines.join(usesCrLf ? '\r\n' : '\n');
}

/**
 * Collapses Markdown syntax into a clean plain-text single-line preview string.
 */
export function extractNotePreviewText(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,3}\s+/, '')
        .replace(/^[-*]\s+\[[ xX]\]\s+/, '☐ ')
        .replace(/^[-*]\s+/, '• ')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1'),
    )
    .filter(Boolean)
    .join(' · ');
}
