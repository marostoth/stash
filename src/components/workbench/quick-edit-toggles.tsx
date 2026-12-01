import { Check, Link2, Pin, Star, StickyNote } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type { LinkItemKind } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

interface CardKindToggleProps {
  kind: LinkItemKind;
  onChangeKind: (next: LinkItemKind) => void;
}

/** Segmented `Link | Note` selector for creating cards in the Quick Edit modal. */
export function CardKindToggle({ kind, onChangeKind }: CardKindToggleProps) {
  const isNote = kind === 'note';
  return (
    <fieldset
      aria-label="Card type"
      className="inline-flex h-8 items-center gap-0.5 rounded-control border border-hairline bg-canvas/85 p-0.5"
    >
      <button
        type="button"
        aria-pressed={!isNote}
        onClick={() => onChangeKind('link')}
        className={cn(
          'inline-flex h-full items-center gap-1.5 rounded-[calc(var(--stash-radius-control)-2px)] px-3 text-ui font-medium transition-colors cursor-pointer',
          !isNote
            ? 'bg-elevated text-fg shadow-xs'
            : 'text-fg-muted hover:text-fg',
        )}
      >
        <Link2 className="h-3.5 w-3.5" />
        <span>Link</span>
      </button>
      <button
        type="button"
        aria-pressed={isNote}
        onClick={() => onChangeKind('note')}
        className={cn(
          'inline-flex h-full items-center gap-1.5 rounded-[calc(var(--stash-radius-control)-2px)] px-3 text-ui font-medium transition-colors cursor-pointer',
          isNote
            ? 'bg-elevated text-accent shadow-xs'
            : 'text-fg-muted hover:text-fg',
        )}
      >
        <StickyNote className="h-3.5 w-3.5" />
        <span>Note</span>
      </button>
    </fieldset>
  );
}

interface QuickEditFlagsProps {
  isNote: boolean;
  starred: boolean;
  onChangeStarred: (next: boolean) => void;
  pinnedToDock: boolean;
  onChangePinnedToDock: (next: boolean) => void;
  checked: boolean;
  onChangeChecked: (next: boolean) => void;
}

/** Starred, Quick Launch Pin (links only), and Done/Bought switches for Quick Edit. */
export function QuickEditFlags({
  isNote,
  starred,
  onChangeStarred,
  pinnedToDock,
  onChangePinnedToDock,
  checked,
  onChangeChecked,
}: QuickEditFlagsProps) {
  return (
    <div className="divide-y divide-border/70 rounded-control border border-border bg-panel/60 px-3">
      <div className="flex items-center justify-between gap-3 py-2">
        <label
          htmlFor="link-starred"
          className="flex items-center gap-2 text-ui text-fg select-none cursor-pointer"
        >
          <Star
            className={cn(
              'h-3.5 w-3.5',
              starred ? 'fill-accent text-accent' : 'text-fg-muted',
            )}
          />
          <span>Starred / Highlighted</span>
        </label>
        <Switch
          id="link-starred"
          checked={starred}
          onCheckedChange={onChangeStarred}
        />
      </div>

      {!isNote && (
        <div className="flex items-center justify-between gap-3 py-2">
          <label
            htmlFor="link-pinned-dock"
            className="flex items-center gap-2 text-ui text-fg select-none cursor-pointer"
          >
            <Pin
              className={cn(
                'h-3.5 w-3.5',
                pinnedToDock ? 'text-accent' : 'text-fg-muted',
              )}
            />
            <span>Pin to Quick Launch</span>
          </label>
          <Switch
            id="link-pinned-dock"
            checked={pinnedToDock}
            onCheckedChange={onChangePinnedToDock}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-3 py-2">
        <label
          htmlFor="link-checked"
          className="flex items-center gap-2 text-ui text-fg select-none cursor-pointer"
        >
          <Check
            className={cn(
              'h-3.5 w-3.5',
              checked ? 'text-accent' : 'text-fg-muted',
            )}
          />
          <span>Marked Done / Bought</span>
        </label>
        <Switch
          id="link-checked"
          checked={checked}
          onCheckedChange={onChangeChecked}
        />
      </div>
    </div>
  );
}
