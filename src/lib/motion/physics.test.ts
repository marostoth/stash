import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { validateExportBundle } from '@/lib/import-export/bundle';
import {
  ARCADE_CONTAINER_PUNCH_TRANSITION,
  ARCADE_NEIGHBOR_JOLT_TRANSITION,
  ARCADE_SQUASH_KEYFRAMES,
  ARCADE_SQUASH_TRANSITION,
  CASCADE_MAX_STAGGER_INDEX,
  CASCADE_STAGGER_STEP_SEC,
  COLLECTION_UNFOLD_TRANSITION,
  computeCascadeDelay,
  computeDragTilt,
  computeFoilTilt,
  DEFAULT_HOVER_SCAN_COOLDOWN_MS,
  EASE_IN,
  EASE_OUT,
  FOIL_MAX_TILT_DEGREES,
  isArcadeMotion,
  isTactileMotion,
  MAX_DRAG_TILT_DEGREES,
  markOverlayClosed,
  NOTE_SCRIM_ENTER_TRANSITION,
  NOTE_SCRIM_EXIT_TRANSITION,
  NOTE_SCRIM_REDUCED_ENTER_TRANSITION,
  NOTE_UNFOLD_ENTER_TRANSITION,
  NOTE_UNFOLD_EXIT_TRANSITION,
  POPOVER_ENTER_TRANSITION,
  POPOVER_EXIT_TRANSITION,
  resetHoverScanCooldown,
  resolveCardDealInTransition,
  resolveCardFoilEnabled,
  resolveCardInitialPose,
  resolveCollectionUnfoldMotion,
  resolveNoteOverlayMotion,
  resolveNoteScrimMotion,
  resolveReducedMotionPolicy,
  resolveSettingsTabMotion,
  resolveTextPopoverMotion,
  resolveViewSwitchMotion,
  SETTINGS_TAB_TRANSITION,
  shouldSkipHoverDelay,
  TACTILE_SETTLE_KEYFRAMES,
  TACTILE_SETTLE_TRANSITION,
  VIEW_SWITCH_TRANSITION,
} from '@/lib/motion/physics';
import { settingsStorage } from '@/lib/storage/items';
import { stashRepo } from '@/lib/storage/repo';
import { DEFAULT_SETTINGS, type StashSettings } from '@/lib/types/stash';

describe('motion physics & settings backfill', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('clamps horizontal velocity smoothly to -12deg..+12deg with zero deadzone', () => {
    expect(computeDragTilt(0)).toBe(0);
    expect(computeDragTilt(5)).toBe(0);
    expect(computeDragTilt(-5)).toBe(0);

    expect(computeDragTilt(500)).toBeCloseTo(6, 5);
    expect(computeDragTilt(-500)).toBeCloseTo(-6, 5);

    expect(computeDragTilt(5000)).toBe(MAX_DRAG_TILT_DEGREES);
    expect(computeDragTilt(-5000)).toBe(-MAX_DRAG_TILT_DEGREES);

    expect(computeDragTilt(Number.NaN)).toBe(0);
    expect(computeDragTilt(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('maps motionMode cleanly to arcade, tactile, and reducedMotion policies', () => {
    expect(isArcadeMotion('arcade')).toBe(true);
    expect(isArcadeMotion('tactile')).toBe(false);

    expect(isTactileMotion('arcade')).toBe(true);
    expect(isTactileMotion('tactile')).toBe(true);
    expect(isTactileMotion('reduced')).toBe(false);
    expect(isTactileMotion('off')).toBe(false);

    expect(resolveReducedMotionPolicy('arcade')).toBe('user');
    expect(resolveReducedMotionPolicy('tactile')).toBe('user');
    expect(resolveReducedMotionPolicy('reduced')).toBe('always');
    expect(resolveReducedMotionPolicy('off')).toBe('always');
  });

  it('clamps 3D foil pointer-to-tilt math to ±7deg and caps cascade stagger at 12 cards', () => {
    expect(computeFoilTilt(0.5, 0.5)).toEqual({
      rotateX: 0,
      rotateY: 0,
      glareX: 50,
      glareY: 50,
    });

    // Top-right corner tilts smoothly to +7deg/+7deg
    expect(computeFoilTilt(1, 0)).toEqual({
      rotateX: FOIL_MAX_TILT_DEGREES,
      rotateY: FOIL_MAX_TILT_DEGREES,
      glareX: 100,
      glareY: 0,
    });

    // Out-of-bounds and NaN coordinates clamp cleanly
    expect(computeFoilTilt(-3, 5)).toEqual({
      rotateX: -FOIL_MAX_TILT_DEGREES,
      rotateY: -FOIL_MAX_TILT_DEGREES,
      glareX: 0,
      glareY: 100,
    });
    expect(computeFoilTilt(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
      rotateX: 0,
      rotateY: 0,
      glareX: 50,
      glareY: 50,
    });

    // Cascade stagger: 25ms per card, capped at index 12 (300ms)
    expect(computeCascadeDelay(0)).toBe(0);
    expect(computeCascadeDelay(4)).toBeCloseTo(4 * CASCADE_STAGGER_STEP_SEC, 5);
    expect(computeCascadeDelay(12)).toBeCloseTo(
      CASCADE_MAX_STAGGER_INDEX * CASCADE_STAGGER_STEP_SEC,
      5,
    );
    expect(computeCascadeDelay(150)).toBeCloseTo(0.3, 5);
    expect(computeCascadeDelay(-5)).toBe(0);
  });

  it('persists and validates "arcade" motionMode across storage and export bundles', async () => {
    const saved = await stashRepo.updateSettings({ motionMode: 'arcade' });
    expect(saved.motionMode).toBe('arcade');
    expect((await stashRepo.getSettings()).motionMode).toBe('arcade');

    const validated = validateExportBundle({
      app: 'stash',
      schemaVersion: 1,
      exportedAt: '2026-11-25T12:20:00.000Z',
      collections: [],
      links: [],
      rules: [],
      settings: saved,
      customThemes: [],
    });
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(validated.bundle.settings.motionMode).toBe('arcade');
    }
  });

  it('backfills motionMode, soundEffects, and autoTagOnSave on legacy stored settings', async () => {
    const legacySettings = {
      activeThemeId: 'clean-dark',
      openLinkInNewTab: false,
      includePinnedInSessions: false,
      closeTabOnQuickStash: false,
      openTabsSidebarVisible: true,
      enableOnDeviceAi: true,
      density: 'compact',
    } as unknown as StashSettings;

    await settingsStorage.setValue(legacySettings);
    const loaded = await stashRepo.getSettings();

    expect(loaded.activeThemeId).toBe('clean-dark');
    expect(loaded.motionMode).toBe(DEFAULT_SETTINGS.motionMode);
    expect(loaded.soundEffects).toBe(DEFAULT_SETTINGS.soundEffects);
    expect(loaded.autoTagOnSave).toBe(DEFAULT_SETTINGS.autoTagOnSave);

    const validated = validateExportBundle({
      app: 'stash',
      schemaVersion: 1,
      exportedAt: '2026-11-25T12:00:00.000Z',
      collections: [],
      links: [],
      rules: [],
      settings: legacySettings,
      customThemes: [],
    });
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(validated.bundle.settings.motionMode).toBe('tactile');
      expect(validated.bundle.settings.soundEffects).toBe(false);
      expect(validated.bundle.settings.autoTagOnSave).toBe(true);
    }
  });

  it('keeps 3D foil strictly Arcade-only and resolves Tactile vs Reduced vs Off chrome presets', () => {
    expect(resolveCardFoilEnabled('arcade', true)).toBe(true);
    expect(resolveCardFoilEnabled('arcade', false)).toBe(false);
    expect(resolveCardFoilEnabled('tactile', true)).toBe(false);
    expect(resolveCardFoilEnabled('reduced', true)).toBe(false);
    expect(resolveCardFoilEnabled('off', true)).toBe(false);

    // Tactile & Arcade share the exact same crisp UI chrome curves (visible from frame 1)
    const tactileView = resolveViewSwitchMotion('tactile');
    const arcadeView = resolveViewSwitchMotion('arcade');
    expect(tactileView).toEqual(arcadeView);
    expect(tactileView.initial).toEqual({ y: 3, opacity: 0.45 });
    expect(tactileView.transition).toEqual(VIEW_SWITCH_TRANSITION);
    expect(tactileView.transition).toEqual({ duration: 0.11, ease: EASE_OUT });

    const reducedView = resolveViewSwitchMotion('reduced');
    expect(reducedView.initial).toEqual({ opacity: 0.7 });
    expect(reducedView.transition).toEqual({ duration: 0.08, ease: 'easeOut' });
    expect(resolveViewSwitchMotion('off').initial).toBe(false);

    const tabMotion = resolveSettingsTabMotion('tactile');
    expect(tabMotion.initial).toEqual({ y: 3, opacity: 0.45 });
    expect(tabMotion.transition).toEqual(SETTINGS_TAB_TRANSITION);
    expect(resolveSettingsTabMotion('reduced').initial).toEqual({
      opacity: 0.7,
    });
    expect(resolveSettingsTabMotion('off').initial).toBe(false);

    // Zero-scale text popover motion (pure translateY + opacity)
    const popoverMotion = resolveTextPopoverMotion('arcade', -3, false);
    expect(popoverMotion.initial).toEqual({ y: -3, opacity: 0 });
    expect(popoverMotion.transition).toEqual(POPOVER_ENTER_TRANSITION);
    expect(popoverMotion.exit).toEqual({
      y: -3,
      opacity: 0,
      transition: POPOVER_EXIT_TRANSITION,
    });
    expect(popoverMotion.exit.transition).toEqual({
      duration: 0.1,
      ease: EASE_IN,
    });
    expect(resolveTextPopoverMotion('tactile', 3, true).initial).toBe(false);

    // Note overlay crisp unfold/collapse (170ms EASE_OUT / 130ms EASE_IN)
    const noteMotion = resolveNoteOverlayMotion({
      mode: 'tactile',
      restHeight: 100,
      targetHeight: 260,
      targetDeltaY: 0,
      elevatedShadow: '0 22px 48px rgba(0,0,0,0.5)',
      flatShadow: '0 0 0 0 rgba(0,0,0,0)',
      editing: false,
      hiddenForDrag: false,
    });
    expect(noteMotion.transition).toEqual(NOTE_UNFOLD_ENTER_TRANSITION);
    expect(noteMotion.exit.transition).toEqual(NOTE_UNFOLD_EXIT_TRANSITION);
  });

  it('tracks the 240ms hover-scan cooldown cleanly across adjacent overlays', () => {
    resetHoverScanCooldown();
    expect(shouldSkipHoverDelay(DEFAULT_HOVER_SCAN_COOLDOWN_MS, 1000)).toBe(
      false,
    );

    markOverlayClosed(1000);
    expect(shouldSkipHoverDelay(240, 1000)).toBe(true);
    expect(shouldSkipHoverDelay(240, 1180)).toBe(true);
    expect(shouldSkipHoverDelay(240, 1240)).toBe(true);
    expect(shouldSkipHoverDelay(240, 1241)).toBe(false);
    // Negative clock delta should never falsely trigger
    expect(shouldSkipHoverDelay(240, 999)).toBe(false);

    resetHoverScanCooldown();
    expect(shouldSkipHoverDelay(240, 1100)).toBe(false);
  });

  it('tightens drop settle/squash/punch timings and caps Save Session deal-in at 8 cards', () => {
    expect(TACTILE_SETTLE_KEYFRAMES).toEqual({
      scale: [1.015, 0.995, 1],
      y: [-2, 0.5, 0],
    });
    expect(TACTILE_SETTLE_TRANSITION.duration).toBe(0.18);
    expect(TACTILE_SETTLE_TRANSITION.ease).toEqual(EASE_OUT);

    expect(ARCADE_SQUASH_KEYFRAMES).toEqual({
      scale: [1.055, 0.955, 1],
      y: [-3, 2, 0],
    });
    expect(ARCADE_SQUASH_TRANSITION.duration).toBe(0.16);
    expect(ARCADE_CONTAINER_PUNCH_TRANSITION.duration).toBe(0.13);
    expect(ARCADE_NEIGHBOR_JOLT_TRANSITION.duration).toBe(0.22);

    // Collection unfold only runs when freshly created, never on page load / Space switch
    expect(resolveCollectionUnfoldMotion('tactile', false).initial).toBe(false);
    expect(resolveCollectionUnfoldMotion('arcade', false).initial).toBe(false);
    expect(resolveCollectionUnfoldMotion('off', true).initial).toBe(false);
    expect(resolveCollectionUnfoldMotion('reduced', true).initial).toEqual({
      opacity: 0.7,
    });
    const freshUnfold = resolveCollectionUnfoldMotion('tactile', true);
    expect(freshUnfold.initial).toEqual({ y: -6, opacity: 0.45 });
    expect(freshUnfold.transition).toEqual(COLLECTION_UNFOLD_TRANSITION);

    // Row-staggered deal-in capped at first 8 cards (index 0..7)
    expect(resolveCardDealInTransition('tactile', 0)).toEqual({
      duration: 0.16,
      ease: EASE_OUT,
      delay: 0,
    });
    expect(resolveCardDealInTransition('tactile', 3)).toEqual({
      duration: 0.16,
      ease: EASE_OUT,
      delay: 0.084,
    });
    expect(resolveCardDealInTransition('tactile', 7).delay).toBeCloseTo(
      0.196,
      5,
    );
    expect(resolveCardDealInTransition('tactile', 20).delay).toBeCloseTo(
      0.196,
      5,
    );

    expect(resolveCardDealInTransition('arcade', 2)).toEqual({
      duration: 0.2,
      ease: EASE_OUT,
      delay: 0.076,
    });
    expect(resolveCardDealInTransition('arcade', 15).delay).toBeCloseTo(
      0.266,
      5,
    );
    expect(resolveCardDealInTransition('reduced', 4)).toEqual({
      duration: 0.1,
      ease: 'easeOut',
      delay: 0,
    });
    expect(resolveCardDealInTransition('off', 2)).toEqual({
      duration: 0,
      delay: 0,
    });

    // Tactile deal-in stays flat (zero scale blur); Arcade adds subtle 0.96 scale
    expect(
      resolveCardInitialPose({
        isSettling: false,
        arcade: false,
        tactile: true,
        cascadeActive: true,
      }),
    ).toEqual({ opacity: 0.4, y: 4 });
    expect(
      resolveCardInitialPose({
        isSettling: false,
        arcade: true,
        tactile: true,
        cascadeActive: true,
      }),
    ).toEqual({ opacity: 0.4, y: 6, scale: 0.96 });

    // Portaled NoteCard backdrop scrim fade across motion modes
    const scrimTactile = resolveNoteScrimMotion('tactile');
    expect(scrimTactile.transition).toEqual(NOTE_SCRIM_ENTER_TRANSITION);
    expect(scrimTactile.exit.transition).toEqual(NOTE_SCRIM_EXIT_TRANSITION);
    expect(resolveNoteScrimMotion('reduced').transition).toEqual(
      NOTE_SCRIM_REDUCED_ENTER_TRANSITION,
    );
    expect(resolveNoteScrimMotion('off').initial).toBe(false);
  });
});
