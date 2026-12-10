import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import {
  type ComponentPropsWithRef,
  type ReactElement,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';
import { KeyChord } from '@/components/ui/key-chord';
import {
  detectPlatform,
  resolveShortcutChord,
} from '@/lib/shortcuts/shortcut-catalog';
import { markTooltipEscape } from '@/lib/utils/popover-guard';

/**
 * One provider per page (New Tab, Side Panel). The first tooltip waits
 * 400 ms; moving to a neighbour within 300 ms shows the next one at once.
 */
export function TipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider
      delayDuration={400}
      skipDelayDuration={300}
      disableHoverableContent
    >
      {children}
    </TooltipPrimitive.Provider>
  );
}

type TriggerProps = Omit<
  ComponentPropsWithRef<typeof TooltipPrimitive.Trigger>,
  'asChild' | 'children'
>;

interface TipProps extends TriggerProps {
  /** Short label. Empty or undefined shows no tooltip. */
  label?: ReactNode;
  /** A Shortcuts-panel row id from the Feature Catalog; its keys show too. */
  shortcut?: string;
  /** Keys to show when there is no catalog row (e.g. `['Esc']`). */
  keys?: readonly string[];
  side?: 'top' | 'right' | 'bottom' | 'left';
  /**
   * Class for the focusable wrapper used while the child is `disabled`
   * (disabled buttons get no pointer events). Default `inline-flex`; use
   * `flex` for a full-width button.
   */
  wrapperClassName?: string;
  /** One element that accepts a ref and pointer/focus props (a button or link). */
  children: ReactElement;
}

function isDisabledElement(element: ReactElement): boolean {
  return (element.props as { disabled?: unknown }).disabled === true;
}

/**
 * Styled tooltip for icon buttons. Shows on hover and keyboard focus, never
 * on touch. The tree stays the same with or without a label, so the wrapped
 * button never remounts when its label changes.
 *
 * Extra props and the ref pass through to the trigger, so `Tip` also works
 * inside another `asChild` trigger (e.g. `DropdownMenuTrigger asChild`), and
 * that trigger's own `data-state` wins.
 *
 * A disabled child gets a focusable wrapper, so the tooltip can still say
 * why the button is off.
 */
export function Tip({
  label,
  shortcut,
  keys,
  side = 'top',
  wrapperClassName,
  children,
  ref: outerRef,
  ...triggerProps
}: TipProps) {
  const hasLabel = label !== undefined && label !== null && label !== '';
  const chord = hasLabel
    ? resolveShortcutChord(shortcut, keys, detectPlatform())
    : null;
  const wrapped = hasLabel && isDisabledElement(children);

  // The wrapper comes or goes when the button turns on or off ("Saving..."),
  // so React builds a new trigger and keyboard focus drops to the page.
  // Read during render, while the old trigger is still on the page, whether
  // it has focus; after the swap, put focus on the new trigger.
  const node = useRef<HTMLElement | null>(null);
  const focusWasHere =
    typeof document !== 'undefined' &&
    !!node.current?.contains(document.activeElement);
  const setNode = useCallback(
    (element: HTMLButtonElement | null) => {
      node.current = element;
      if (typeof outerRef === 'function') outerRef(element);
      else if (outerRef) outerRef.current = element;
    },
    [outerRef],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only when the wrapper comes or goes
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (!focusWasHere || (active && active !== document.body)) return;
    node.current?.focus({ preventScroll: true });
  }, [wrapped]);

  const trigger = wrapped ? (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users reach the reason a button is disabled
    <span tabIndex={0} className={wrapperClassName ?? 'inline-flex'}>
      {children}
    </span>
  ) : (
    children
  );

  return (
    <TooltipPrimitive.Root open={hasLabel ? undefined : false}>
      <TooltipPrimitive.Trigger asChild {...triggerProps} ref={setNode}>
        {trigger}
      </TooltipPrimitive.Trigger>
      {hasLabel && (
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            onEscapeKeyDown={(event) => markTooltipEscape(event)}
            className="stash-tooltip pointer-events-none z-[300] max-w-[260px] select-none whitespace-pre-line [overflow-wrap:anywhere] rounded-control border border-border bg-panel px-2 py-1 text-meta leading-snug text-fg shadow-lg"
          >
            <span className="inline-flex items-center gap-2">
              <span>{label}</span>
              {chord && (
                <KeyChord
                  tokens={chord.tokens}
                  joiner={chord.joiner}
                  size="sm"
                />
              )}
            </span>
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      )}
    </TooltipPrimitive.Root>
  );
}
