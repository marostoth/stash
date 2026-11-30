import {
  FEATURE_CATALOG,
  type FeatureCatalogEntry,
} from '@/lib/discovery/feature-catalog';

/** Saved in `local:stash_onboarding` (version 1). */
export interface OnboardingState {
  /** Set on first install; the tour starts once the library has links. */
  tourPending: boolean;
  /** Stash version in which the tour was last finished or skipped. */
  tourCompletedVersion: string | null;
  /** Feature tips already shown once (Feature Catalog ids). */
  tipsSeen: string[];
  /** Version the user updated from; the next New Tab shows What's New once. */
  whatsNewFrom: string | null;
}

export const DEFAULT_ONBOARDING: OnboardingState = {
  tourPending: false,
  tourCompletedVersion: null,
  tipsSeen: [],
  whatsNewFrom: null,
};

/** Repairs a stored value of unknown shape into a valid state. */
export function normalizeOnboarding(raw: unknown): OnboardingState {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ONBOARDING };
  const value = raw as Record<string, unknown>;
  const optionalString = (field: unknown): string | null =>
    typeof field === 'string' && field.trim() !== '' ? field : null;
  return {
    tourPending: value.tourPending === true,
    tourCompletedVersion: optionalString(value.tourCompletedVersion),
    tipsSeen: Array.isArray(value.tipsSeen)
      ? Array.from(
          new Set(
            value.tipsSeen.filter(
              (id): id is string => typeof id === 'string' && id !== '',
            ),
          ),
        )
      : [],
    whatsNewFrom: optionalString(value.whatsNewFrom),
  };
}

/**
 * Compares dotted versions (`1.30.0`, `1.31`). Missing parts count as 0 and
 * non-numeric parts as 0, so a bad value never throws.
 */
export function compareVersions(a: string, b: string): number {
  const partsA = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const partsB = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (partsA[i] ?? 0) - (partsB[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

/** Features that shipped after `fromVersion`, up to and including `toVersion`. */
export function selectWhatsNew(
  fromVersion: string,
  toVersion: string,
  catalog: readonly FeatureCatalogEntry[] = FEATURE_CATALOG,
): FeatureCatalogEntry[] {
  return catalog.filter(
    (entry) =>
      entry.since !== undefined &&
      compareVersions(entry.since, fromVersion) > 0 &&
      compareVersions(entry.since, toVersion) <= 0,
  );
}
