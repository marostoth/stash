import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Type scale tokens from `globals.css` (`--text-*`). */
export const TYPE_SCALE = [
  'micro',
  'meta',
  'ui',
  'body',
  'title',
  'heading',
] as const;

// Without this, tailwind-merge reads `text-meta` as a text color and drops it
// when a real color like `text-fg-muted` follows.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: [...TYPE_SCALE] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
