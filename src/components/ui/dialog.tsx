import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import type * as React from 'react';
import { useRef } from 'react';
import { MODAL_SPRING } from '@/lib/motion/physics';
import {
  offSafeTransition,
  readDocumentMotionMode,
} from '@/lib/motion/presets';
import { cn } from '@/lib/utils/cn';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const FLOATING_SELECTOR =
  '[role="dialog"], [data-radix-popper-content-wrapper]';

/**
 * The control a dialog returns focus to. Focus inside a dialog or a menu
 * keeps the one we have; the bare page clears it.
 */
export function nextOpener(
  active: Element | null,
  current: HTMLElement | null,
): HTMLElement | null {
  if (active?.closest(FLOATING_SELECTOR)) return current;
  if (!active || active.tagName === 'BODY') return null;
  return 'focus' in active ? (active as HTMLElement) : null;
}

/** Focuses the opener again if it is still on the page. */
export function returnFocusTo(opener: HTMLElement | null): boolean {
  if (!opener?.isConnected) return false;
  opener.focus({ preventScroll: true });
  return true;
}

export function DialogContent({
  className,
  children,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  const motionMode = readDocumentMotionMode();
  // Our dialogs open from code, not a DialogTrigger, so Radix has nothing to
  // focus on close. Remember the opener and go back to it (screen finding 4).
  // Read it while rendering: an autoFocus input inside takes focus first, and
  // then Radix skips onOpenAutoFocus.
  const openerRef = useRef<HTMLElement | null>(null);
  if (typeof document !== 'undefined') {
    openerRef.current = nextOpener(document.activeElement, openerRef.current);
  }
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay asChild>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={offSafeTransition(motionMode, { duration: 0.14 })}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
        />
      </DialogPrimitive.Overlay>
      <DialogPrimitive.Content
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented) return;
          if (returnFocusTo(openerRef.current)) event.preventDefault();
        }}
        {...props}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={offSafeTransition(motionMode, MODAL_SPRING)}
          className={cn(
            'relative w-[min(92vw,460px)] rounded-card border border-border bg-panel p-5 text-fg shadow-2xl',
            className,
          )}
        >
          {children}
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute right-3.5 top-3.5 inline-flex h-7 w-7 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card hover:text-fg cursor-pointer"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mb-4 flex flex-col gap-1 pr-6', className)}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn(
        'text-heading font-semibold tracking-tight text-fg',
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('text-ui text-fg-muted', className)}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mt-5 flex items-center justify-end gap-2', className)}
      {...props}
    />
  );
}
