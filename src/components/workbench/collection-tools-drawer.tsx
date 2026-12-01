import {
  Children,
  type CSSProperties,
  isValidElement,
  type ReactNode,
} from 'react';

interface CollectionToolsDrawerProps {
  /** Accessible name, e.g. "Tools for Dev Docs". */
  label: string;
  /** Tactile motion modes unfold the tiles; other modes only fade them. */
  animated: boolean;
  children: ReactNode;
}

/**
 * Collection header tools in the same look as the card action drawer:
 * joined tiles that unfold to the left (toward the title) when you point at
 * the header row, Tab into the tools, or open one of their menus. Touch
 * screens always show them. Motion lives in `animations.css`
 * (`.stash-tools-drawer`).
 */
export function CollectionToolsDrawer({
  label,
  animated,
  children,
}: CollectionToolsDrawerProps) {
  const items = Children.toArray(children).filter(isValidElement);
  const count = items.length;
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-animated={animated ? '' : undefined}
      className="stash-tools-drawer mr-1 flex items-center"
    >
      {items.map((child, index) => (
        <div
          key={child.key ?? index}
          // The tile next to Wake Up opens first; tiles further left follow.
          style={{ '--i': count - 1 - index } as CSSProperties}
          className="stash-tools-tile -ml-px flex h-7 items-center overflow-hidden border border-border/85 bg-panel/95 shadow-md first:ml-0 first:rounded-l-control last:rounded-r-control [&>*]:h-[26px] [&>*]:rounded-none"
        >
          {child}
        </div>
      ))}
    </div>
  );
}
