import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { linksStorage } from '@/lib/storage/items';
import { stashRepo } from '@/lib/storage/repo';
import { withStorageLock } from '@/lib/storage/storage-lock';
import { onStorageWriteError } from '@/lib/storage/write-errors';

describe('failed saves are reported, never silent', () => {
  const reported: unknown[] = [];
  let unsubscribe: () => void = () => undefined;

  beforeEach(() => {
    fakeBrowser.reset();
    reported.length = 0;
    unsubscribe = onStorageWriteError((error) => reported.push(error));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    unsubscribe();
    vi.restoreAllMocks();
  });

  it('reports a failing write once and still rejects for awaiting callers', async () => {
    const boom = new Error('QUOTA_BYTES exceeded');
    await expect(
      withStorageLock(async () => {
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(reported).toEqual([boom]);

    await expect(withStorageLock(async () => 'ok')).resolves.toBe('ok');
    expect(reported).toHaveLength(1);
  });

  it('catches fire-and-forget repo saves and keeps the write queue working', async () => {
    const col = await stashRepo.createCollection({ name: 'Inbox' });
    const added = await stashRepo.addLink({
      collectionId: col.id,
      url: 'https://example.com',
      title: 'Example',
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const failure = new Error('IO error');
    const spy = vi
      .spyOn(linksStorage, 'setValue')
      .mockRejectedValueOnce(failure);

    // Same shape as the UI's `void stashRepo.updateLink(...)` calls.
    const pending = stashRepo.updateLink(added.link.id, { title: 'Renamed' });
    await pending.catch(() => undefined);
    expect(reported).toEqual([failure]);

    // The lock queue is not stuck: the next save goes through.
    spy.mockRestore();
    const retry = await stashRepo.updateLink(added.link.id, {
      title: 'Renamed',
    });
    expect(retry.ok).toBe(true);
    expect((await stashRepo.getLinks())[0]?.title).toBe('Renamed');
    expect(reported).toHaveLength(1);
  });

  it('keeps reporting when one listener throws', async () => {
    const stop = onStorageWriteError(() => {
      throw new Error('broken listener');
    });
    await withStorageLock(async () => {
      throw new Error('fail');
    }).catch(() => undefined);
    stop();
    expect(reported).toHaveLength(1);
  });
});
