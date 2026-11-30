import {
  Bold,
  ChevronDown,
  Code,
  FileCode2,
  Heading,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Strikethrough,
} from 'lucide-react';
import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Tip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import {
  applyMarkdownFormat,
  type MarkdownFormatAction,
} from '@/lib/utils/markdown-editor';

interface MiniMarkdownToolbarProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (nextValue: string) => void;
  onAfterFormat?: () => void;
  className?: string;
}

type ToolbarMenuId = 'heading' | 'list' | 'code';

const HEADING_OPTIONS: ReadonlyArray<{
  action: 'h1' | 'h2' | 'h3' | 'normal';
  badge: string;
  label: string;
  previewClass: string;
}> = [
  {
    action: 'h1',
    badge: 'H1',
    label: 'Heading 1',
    previewClass: 'text-[13px] font-bold text-fg',
  },
  {
    action: 'h2',
    badge: 'H2',
    label: 'Heading 2',
    previewClass: 'text-xs font-semibold text-fg',
  },
  {
    action: 'h3',
    badge: 'H3',
    label: 'Heading 3',
    previewClass: 'font-mono text-[10px] font-semibold uppercase text-fg-muted',
  },
  {
    action: 'normal',
    badge: '¶',
    label: 'Normal text',
    previewClass: 'text-xs font-normal text-fg-muted',
  },
];

const LIST_OPTIONS: ReadonlyArray<{
  action: 'list' | 'ordered-list' | 'checklist';
  label: string;
  syntax: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { action: 'list', label: 'Bullet list', syntax: '-', icon: List },
  {
    action: 'ordered-list',
    label: 'Numbered list',
    syntax: '1.',
    icon: ListOrdered,
  },
  { action: 'checklist', label: 'Checklist', syntax: '[ ]', icon: ListChecks },
];

const CODE_OPTIONS: ReadonlyArray<{
  action: 'code' | 'codeblock';
  label: string;
  syntax: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { action: 'code', label: 'Inline code', syntax: '` `', icon: Code },
  { action: 'codeblock', label: 'Code block', syntax: '```', icon: FileCode2 },
];

const INLINE_ITEMS: ReadonlyArray<{
  action: MarkdownFormatAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { action: 'bold', label: 'Bold (Ctrl+B)', icon: Bold },
  { action: 'italic', label: 'Italic (Ctrl+I)', icon: Italic },
  {
    action: 'strike',
    label: 'Strikethrough (Ctrl+Shift+X)',
    icon: Strikethrough,
  },
];

const BLOCK_ITEMS: ReadonlyArray<{
  action: MarkdownFormatAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { action: 'quote', label: 'Quote (> )', icon: Quote },
  { action: 'divider', label: 'Divider (---)', icon: Minus },
  { action: 'link', label: 'Insert link (Ctrl+K)', icon: Link2 },
];

/**
 * Single-row compact Markdown formatting toolbar (9 controls) for Note Cards,
 * Card Note popovers, and Quick Edit modal textareas. Keeps focus & selection
 * on the textarea and aligns right-half menus to `right-0` to avoid card clipping.
 */
export function MiniMarkdownToolbar({
  textareaRef,
  value,
  onChange,
  onAfterFormat,
  className,
}: MiniMarkdownToolbarProps) {
  const [openMenu, setOpenMenu] = useState<ToolbarMenuId | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        toolbarRef.current &&
        event.target instanceof Node &&
        !toolbarRef.current.contains(event.target)
      ) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [openMenu]);

  const toggleMenu = (menu: ToolbarMenuId) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleAction = (action: MarkdownFormatAction) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const result = applyMarkdownFormat(value, start, end, action);
    onChange(result.value);
    setOpenMenu(null);

    requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (target) {
        target.focus();
        target.setSelectionRange(result.selectionStart, result.selectionEnd);
      }
      onAfterFormat?.();
    });
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Markdown formatting"
      data-dnd-no-drag="true"
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        'flex flex-nowrap items-center justify-between gap-0.5 rounded-control border border-hairline/80 bg-canvas/55 px-1 py-0.5',
        className,
      )}
    >
      {/* Heading Dropdown (H1, H2, H3, Normal) */}
      <div className="relative shrink-0">
        <Tip label="Heading level (H1, H2, H3, Normal)">
          <button
            type="button"
            aria-label="Heading level"
            aria-expanded={openMenu === 'heading'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              toggleMenu('heading');
            }}
            className={cn(
              'inline-flex h-6 items-center gap-0.5 rounded-control px-1 text-fg-muted transition-colors hover:bg-card-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer',
              openMenu === 'heading' && 'bg-card-hover text-fg',
            )}
          >
            <Heading className="h-3.5 w-3.5" />
            <ChevronDown className="h-2.5 w-2.5 opacity-75" />
          </button>
        </Tip>

        {openMenu === 'heading' && (
          <div
            role="menu"
            className="absolute left-0 top-full z-50 mt-1 w-36 rounded-control border border-border bg-[var(--stash-panel)] p-1 shadow-xl"
          >
            {HEADING_OPTIONS.map((opt) => (
              <button
                key={opt.action}
                type="button"
                role="menuitem"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction(opt.action);
                }}
                className="flex w-full items-center gap-2 rounded-control px-2 py-1 text-left transition-colors hover:bg-card-hover cursor-pointer"
              >
                <span className="w-5 shrink-0 font-mono text-[10px] text-fg-muted">
                  {opt.badge}
                </span>
                <span className={opt.previewClass}>{opt.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline Styles: Bold, Italic, Strikethrough */}
      {INLINE_ITEMS.map(({ action, label, icon: Icon }) => (
        <Tip key={action} label={label}>
          <button
            type="button"
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              handleAction(action);
            }}
            className="inline-flex h-6 w-[22px] shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        </Tip>
      ))}

      {/* List Dropdown (Bullet, Numbered, Checklist) */}
      <div className="relative shrink-0">
        <Tip label="Lists (Bullet, Numbered, Checklist)">
          <button
            type="button"
            aria-label="List type"
            aria-expanded={openMenu === 'list'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              toggleMenu('list');
            }}
            className={cn(
              'inline-flex h-6 items-center gap-0.5 rounded-control px-1 text-fg-muted transition-colors hover:bg-card-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer',
              openMenu === 'list' && 'bg-card-hover text-fg',
            )}
          >
            <List className="h-3.5 w-3.5" />
            <ChevronDown className="h-2.5 w-2.5 opacity-75" />
          </button>
        </Tip>

        {openMenu === 'list' && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-1 w-40 rounded-control border border-border bg-[var(--stash-panel)] p-1 shadow-xl"
          >
            {LIST_OPTIONS.map(({ action, label, syntax, icon: Icon }) => (
              <button
                key={action}
                type="button"
                role="menuitem"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction(action);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-control px-2 py-1 text-left text-xs text-fg transition-colors hover:bg-card-hover cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                  <span>{label}</span>
                </span>
                <span className="font-mono text-[10px] text-fg-muted">
                  {syntax}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Code Dropdown (Inline code, Code block) */}
      <div className="relative shrink-0">
        <Tip label="Code: inline or block" keys={['Ctrl+E']}>
          <button
            type="button"
            aria-label="Code format"
            aria-expanded={openMenu === 'code'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              toggleMenu('code');
            }}
            className={cn(
              'inline-flex h-6 items-center gap-0.5 rounded-control px-1 text-fg-muted transition-colors hover:bg-card-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer',
              openMenu === 'code' && 'bg-card-hover text-fg',
            )}
          >
            <Code className="h-3.5 w-3.5" />
            <ChevronDown className="h-2.5 w-2.5 opacity-75" />
          </button>
        </Tip>

        {openMenu === 'code' && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-1 w-36 rounded-control border border-border bg-[var(--stash-panel)] p-1 shadow-xl"
          >
            {CODE_OPTIONS.map(({ action, label, syntax, icon: Icon }) => (
              <button
                key={action}
                type="button"
                role="menuitem"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction(action);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-control px-2 py-1 text-left text-xs text-fg transition-colors hover:bg-card-hover cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                  <span>{label}</span>
                </span>
                <span className="font-mono text-[10px] text-fg-muted">
                  {syntax}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Block & Link Actions: Quote, Divider, Link */}
      {BLOCK_ITEMS.map(({ action, label, icon: Icon }) => (
        <Tip key={action} label={label}>
          <button
            type="button"
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              handleAction(action);
            }}
            className="inline-flex h-6 w-[22px] shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        </Tip>
      ))}
    </div>
  );
}
