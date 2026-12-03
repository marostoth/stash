import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { triggerAutoTagSingleLink } from '@/jobs/trigger-auto-tag';
import type { LanguageModelAPI } from '@/lib/categorizer/types';
import { stashRepo } from '@/lib/storage/repo';
import { useBackgroundJobsStore } from '@/store/background-jobs-store';
import { useUiStore } from '@/store/ui-store';

const globalWithLm = globalThis as { LanguageModel?: LanguageModelAPI };

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  delete globalWithLm.LanguageModel;
  vi.restoreAllMocks();
});

describe('triggerAutoTagSingleLink', () => {
  it('skips triggerAutoTagSingleLink when another Nano background job is active and clears taggingLinkIds', async () => {
    useBackgroundJobsStore.getState().resetForTests();
    const col = await stashRepo.createCollection({ name: 'Dev' });
    const added = await stashRepo.addLink({
      collectionId: col.id,
      url: 'https://wxt.dev',
      title: 'WXT',
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const createMock = vi.fn();
    globalWithLm.LanguageModel = {
      availability: vi.fn().mockResolvedValue('available'),
      create: createMock,
    };

    useBackgroundJobsStore.getState().upsertJob({
      id: 'reorganize',
      title: 'Smart Reorganize',
      status: 'running',
      usesNano: true,
    });

    expect(await triggerAutoTagSingleLink(added.link.id)).toBeNull();
    expect(createMock).not.toHaveBeenCalled();
    expect(useUiStore.getState().taggingLinkIds).not.toContain(added.link.id);
    useBackgroundJobsStore.getState().resetForTests();
  });
});
