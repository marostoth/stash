import { stashRepo } from '@/lib/storage/repo';

/**
 * First install: queue the guided tour and open a Stash New Tab.
 * Update: remember the old version so the next New Tab shows What's New.
 */
export async function handleInstalledEvent(details: {
  reason: string;
  previousVersion?: string;
}): Promise<void> {
  if (details.reason === 'install') {
    await stashRepo.recordInstallEvent('install');
    await browser.tabs?.create?.({ active: true });
    return;
  }
  if (details.reason === 'update') {
    await stashRepo.recordInstallEvent('update', details.previousVersion);
  }
}

export function registerOnboardingHandler(): void {
  if (typeof browser === 'undefined' || !browser.runtime?.onInstalled) return;
  browser.runtime.onInstalled.addListener((details) => {
    void handleInstalledEvent(details).catch((error: unknown) => {
      console.warn('Stash: onboarding setup failed', error);
    });
  });
}
