import {
  normalizeOnboarding,
  type OnboardingState,
} from '@/lib/onboarding/onboarding';
import { onboardingStorage } from '@/lib/storage/items';

export async function getOnboardingFromStorage(): Promise<OnboardingState> {
  return normalizeOnboarding(await onboardingStorage.getValue());
}

export function watchOnboardingInStorage(
  cb: (state: OnboardingState) => void,
): () => void {
  return onboardingStorage.watch((next) => cb(normalizeOnboarding(next)));
}

export async function updateOnboardingInStorage(
  patch: Partial<OnboardingState>,
): Promise<OnboardingState> {
  const next = normalizeOnboarding({
    ...(await getOnboardingFromStorage()),
    ...patch,
  });
  await onboardingStorage.setValue(next);
  return next;
}

/**
 * Marks a tip as shown. Returns true only for the first caller, so two open
 * tabs never show the same tip.
 */
export async function claimFeatureTipInStorage(
  featureId: string,
): Promise<boolean> {
  const current = await getOnboardingFromStorage();
  if (current.tipsSeen.includes(featureId)) return false;
  await onboardingStorage.setValue({
    ...current,
    tipsSeen: [...current.tipsSeen, featureId],
  });
  return true;
}

/**
 * Takes the pending "updated from" version and clears it, so only one New
 * Tab shows What's New after an update.
 */
export async function consumeWhatsNewFromInStorage(): Promise<string | null> {
  const current = await getOnboardingFromStorage();
  if (!current.whatsNewFrom) return null;
  await onboardingStorage.setValue({ ...current, whatsNewFrom: null });
  return current.whatsNewFrom;
}

/**
 * Records an install or update (from `runtime.onInstalled`). An install
 * queues the tour; an update keeps the oldest unseen "from" version so two
 * quick updates still list everything new.
 */
export async function recordInstallEventInStorage(
  reason: 'install' | 'update',
  previousVersion?: string,
): Promise<OnboardingState> {
  const current = await getOnboardingFromStorage();
  if (reason === 'install') {
    return updateOnboardingInStorage({ tourPending: true });
  }
  if (!previousVersion) return current;
  return updateOnboardingInStorage({
    whatsNewFrom: current.whatsNewFrom ?? previousVersion,
  });
}
