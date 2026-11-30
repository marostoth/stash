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
