import { useAnnounceStore } from '@/store/announce-store';

/**
 * A hidden live region: screen readers read its text when it changes.
 * The region stays in the page (a new one is often not read), and a
 * no-break space on every other message makes the same words read again.
 */
export function LiveAnnouncer() {
  const message = useAnnounceStore((s) => s.message);
  const seq = useAnnounceStore((s) => s.seq);
  return (
    <div role="status" aria-live="polite" className="sr-only">
      {message ? `${message}${seq % 2 ? ' ' : ''}` : ''}
    </div>
  );
}
