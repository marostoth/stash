import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  formatSafetyCopyFilename,
  replaceWithSafetyCopy,
} from '@/lib/import-export/safety-copy';
import { stashRepo } from '@/lib/storage/repo';

describe('Replace All keeps a safety copy first', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('downloads the current library before it replaces it', async () => {
    await stashRepo.createCollection({ name: 'Kept' });
    const order: string[] = [];
    let saved = '';

    const { filename } = await replaceWithSafetyCopy({
      getSnapshot: () => stashRepo.getSnapshot(),
      download: (_name, content) => {
        order.push('download');
        saved = content;
      },
      replace: async () => {
        order.push('replace');
      },
      now: new Date(2026, 11, 7),
    });

    expect(order).toEqual(['download', 'replace']);
    expect(filename).toBe('stash-before-replace-2026-12-07.json');
    expect(
      JSON.parse(saved).collections.map((c: { name: string }) => c.name),
    ).toContain('Kept');
  });

  it('replaces nothing when the copy cannot be made', async () => {
    let replaced = false;
    await expect(
      replaceWithSafetyCopy({
        getSnapshot: () => stashRepo.getSnapshot(),
        download: () => {
          throw new Error('blocked');
        },
        replace: async () => {
          replaced = true;
        },
      }),
    ).rejects.toThrow('blocked');
    expect(replaced).toBe(false);
  });

  it('names the copy so it is not mistaken for a normal backup', () => {
    expect(formatSafetyCopyFilename(new Date(2026, 0, 5))).toBe(
      'stash-before-replace-2026-01-05.json',
    );
  });
});
