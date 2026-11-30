/**
 * Central "a save failed" signal for the storage layer.
 *
 * Every repository write runs through `withStorageLock`, which reports any
 * thrown error here (and still rethrows it). UI surfaces subscribe once and
 * show a single toast, so the ~90 fire-and-forget `void stashRepo.*()` calls
 * can never fail silently.
 */

type StorageWriteErrorListener = (error: unknown) => void;

const listeners = new Set<StorageWriteErrorListener>();

export function onStorageWriteError(
  listener: StorageWriteErrorListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function reportStorageWriteError(error: unknown): void {
  console.error('Stash: saving to browser storage failed', error);
  for (const listener of listeners) {
    try {
      listener(error);
    } catch {
      // A broken listener must never hide the original failure.
    }
  }
}
