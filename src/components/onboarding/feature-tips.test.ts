import { beforeEach, describe, expect, it, vi } from 'vitest';

const sonner = vi.hoisted(() => {
  const toast = Object.assign(vi.fn(), {
    getToasts: vi.fn((): { id: string | number }[] => []),
    dismiss: vi.fn(),
  });
  return { toast };
});
vi.mock('sonner', () => sonner);

vi.mock('@/lib/storage/repo', () => ({
  stashRepo: {
    getSettings: vi.fn(async () => ({ featureTips: true })),
    getOnboarding: vi.fn(async () => ({ tourPending: false })),
    claimFeatureTip: vi.fn(async () => true),
  },
}));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('showFeatureTipOnce', () => {
  beforeEach(() => {
    vi.resetModules();
    sonner.toast.mockClear();
    sonner.toast.dismiss.mockClear();
    sonner.toast.getToasts.mockReturnValue([]);
  });

  it('waits while another message shows, so it never covers Undo', async () => {
    sonner.toast.getToasts.mockReturnValue([{ id: 1 }]);
    const { showFeatureTipOnce } = await import('./feature-tips');
    showFeatureTipOnce('spaces');
    await flush();
    expect(sonner.toast).not.toHaveBeenCalled();

    sonner.toast.getToasts.mockReturnValue([]);
    showFeatureTipOnce('spaces');
    await flush();
    expect(sonner.toast).toHaveBeenCalledTimes(1);
  });

  it('shows at most one tip per visit', async () => {
    const { showFeatureTipOnce } = await import('./feature-tips');
    showFeatureTipOnce('spaces');
    await flush();
    showFeatureTipOnce('live-search');
    await flush();
    expect(sonner.toast).toHaveBeenCalledTimes(1);
  });

  it('closes an open tip when a message with Undo comes', async () => {
    sonner.toast.getToasts.mockReturnValue([{ id: 'tip-spaces' }, { id: 7 }]);
    const { dismissFeatureTips } = await import('./feature-tips');
    dismissFeatureTips();
    expect(sonner.toast.dismiss).toHaveBeenCalledTimes(1);
    expect(sonner.toast.dismiss).toHaveBeenCalledWith('tip-spaces');
  });
});
