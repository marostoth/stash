import { Check, GripVertical, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { Tip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';

export type DetailsRowDragMode = 'collection' | 'cross-only' | 'none';

interface DetailsRowTogglesProps {
  title: string;
  dragMode: DetailsRowDragMode;
  handleRef?: (element: Element | null) => void;
  isChecked: boolean;
  isStarred: boolean;
  tactile: boolean;
  onToggleChecked: () => void;
  onToggleStar: () => void;
}

/** Details row leading controls: drag handle, done/bought check, and star. */
export function DetailsRowToggles({
  title,
  dragMode,
  handleRef,
  isChecked,
  isStarred,
  tactile,
  onToggleChecked,
  onToggleStar,
}: DetailsRowTogglesProps) {
  return (
    <div className="flex items-center gap-0.5">
      {dragMode !== 'none' ? (
        <Tip
          label={
            dragMode === 'collection'
              ? 'Drag to reorder or move to another collection / Space'
              : 'Drag to move to another collection or Space'
          }
        >
          <button
            ref={handleRef}
            type="button"
            aria-label={`Drag ${title}`}
            className="inline-flex h-5 w-4 shrink-0 items-center justify-center rounded-inner text-fg-muted/45 transition-colors hover:bg-panel hover:text-fg group-hover:text-fg-muted cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-3 w-3" />
          </button>
        </Tip>
      ) : (
        <span aria-hidden="true" className="w-4 shrink-0" />
      )}
      <Tip label={isChecked ? 'Unmark done / bought' : 'Mark as bought / done'}>
        <button
          type="button"
          onClick={onToggleChecked}
          aria-pressed={isChecked}
          aria-label={
            isChecked ? `Uncheck ${title}` : `Mark ${title} as bought / done`
          }
          className={cn(
            'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-inner border transition-colors cursor-pointer',
            isChecked
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-border/80 bg-canvas/70 text-transparent hover:border-accent/65',
          )}
        >
          <motion.span
            key={isChecked ? 'chk' : 'unchk'}
            initial={tactile && isChecked ? { scale: 0.35 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 600, damping: 20 }}
            className="inline-flex items-center justify-center"
          >
            <Check className="h-3 w-3 stroke-[2.8]" />
          </motion.span>
        </button>
      </Tip>
      <button
        type="button"
        onClick={onToggleStar}
        aria-pressed={isStarred}
        aria-label={isStarred ? `Unstar ${title}` : `Star ${title}`}
        className={cn(
          'inline-flex h-6 w-5 shrink-0 items-center justify-center rounded-inner transition-colors cursor-pointer',
          isStarred ? 'text-accent' : 'text-fg-muted/50 hover:text-accent',
        )}
      >
        <Star
          className={cn('h-3.5 w-3.5', isStarred && 'fill-accent text-accent')}
        />
      </button>
    </div>
  );
}
