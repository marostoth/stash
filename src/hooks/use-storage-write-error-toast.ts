import { useEffect } from 'react';
import { toast } from 'sonner';
import { onStorageWriteError } from '@/lib/storage/write-errors';

/** Fixed id: a burst of failed saves shows one toast, not a stack. */
export const SAVE_FAILED_TOAST_ID = 'stash-save-failed';

/**
 * Shows one clear error toast whenever a library save fails, on any page that
 * loads Stash data (New Tab workbench and Side Panel).
 */
export function useStorageWriteErrorToast(): void {
  useEffect(
    () =>
      onStorageWriteError(() => {
        toast.error('Your last change was not saved', {
          id: SAVE_FAILED_TOAST_ID,
          description:
            'Chrome could not write to Stash storage. Try again. If this keeps happening, export a backup in Settings.',
          duration: 8000,
        });
      }),
    [],
  );
}
