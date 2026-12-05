import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { handleInstalledEvent } from '@/lib/background/onboarding-handler';
import {
  FEATURE_CATALOG,
  type FeatureCatalogEntry,
} from '@/lib/discovery/feature-catalog';
import {
  compareVersions,
  DEFAULT_ONBOARDING,
  normalizeOnboarding,
  selectWhatsNew,
} from '@/lib/onboarding/onboarding';
import { placeTourCard, sameTourBox } from '@/lib/onboarding/tour-placement';
import { FEATURE_TIPS, TOUR_STEPS } from '@/lib/onboarding/tour-steps';
import { onboardingStorage } from '@/lib/storage/items';
import { stashRepo } from '@/lib/storage/repo';

const catalogIds = new Set(FEATURE_CATALOG.map((entry) => entry.id));

describe('onboarding state', () => {
  it('repairs missing or broken stored values', () => {
    expect(normalizeOnboarding(undefined)).toEqual(DEFAULT_ONBOARDING);
    expect(normalizeOnboarding('junk')).toEqual(DEFAULT_ONBOARDING);
    expect(
      normalizeOnboarding({
        tourPending: 'yes',
        tourCompletedVersion: '',
        tipsSeen: ['spaces', 7, 'spaces', ''],
        whatsNewFrom: '1.30.0',
      }),
    ).toEqual({
      tourPending: false,
      tourCompletedVersion: null,
      tipsSeen: ['spaces'],
      whatsNewFrom: '1.30.0',
    });
  });
});

describe('compareVersions', () => {
  it('orders dotted versions numerically', () => {
    expect(compareVersions('1.30.0', '1.4.0')).toBe(1);
    expect(compareVersions('1.30.0', '1.30.0')).toBe(0);
    expect(compareVersions('1.30', '1.30.0')).toBe(0);
    expect(compareVersions('1.29.2', '1.30.0')).toBe(-1);
    expect(compareVersions('bad', '0.0.0')).toBe(0);
  });
});

describe("What's New", () => {
  const catalog: FeatureCatalogEntry[] = [
    {
      id: 'old',
      name: 'Old',
      summary: 'Old.',
      area: 'board',
      entryPoints: [],
      since: '1.20.0',
    },
    {
      id: 'mid',
      name: 'Mid',
      summary: 'Mid.',
      area: 'board',
      entryPoints: [],
      since: '1.31.0',
    },
    {
      id: 'future',
      name: 'Future',
      summary: 'Future.',
      area: 'board',
      entryPoints: [],
      since: '1.40.0',
    },
    {
      id: 'none',
      name: 'None',
      summary: 'None.',
      area: 'board',
      entryPoints: [],
    },
  ];

  it('lists only features newer than the old version and not newer than now', () => {
    expect(
      selectWhatsNew('1.30.0', '1.31.0', catalog).map((e) => e.id),
    ).toEqual(['mid']);
    expect(selectWhatsNew('1.31.0', '1.31.0', catalog)).toEqual([]);
    expect(selectWhatsNew('1.0.0', '1.31.0', catalog).map((e) => e.id)).toEqual(
      ['old', 'mid'],
    );
  });
});

describe('tour steps and tips', () => {
  it('only point at real Feature Catalog features, each once', () => {
    const stepIds = TOUR_STEPS.map((step) => step.featureId);
    expect(new Set(stepIds).size).toBe(stepIds.length);
    for (const id of stepIds) expect(catalogIds.has(id), id).toBe(true);

    const tipIds = FEATURE_TIPS.map((tip) => tip.featureId);
    expect(new Set(tipIds).size).toBe(tipIds.length);
    for (const id of tipIds) expect(catalogIds.has(id), id).toBe(true);
  });

  it('keeps the tour short (6–8 steps) with real text', () => {
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(6);
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(8);
    for (const step of TOUR_STEPS) {
      expect(step.title.trim()).not.toBe('');
      expect(step.body.trim()).toMatch(/\.$/);
    }
  });
});

describe('onboarding storage', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('defaults to no tour, no tips and no What’s New', async () => {
    expect(await stashRepo.getOnboarding()).toEqual(DEFAULT_ONBOARDING);
  });

  it('shows each tip once, even when two tabs ask at the same time', async () => {
    const [first, second] = await Promise.all([
      stashRepo.claimFeatureTip('spaces'),
      stashRepo.claimFeatureTip('spaces'),
    ]);
    expect([first, second].sort()).toEqual([false, true]);
    expect(await stashRepo.claimFeatureTip('spaces')).toBe(false);
    expect((await stashRepo.getOnboarding()).tipsSeen).toEqual(['spaces']);
  });

  it("hands What's New to one tab only", async () => {
    await stashRepo.recordInstallEvent('update', '1.30.0');
    expect(await stashRepo.consumeWhatsNewFrom()).toBe('1.30.0');
    expect(await stashRepo.consumeWhatsNewFrom()).toBeNull();
  });

  it('keeps the oldest unseen version across two quick updates', async () => {
    await stashRepo.recordInstallEvent('update', '1.29.0');
    await stashRepo.recordInstallEvent('update', '1.30.0');
    expect(await stashRepo.consumeWhatsNewFrom()).toBe('1.29.0');
  });

  it('repairs a broken stored value instead of crashing', async () => {
    await onboardingStorage.setValue(
      'broken' as unknown as typeof DEFAULT_ONBOARDING,
    );
    expect(await stashRepo.getOnboarding()).toEqual(DEFAULT_ONBOARDING);
  });
});

describe('install and update events', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('queues the tour and opens a New Tab on first install', async () => {
    const createTab = vi.spyOn(fakeBrowser.tabs, 'create');
    await handleInstalledEvent({ reason: 'install' });
    expect((await stashRepo.getOnboarding()).tourPending).toBe(true);
    expect(createTab).toHaveBeenCalledTimes(1);
  });

  it('remembers the old version on update and never opens a tab', async () => {
    const createTab = vi.spyOn(fakeBrowser.tabs, 'create');
    await handleInstalledEvent({ reason: 'update', previousVersion: '1.30.0' });
    const state = await stashRepo.getOnboarding();
    expect(state.whatsNewFrom).toBe('1.30.0');
    expect(state.tourPending).toBe(false);
    expect(createTab).not.toHaveBeenCalled();
  });
});

describe('tour card placement', () => {
  const card = { width: 320, height: 180 };
  const viewport = { width: 1280, height: 800 };

  it('goes below a target near the top', () => {
    const spot = placeTourCard(
      { top: 60, left: 100, width: 200, height: 40 },
      card,
      viewport,
    );
    expect(spot.top).toBe(60 + 40 + 8 + 12);
    expect(spot.left).toBe(40);
  });

  it('goes above a target near the bottom', () => {
    const spot = placeTourCard(
      { top: 700, left: 600, width: 100, height: 40 },
      card,
      viewport,
    );
    expect(spot.top).toBe(700 - 8 - 12 - 180);
  });

  it('stays inside the screen at the right edge', () => {
    const spot = placeTourCard(
      { top: 60, left: 1250, width: 20, height: 20 },
      card,
      viewport,
    );
    expect(spot.left).toBe(1280 - 320 - 12);
  });

  it('centers when there is no target', () => {
    expect(placeTourCard(null, card, viewport)).toEqual({
      top: (800 - 180) / 2,
      left: (1280 - 320) / 2,
    });
  });

  it('compares boxes by whole pixels', () => {
    const box = { top: 1.2, left: 2, width: 3, height: 4 };
    expect(sameTourBox(box, { ...box, top: 1.4 })).toBe(true);
    expect(sameTourBox(box, { ...box, top: 9 })).toBe(false);
    expect(sameTourBox(null, null)).toBe(true);
    expect(sameTourBox(box, null)).toBe(false);
  });
});

describe('card actions tour step (spec 001)', () => {
  it('says to point at a card, without right-click or the star corner', () => {
    const step = TOUR_STEPS.find((item) => item.featureId === 'card-actions');
    expect(step?.body).toMatch(/point at a card/i);
    expect(step?.body).not.toMatch(/right-click|corner/i);
  });
});
