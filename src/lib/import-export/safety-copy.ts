import {
  buildExportBundle,
  formatBackupFilename,
} from '@/lib/import-export/bundle';
import type { StashSnapshot } from '@/lib/storage/repo-types';

/** "stash-before-replace-2026-12-07.json": not mistaken for a normal backup. */
export function formatSafetyCopyFilename(date: Date = new Date()): string {
  return formatBackupFilename(date).replace(
    'stash-backup-',
    'stash-before-replace-',
  );
}

/**
 * Replace All deletes the whole library, and the AI audit card sends users
 * there with a file an outside AI edited. So it first downloads a copy of the
 * current library. If the copy fails, nothing is replaced.
 */
export async function replaceWithSafetyCopy<T>(steps: {
  getSnapshot: () => Promise<StashSnapshot>;
  download: (filename: string, content: string) => void;
  replace: () => Promise<T>;
  now?: Date;
}): Promise<{ result: T; filename: string }> {
  const now = steps.now ?? new Date();
  const bundle = buildExportBundle(
    await steps.getSnapshot(),
    now.toISOString(),
  );
  const filename = formatSafetyCopyFilename(now);
  steps.download(filename, `${JSON.stringify(bundle, null, 2)}\n`);
  return { result: await steps.replace(), filename };
}
