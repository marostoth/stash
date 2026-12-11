import { useDraggable } from '@dnd-kit/react';
import { FolderPlus, Pin, Plus, Volume2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { memo } from 'react';
import { LinkFavicon } from '@/components/LinkFavicon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tip } from '@/components/ui/tooltip';
import type { OpenTabInfo } from '@/lib/tabs/session-filter';
import { closeTabs, switchToTab } from '@/lib/tabs/tab-actions';
import { type Collection, TAB_GROUP_COLOR_SWATCH } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { extractDomain } from '@/lib/utils/url';
import { useUiStore } from '@/store/ui-store';

/** Rows past this index skip the Save Session sweep animation. */
const SWEEP_ANIMATED_ROWS = 16;

export interface OpenTabRowProps {
  tab: OpenTabInfo;
  index: number;
  dimmed: boolean;
  sweeping: boolean;
  hoverPreviews: boolean;
  collections: readonly Collection[];
  onQuickStashTab: (tab: OpenTabInfo, collectionId: string) => Promise<void>;
}

// Memoized: the sidebar re-renders on save state changes, but a row only
// needs to redraw when its own tab or its props change.
export const OpenTabRow = memo(function OpenTabRow({
  tab,
  index,
  dimmed,
  sweeping,
  hoverPreviews,
  collections,
  onQuickStashTab,
}: OpenTabRowProps) {
  const openCreateCollection = useUiStore((s) => s.openCreateCollection);
  const schedulePreview = useUiStore((s) => s.schedulePreview);
  const dismissPreview = useUiStore((s) => s.dismissPreview);

  const { ref, isDragging } = useDraggable({
    id: `tab:${tab.id}`,
    type: 'open-tab',
    data: { kind: 'open-tab', tab },
  });

  const domain = extractDomain(tab.url);

  const handleCloseTab = (event: React.MouseEvent) => {
    event.stopPropagation();
    void closeTabs([tab.id]);
  };

  return (
    /* Outer wrapper strictly owns @dnd-kit/react ref & transforms — never apply Motion transforms here */
    // One Tab stop per row (the tab button); skip dnd-kit's own tabindex=0.
    // A list item, so dnd-kit adds no role=button around the buttons (spec 002).
    <li
      ref={ref}
      tabIndex={-1}
      // biome-ignore lint/a11y/noRedundantRoles: without it dnd-kit sets role=button
      role="listitem"
    >
      <motion.div
        animate={
          sweeping
            ? { x: -54, y: 14, scale: 0.88, opacity: 0.12 }
            : { x: 0, y: 0, scale: 1, opacity: 1 }
        }
        transition={{
          // Only rows near the top (visible when Save is clicked) animate; the
          // rest jump instantly so 40+ tabs never animate at once.
          duration: index < SWEEP_ANIMATED_ROWS ? 0.22 : 0,
          delay: sweeping ? Math.min(index, 10) * 0.022 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={cn(
          'group relative flex items-center gap-2 rounded-control border border-transparent px-2 py-1.5 transition-colors hover:border-border hover:bg-card cursor-grab active:cursor-grabbing',
          dimmed && 'opacity-65 hover:opacity-95',
          isDragging && 'opacity-35',
        )}
      >
        <Tip label={`${tab.title}\n${tab.url}`}>
          <button
            type="button"
            onClick={() => {
              dismissPreview();
              void switchToTab(tab.id);
            }}
            onPointerEnter={(event) => {
              if (!hoverPreviews || isDragging) return;
              const rect = event.currentTarget.getBoundingClientRect();
              schedulePreview({
                id: `tab:${tab.id}`,
                url: tab.url,
                title: tab.title,
                faviconUrl: tab.favIconUrl,
                anchor: {
                  top: rect.top,
                  right: rect.right,
                  bottom: rect.bottom,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                },
                preferredSide: 'left',
              });
            }}
            onPointerLeave={dismissPreview}
            className="flex min-w-0 flex-1 items-center gap-2 text-left rounded-inner cursor-pointer"
          >
            <div className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-inner border border-border bg-canvas">
              <LinkFavicon
                url={tab.url}
                faviconUrl={tab.favIconUrl}
                size="sm"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                {tab.pinned && (
                  <Pin
                    className="h-2.5 w-2.5 shrink-0 text-fg-muted"
                    aria-label="Pinned tab"
                  />
                )}
                {tab.audible && (
                  <Volume2
                    className="h-2.5 w-2.5 shrink-0 text-accent"
                    aria-label="Playing audio"
                  />
                )}
                <span
                  title={tab.title}
                  className="truncate text-ui font-medium text-fg"
                >
                  {tab.title}
                </span>
              </div>
              <div className="truncate tabular-nums text-meta text-fg-muted">
                {domain}
              </div>
            </div>
          </button>
        </Tip>

        {/* Hover quick actions: 1-click stash + close */}
        <div
          data-dnd-no-drag="true"
          onPointerEnter={dismissPreview}
          className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
        >
          {collections.length === 1 && collections[0] ? (
            <Tip label={`Stash to ${collections[0].name}`}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  const target = collections[0];
                  if (target) {
                    void onQuickStashTab(tab, target.id);
                  }
                }}
                aria-label={`Stash to ${collections[0].name}`}
                className="inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-panel hover:text-accent cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </Tip>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Tip label="Stash to collection">
                  <button
                    type="button"
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Stash tab to collection"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-panel hover:text-accent cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </Tip>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Stash to...</DropdownMenuLabel>
                {collections.map((col) => (
                  <DropdownMenuItem
                    key={col.id}
                    onSelect={() => void onQuickStashTab(tab, col.id)}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: TAB_GROUP_COLOR_SWATCH[col.color],
                      }}
                    />
                    <span className="truncate">{col.name}</span>
                  </DropdownMenuItem>
                ))}
                {collections.length > 0 && <DropdownMenuSeparator />}
                <DropdownMenuItem onSelect={openCreateCollection}>
                  <FolderPlus className="h-3.5 w-3.5 text-fg-muted" />
                  New collection...
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Tip label="Close tab">
            <button
              type="button"
              onClick={handleCloseTab}
              aria-label={`Close ${tab.title}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-panel hover:text-danger cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Tip>
        </div>
      </motion.div>
    </li>
  );
});
