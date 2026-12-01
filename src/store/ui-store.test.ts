import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { useUiStore } from '@/store/ui-store';
import type { PreviewTarget } from '@/store/ui-store-types';

const target: PreviewTarget = {
  id: 'link-1',
  url: 'https://example.com/',
  title: 'Example',
  anchor: { top: 0, right: 100, bottom: 40, left: 0, width: 100, height: 40 },
  preferredSide: 'bottom',
};

describe('ui-store link preview on Space switch', () => {
  beforeEach(() => {
    fakeBrowser.reset();
    vi.useFakeTimers();
    useUiStore.getState().setActiveSpaceId('space-a', false);
    useUiStore.getState().dismissPreview();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('closes an open preview when the Space changes', () => {
    useUiStore.getState().openPreviewImmediate(target);
    expect(useUiStore.getState().activePreview?.id).toBe('link-1');

    useUiStore.getState().setActiveSpaceId('space-b', false);

    expect(useUiStore.getState().activePreview).toBeNull();
    expect(useUiStore.getState().hoveredPreviewCandidate).toBeNull();
  });

  it('cancels a pending hover preview when the Space changes', () => {
    useUiStore.getState().schedulePreview(target);
    useUiStore.getState().setActiveSpaceId('space-b', false);
    vi.runAllTimers();

    expect(useUiStore.getState().activePreview).toBeNull();
  });

  it('keeps the preview when the same Space is selected again', () => {
    useUiStore.getState().openPreviewImmediate(target);
    useUiStore.getState().setActiveSpaceId('space-a', false);

    expect(useUiStore.getState().activePreview?.id).toBe('link-1');
  });
});
