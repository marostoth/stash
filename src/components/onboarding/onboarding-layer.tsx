import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { GuidedTour } from '@/components/onboarding/guided-tour';
import { selectWhatsNew } from '@/lib/onboarding/onboarding';
import { stashRepo } from '@/lib/storage/repo';
import type { MotionMode } from '@/lib/types/stash';
import { useUiStore } from '@/store/ui-store';

const TOUR_START_DELAY_MS = 900;
const MAX_WHATS_NEW_NAMES = 4;

/** What's New is checked once per page, even under React StrictMode. */
let whatsNewChecked = false;

function currentVersion(): string {
  return browser.runtime?.getManifest?.().version ?? '0.0.0';
}

async function showWhatsNewOnce(): Promise<void> {
  if (whatsNewChecked) return;
  whatsNewChecked = true;
  const from = await stashRepo.consumeWhatsNewFrom();
  if (!from) return;
  const version = currentVersion();
  const entries = selectWhatsNew(from, version);
  if (entries.length === 0) return;
  const names = entries.slice(0, MAX_WHATS_NEW_NAMES).map((e) => e.name);
  const more = entries.length - names.length;
  toast(`New in Stash ${version}`, {
    id: 'whats-new',
    duration: 15000,
    description:
      more > 0 ? `${names.join(' · ')} · +${more} more` : names.join(' · '),
    action: {
      label: 'Take the tour',
      onClick: () => useUiStore.getState().startTour(),
    },
  });
}

interface OnboardingLayerProps {
  loading: boolean;
  linkCount: number;
  motionMode: MotionMode;
}

/**
 * First-run tour (starts once the library has links after a fresh install),
 * the replayable tour, and the one-time What's New toast after an update.
 */
export function OnboardingLayer({
  loading,
  linkCount,
  motionMode,
}: OnboardingLayerProps) {
  const tourOpen = useUiStore((s) => s.tourOpen);
  const otherModalOpen = useUiStore(
    (s) =>
      s.settingsOpen ||
      s.collectionModal !== null ||
      s.linkModal !== null ||
      s.healthCheckOpen ||
      s.reorganizeOpen ||
      s.triageOpen,
  );
  const [tourPending, setTourPending] = useState(false);

  useEffect(() => {
    let alive = true;
    void stashRepo.getOnboarding().then((state) => {
      if (alive) setTourPending(state.tourPending);
    });
    const unwatch = stashRepo.watchOnboarding((state) =>
      setTourPending(state.tourPending),
    );
    return () => {
      alive = false;
      unwatch();
    };
  }, []);

  useEffect(() => {
    if (!tourPending || loading || linkCount === 0) return;
    if (tourOpen || otherModalOpen) return;
    const timer = setTimeout(
      () => useUiStore.getState().startTour(),
      TOUR_START_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [tourPending, loading, linkCount, tourOpen, otherModalOpen]);

  useEffect(() => {
    if (!loading) void showWhatsNewOnce().catch(() => undefined);
  }, [loading]);

  const handleClose = useCallback((finished: boolean) => {
    useUiStore.getState().endTour();
    setTourPending(false);
    void stashRepo
      .updateOnboarding({
        tourPending: false,
        tourCompletedVersion: currentVersion(),
      })
      .catch(() => undefined);
    toast(
      finished
        ? 'You are all set. Replay the tour any time in Settings → General.'
        : 'Tour skipped. Replay it any time in Settings → General.',
      { id: 'tour-closed', duration: 6000 },
    );
  }, []);

  return tourOpen ? (
    <GuidedTour motionMode={motionMode} onClose={handleClose} />
  ) : null;
}
