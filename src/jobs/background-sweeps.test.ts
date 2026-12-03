import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { startAutoIconSweep } from '@/jobs/background-sweeps';
import { pickIconByKeywords } from '@/lib/icons/keyword-icon-picker';
import { stashRepo } from '@/lib/storage/repo';

vi.mock('@/lib/audio/foley', () => ({
  playSessionFreeze: vi.fn(),
  playTagPop: vi.fn(),
}));

async function savedIcon(id: string): Promise<string | undefined> {
  return (await stashRepo.getCollections()).find((c) => c.id === id)?.icon;
}

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('startAutoIconSweep', () => {
  it('shows an error and works again after one storage error', async () => {
    const col = await stashRepo.createCollection({ name: 'Recipes' });
    const expected = pickIconByKeywords('Recipes');
    expect(expected).toBeTruthy();
    const showError = vi.spyOn(toast, 'error').mockReturnValue(1);
    vi.spyOn(toast, 'success').mockReturnValue(1);
    vi.spyOn(stashRepo, 'getSettings').mockRejectedValueOnce(
      new Error('storage is busy'),
    );

    await startAutoIconSweep([col], []).catch(() => {});
    expect(await savedIcon(col.id)).toBeUndefined();

    await startAutoIconSweep([col], []);
    expect(await savedIcon(col.id)).toBe(expected);
    expect(showError).toHaveBeenCalledTimes(1);
  });
});
