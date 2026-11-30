import { toast } from 'sonner';
import { findFeatureTip } from '@/lib/onboarding/tour-steps';
import { stashRepo } from '@/lib/storage/repo';
import { useUiStore } from '@/store/ui-store';

/** Tips already asked for on this page, so hover-heavy triggers stay cheap. */
const askedThisPage = new Set<string>();

/**
 * Shows a feature tip as a toast the first time its trigger happens, then
 * never again (in any tab). Silent while the tour is open or still pending,
 * and when Settings → General → Feature tips is off.
 */
export function showFeatureTipOnce(featureId: string): void {
  if (askedThisPage.has(featureId)) return;
  if (useUiStore.getState().tourOpen) return;
  const tip = findFeatureTip(featureId);
  if (!tip) return;
  askedThisPage.add(featureId);

  void (async () => {
    const [settings, onboarding] = await Promise.all([
      stashRepo.getSettings(),
      stashRepo.getOnboarding(),
    ]);
    if (settings.featureTips === false || onboarding.tourPending) return;
    if (!(await stashRepo.claimFeatureTip(featureId))) return;
    toast(tip.text, {
      id: `tip-${featureId}`,
      duration: 9000,
      action: { label: 'Got it', onClick: () => undefined },
    });
  })().catch(() => undefined);
}
