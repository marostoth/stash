import { Check } from 'lucide-react';
import { Fragment, useMemo } from 'react';
import { cn } from '@/lib/utils/cn';
import {
  type InlineToken,
  parseInlineMarkdown,
  parseMarkdownBlocks,
} from '@/lib/utils/mini-markdown';
import { toSafeHref } from '@/lib/utils/url';

interface MiniMarkdownProps {
  content: string;
  onToggleCheckbox?: (lineIndex: number, nextChecked: boolean) => void;
  /** Compact mode tightens spacing for card previews and Side Panel rows */
  compact?: boolean;
  /** Disable interactive checkbox buttons (e.g. inside clamped resting previews) */
  interactive?: boolean;
  className?: string;
}

function renderInlineTokens(
  tokens: readonly InlineToken[],
  interactive: boolean,
) {
  return tokens.map((token, idx) => {
    const key = `${token.type}-${idx}`;
    switch (token.type) {
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-fg">
            {token.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded border border-hairline bg-canvas/85 px-1 py-0.25 font-mono text-[0.9em] text-fg"
          >
            {token.value}
          </code>
        );
      case 'link':
        return interactive ? (
          <a
            key={key}
            href={toSafeHref(token.href)}
            target="_blank"
            rel="noopener noreferrer"
            data-dnd-no-drag="true"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="text-accent underline decoration-accent/45 underline-offset-2 transition-colors hover:decoration-accent cursor-pointer"
          >
            {token.label}
          </a>
        ) : (
          <span key={key} className="text-accent">
            {token.label}
          </span>
        );
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

/**
 * Pure-React lightweight Markdown renderer (zero `dangerouslySetInnerHTML`).
 * Supports headings (#..###), paragraphs, bullet lists, interactive checklists,
 * bold, italic, inline code, and sanitized `http(s)://` links.
 */
export function MiniMarkdown({
  content,
  onToggleCheckbox,
  compact = false,
  interactive = true,
  className,
}: MiniMarkdownProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(content), [content]);

  if (blocks.length === 0) return null;

  return (
    <div
      className={cn(
        'text-fg/90 break-words',
        compact
          ? 'space-y-1 text-[11px] leading-snug'
          : 'space-y-2 text-xs leading-relaxed',
        className,
      )}
    >
      {blocks.map((block) => {
        if (block.type === 'heading') {
          const headingClass =
            block.level === 1
              ? compact
                ? 'text-xs font-semibold text-fg'
                : 'text-[13px] font-semibold tracking-tight text-fg'
              : block.level === 2
                ? compact
                  ? 'text-[11px] font-semibold text-fg'
                  : 'text-xs font-semibold text-fg'
                : 'font-mono text-[11px] font-semibold uppercase tracking-wide text-fg-muted';

          return (
            <div key={`h-${block.lineIndex}`} className={headingClass}>
              {renderInlineTokens(parseInlineMarkdown(block.text), interactive)}
            </div>
          );
        }

        if (block.type === 'checklist') {
          return (
            <ul
              key={`chk-${block.items[0]?.lineIndex ?? 0}`}
              className={compact ? 'space-y-0.5' : 'space-y-1.5'}
            >
              {block.items.map((item) => {
                const canToggle = interactive && Boolean(onToggleCheckbox);
                return (
                  <li
                    key={`ci-${item.lineIndex}`}
                    className="flex items-start gap-1.5"
                  >
                    {canToggle ? (
                      <button
                        type="button"
                        data-dnd-no-drag="true"
                        aria-pressed={item.checked}
                        aria-label={`Toggle "${item.text}"`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCheckbox?.(item.lineIndex, !item.checked);
                        }}
                        className={cn(
                          'mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
                          item.checked
                            ? 'border-accent bg-accent text-accent-fg'
                            : 'border-border bg-canvas/80 text-transparent hover:border-accent/65',
                        )}
                      >
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </button>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border',
                          item.checked
                            ? 'border-accent/70 bg-accent/20 text-accent'
                            : 'border-border bg-canvas/60 text-transparent',
                        )}
                      >
                        <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                      </span>
                    )}
                    <span
                      className={cn(
                        'min-w-0 flex-1',
                        item.checked &&
                          'text-fg-muted line-through decoration-fg-muted/65',
                      )}
                    >
                      {renderInlineTokens(
                        parseInlineMarkdown(item.text),
                        interactive,
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        if (block.type === 'list') {
          return (
            <ul
              key={`ul-${block.items[0]?.lineIndex ?? 0}`}
              className={cn(
                'list-disc pl-4 marker:text-fg-muted/70',
                compact ? 'space-y-0.5' : 'space-y-1',
              )}
            >
              {block.items.map((item) => (
                <li key={`li-${item.lineIndex}`}>
                  {renderInlineTokens(
                    parseInlineMarkdown(item.text),
                    interactive,
                  )}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={`p-${block.lines[0]?.lineIndex ?? 0}`} className="text-fg/85">
            {block.lines.map((line, lineIdx) => (
              <Fragment key={`pl-${line.lineIndex}`}>
                {lineIdx > 0 && <br />}
                {renderInlineTokens(
                  parseInlineMarkdown(line.text),
                  interactive,
                )}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
