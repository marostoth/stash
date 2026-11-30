/**
 * True while a note editor, pinned card-note popover, or inline Notes Space
 * editor is open (`[data-stash-popover-open="true"]`). Used to keep global
 * shortcuts and hover-to-open note overlays from firing on top of it.
 */
export function isStashPopoverOpen(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.querySelector('[data-stash-popover-open="true"]') !== null
  );
}

/** Key events that Radix blocked only to close a tooltip. */
const tooltipEscapes = new WeakSet<Event>();

/** Called by the tooltip when Esc closes it (Radix then blocks the event). */
export function markTooltipEscape(event: Event): void {
  tooltipEscapes.add(event);
}

/**
 * True when another layer (menu, dialog, editor) already handled this key.
 * An Esc that only closed a tooltip does not count, so the same press still
 * clears search, filters or the selection.
 */
export function isKeyEventHandledElsewhere(event: Event): boolean {
  return event.defaultPrevented && !tooltipEscapes.has(event);
}
