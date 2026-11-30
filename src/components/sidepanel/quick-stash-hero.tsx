import { Check, Compass, Loader2, Star } from 'lucide-react';
import { LinkFavicon } from '@/components/LinkFavicon';
import { Tip } from '@/components/ui/tooltip';
import type { OpenTabInfo } from '@/lib/tabs/session-filter';
import { cn } from '@/lib/utils/cn';

/** Slim single-line strip (~32px) while loading, or on chrome:// / New Tab pages. */
export function QuickStashStatusStrip({ loading }: { loading: boolean }) {
  if (loading) {
    return (
      <div className="flex h-6 items-center gap-2 font-mono text-[11px] text-fg-muted">
        <Loader2 className="h-3 w-3 shrink-0 animate-spin text-accent" />
        <span className="truncate">Detecting active tab...</span>
      </div>
    );
  }
  return (
    <div className="flex h-6 items-center gap-2 text-[11px] text-fg-muted">
      <Compass className="h-3.5 w-3.5 shrink-0 opacity-70" />
      <span className="truncate">
        Browse any website to quick-stash it here
      </span>
    </div>
  );
}

interface QuickStashHeroRowProps {
  activeTab: OpenTabInfo;
  title: string;
  domain: string;
  alreadyStashed: boolean;
  starOnSave: boolean;
  onToggleStar: () => void;
}

/** Favicon, title, domain, "Already stashed" badge, and the star-on-save toggle. */
export function QuickStashHeroRow({
  activeTab,
  title,
  domain,
  alreadyStashed,
  starOnSave,
  onToggleStar,
}: QuickStashHeroRowProps) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-control border border-hairline bg-canvas shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--stash-canvas)_50%,transparent)]">
        <LinkFavicon
          url={activeTab.url}
          faviconUrl={activeTab.favIconUrl}
          size="md"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-xs font-semibold leading-snug text-fg">
          {title}
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="truncate font-mono text-[10px] text-fg-muted">
            {domain}
          </span>
          {alreadyStashed && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-pill border border-accent/35 bg-accent/10 px-1.5 py-0.25 font-mono text-[9px] font-medium text-accent">
              <Check className="h-2.5 w-2.5" />
              Already stashed
            </span>
          )}
        </div>
      </div>
      <Tip
        label={
          starOnSave ? 'Will save as Starred' : 'Star this link when saving'
        }
      >
        <button
          type="button"
          aria-pressed={starOnSave}
          aria-label={starOnSave ? 'Unstar link on save' : 'Star link on save'}
          onClick={onToggleStar}
          className={cn(
            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-control border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
            starOnSave
              ? 'border-accent/55 bg-accent/15 text-accent'
              : 'border-hairline bg-[var(--stash-card)]/70 text-fg-muted hover:border-border hover:bg-card-hover hover:text-accent',
          )}
        >
          <Star
            className={cn(
              'h-3.5 w-3.5',
              starOnSave && 'fill-accent text-accent',
            )}
          />
        </button>
      </Tip>
    </div>
  );
}
