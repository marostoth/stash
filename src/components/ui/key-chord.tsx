import { Fragment } from 'react';
import { cn } from '@/lib/utils/cn';

type KeySize = 'md' | 'sm';

function Keycap({ children, size }: { children: string; size: KeySize }) {
  return (
    <kbd
      className={cn(
        'inline-flex items-center justify-center rounded border border-border/90 bg-panel font-mono leading-tight text-fg shadow-[inset_0_-1px_0_rgba(0,0,0,0.35)]',
        size === 'md'
          ? 'min-w-[24px] px-2 py-0.5 text-[11px]'
          : 'min-w-[18px] px-1 py-px text-[10px]',
      )}
    >
      {children}
    </kbd>
  );
}

/** Renders keys as keycaps, e.g. `Ctrl + K` or `/ / Ctrl+K`. */
export function KeyChord({
  tokens,
  joiner = '+',
  size = 'md',
}: {
  tokens: readonly string[];
  joiner?: '+' | '/' | ' ';
  size?: KeySize;
}) {
  const seen = new Map<string, number>();
  const keyedTokens = tokens.map((token) => {
    const count = (seen.get(token) ?? 0) + 1;
    seen.set(token, count);
    return { token, key: `${token}:${count}` };
  });

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {keyedTokens.map((entry, idx) => (
        <Fragment key={entry.key}>
          {idx > 0 && joiner !== ' ' ? (
            <span className="font-mono text-[10px] text-fg-muted">
              {joiner}
            </span>
          ) : null}
          <Keycap size={size}>{entry.token}</Keycap>
        </Fragment>
      ))}
    </span>
  );
}
