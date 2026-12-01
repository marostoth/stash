import { Globe, Plus, Search, X } from 'lucide-react';
import type * as React from 'react';
import { showFeatureTipOnce } from '@/components/onboarding/feature-tips';
import { Button } from '@/components/ui/button';
import { RollingNumber } from '@/components/ui/rolling-number';
import { Tip } from '@/components/ui/tooltip';
import { TopBarAppActions } from '@/components/workbench/top-bar-app-actions';
import type { StashSettings, ThemeDefinition } from '@/lib/types/stash';
import { OPEN_TABS_SIDEBAR_WIDTH_CLASS } from '@/lib/ui/layout';
import { cn } from '@/lib/utils/cn';
import { useUiStore } from '@/store/ui-store';

interface TopBarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  allThemes: readonly ThemeDefinition[];
  activeTheme: ThemeDefinition;
  settings: StashSettings;
  totalLinks: number;
  spacesCount: number;
  wideBoard: boolean;
  hideCreateCollection?: boolean;
}

/**
 * Two zones, like the page below:
 * - the board zone has the board's gutter and max width, so the logo, the
 *   search (centred on the board) and "+ Collection" line up with the cards;
 * - the app zone is as wide as the Open Tabs sidebar while it is open; with
 *   the sidebar closed, the app buttons sit at the board's right edge.
 */
export function TopBar({
  searchInputRef,
  allThemes,
  activeTheme,
  settings,
  totalLinks,
  spacesCount,
  wideBoard,
  hideCreateCollection = false,
}: TopBarProps) {
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const searchAllSpaces = useUiStore((s) => s.searchAllSpaces);
  const toggleSearchAllSpaces = useUiStore((s) => s.toggleSearchAllSpaces);
  const openCreateCollection = useUiStore((s) => s.openCreateCollection);
  const sidebarVisible = settings.openTabsSidebarVisible;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 border-b border-hairline bg-panel/95 backdrop-blur-sm">
      {/* Board zone. `scrollbar-gutter` matches the board's scrollbar, so the
          centre lines are the same. */}
      <div className="min-w-0 flex-1 overflow-hidden px-5 [scrollbar-gutter:stable] sm:px-8">
        <div
          className={cn(
            'mx-auto grid h-full grid-cols-[1fr_minmax(220px,560px)_1fr] items-center gap-4',
            wideBoard ? 'max-w-[1720px]' : 'max-w-[1320px]',
          )}
        >
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control border border-border bg-card"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-4 w-4 text-accent"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="14" height="4" rx="1" />
                <rect x="3" y="10" width="9" height="6" rx="1" />
                <path d="M15 11.5v3M13.5 13h3" />
              </svg>
            </div>
            <span className="hidden font-mono text-title font-semibold tracking-[0.14em] text-fg sm:inline">
              STASH
            </span>
            {totalLinks > 0 && (
              <span className="hidden rounded-pill border border-border bg-canvas px-2 py-0.5 font-mono text-micro text-fg-muted md:inline-block">
                <RollingNumber
                  value={totalLinks}
                  motionMode={settings.motionMode}
                />
              </span>
            )}
          </div>

          {/* Live search. The field is a flex row so the scope toggle and the
              keycap never cover the text. */}
          <div
            data-tour="live-search"
            className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-control border border-border bg-canvas pr-1 pl-2.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25"
          >
            <Search
              className="h-3.5 w-3.5 shrink-0 text-fg-muted"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onPointerDown={() => showFeatureTipOnce('live-search')}
              placeholder="Search links, tags, notes..."
              aria-label="Search links, tags, and notes"
              className="h-full min-w-0 flex-1 bg-transparent text-ui text-fg outline-none placeholder:text-fg-muted [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-inner text-fg-muted hover:bg-card hover:text-fg cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden shrink-0 rounded-inner border border-border bg-panel px-1.5 py-0.5 font-mono text-micro text-fg-muted lg:inline-block">
                Ctrl+K
              </kbd>
            )}
            {spacesCount > 1 && (
              <Tip
                label={
                  searchAllSpaces
                    ? 'Searching all Spaces (click for this Space only)'
                    : 'Searching this Space (click to search all Spaces)'
                }
              >
                <button
                  type="button"
                  onClick={toggleSearchAllSpaces}
                  aria-pressed={searchAllSpaces}
                  aria-label="Search all Spaces"
                  className={cn(
                    'inline-flex h-6 shrink-0 items-center gap-1 rounded-inner px-1.5 text-meta font-medium transition-colors cursor-pointer',
                    searchAllSpaces
                      ? 'bg-accent/15 text-accent'
                      : 'text-fg-muted hover:bg-card hover:text-fg',
                  )}
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">All Spaces</span>
                </button>
              </Tip>
            )}
          </div>

          {/* Board action */}
          <div className="flex items-center justify-end gap-2">
            {!hideCreateCollection && (
              <Button
                variant="secondary"
                size="sm"
                onClick={openCreateCollection}
                className="gap-1 border-accent/45 text-accent hover:bg-accent/10"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Collection</span>
              </Button>
            )}
            {/* Without the sidebar, the app buttons join the board zone so
                the search stays centred on the board. */}
            {!sidebarVisible && (
              <TopBarAppActions
                allThemes={allThemes}
                activeTheme={activeTheme}
                settings={settings}
              />
            )}
          </div>
        </div>
      </div>

      {sidebarVisible && (
        <div
          className={cn(
            'flex shrink-0 items-center justify-end gap-2 border-l border-hairline px-3.5',
            OPEN_TABS_SIDEBAR_WIDTH_CLASS,
          )}
        >
          <TopBarAppActions
            allThemes={allThemes}
            activeTheme={activeTheme}
            settings={settings}
          />
        </div>
      )}
    </header>
  );
}
