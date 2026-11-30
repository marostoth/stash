import { Check, Copy } from 'lucide-react';
import type * as React from 'react';
import { Tip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';

interface CopyNoteButtonProps {
  copied: boolean;
  /** Accessible name, e.g. `Copy note on Sierra Chart`. */
  label: string;
  onCopy: (event: React.MouseEvent) => void;
}

/** Shared "copy note text" icon button for standalone notes and card notes. */
export function CopyNoteButton({ copied, label, onCopy }: CopyNoteButtonProps) {
  return (
    <Tip label={copied ? 'Copied!' : 'Copy note text'}>
      <button
        type="button"
        aria-label={label}
        onClick={onCopy}
        className={cn(
          'inline-flex h-6 w-6 items-center justify-center rounded-control transition-colors hover:bg-card-hover cursor-pointer',
          copied ? 'text-accent' : 'text-fg-muted hover:text-fg',
        )}
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      </button>
    </Tip>
  );
}
