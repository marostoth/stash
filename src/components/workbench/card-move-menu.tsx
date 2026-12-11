import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { ArrowDown, ArrowRightLeft, ArrowUp } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  MOVE_LABELS,
  type MoveDirection,
  REORDER_BLOCK_TIPS,
  type ReorderBlock,
} from '@/config/card-move';
import { stashRepo } from '@/lib/storage/repo';
import { focusCard } from '@/lib/ui/card-keys';
import { type MoveTargetGroup, moveTargetGroups } from '@/lib/ui/card-move';
import { sortByOrder } from '@/lib/utils/ordering';

interface CardMoveMenuProps {
  linkId: string;
  collectionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  block: ReorderBlock | null;
  onStep: (direction: MoveDirection) => void;
  onMoveTo: (collectionId: string) => void;
}

interface MenuData {
  groups: MoveTargetGroup[];
  showSpaces: boolean;
  index: number;
  total: number;
}

/** Reads the targets and the card's place from storage when the menu opens. */
async function loadMenuData(
  linkId: string,
  collectionId: string,
): Promise<MenuData> {
  const [spaces, collections, links] = await Promise.all([
    stashRepo.getSpaces(),
    stashRepo.getCollections(),
    stashRepo.getLinks(),
  ]);
  const siblings = sortByOrder(
    links.filter((l) => l.collectionId === collectionId),
  );
  return {
    groups: moveTargetGroups(spaces, collections, collectionId),
    showSpaces: spaces.length > 1,
    index: siblings.findIndex((l) => l.id === linkId),
    total: siblings.length,
  };
}

/**
 * The move menu of one card (spec 003): Move up, Move down, Move to.
 * It opens from the M key or the hover "Move" button, so its anchor is a
 * hidden point at the card's top right, not a button of its own.
 */
export function CardMoveMenu({
  linkId,
  collectionId,
  open,
  onOpenChange,
  block,
  onStep,
  onMoveTo,
}: CardMoveMenuProps) {
  const [data, setData] = useState<MenuData | null>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    void loadMenuData(linkId, collectionId).then((next) => {
      if (live) setData(next);
    });
    return () => {
      live = false;
    };
  }, [open, linkId, collectionId]);

  const atTop = !data || data.index <= 0;
  const atBottom = !data || data.index < 0 || data.index >= data.total - 1;

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuPrimitive.Trigger asChild>
        <span
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none absolute right-2 top-2 h-0 w-0"
        />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuContent
        align="end"
        className="max-h-[60vh] w-56 overflow-y-auto"
        onCloseAutoFocus={(event) => {
          // Back to the card, not the hidden anchor; a moved card has gone.
          event.preventDefault();
          focusCard(linkId);
        }}
      >
        <DropdownMenuItem
          disabled={Boolean(block) || atTop}
          onSelect={() => onStep('up')}
        >
          <ArrowUp className="h-3.5 w-3.5 text-fg-muted" />
          {MOVE_LABELS.up}
          <span className="ml-auto font-mono text-meta text-fg-muted">
            {MOVE_LABELS.upKeys}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={Boolean(block) || atBottom}
          onSelect={() => onStep('down')}
        >
          <ArrowDown className="h-3.5 w-3.5 text-fg-muted" />
          {MOVE_LABELS.down}
          <span className="ml-auto font-mono text-meta text-fg-muted">
            {MOVE_LABELS.downKeys}
          </span>
        </DropdownMenuItem>
        {block && (
          <p className="px-2.5 pb-1 text-meta text-fg-muted">
            {REORDER_BLOCK_TIPS[block]}
          </p>
        )}
        {data && data.groups.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{MOVE_LABELS.moveTo}</DropdownMenuLabel>
            {data.groups.map((group) => (
              <Fragment key={group.space.id}>
                {data.showSpaces && (
                  <DropdownMenuLabel className="normal-case">
                    {group.space.name}
                  </DropdownMenuLabel>
                )}
                {group.collections.map((col) => (
                  <DropdownMenuItem
                    key={col.id}
                    onSelect={() => onMoveTo(col.id)}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 text-fg-muted" />
                    <span className="truncate">{col.name}</span>
                  </DropdownMenuItem>
                ))}
              </Fragment>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
