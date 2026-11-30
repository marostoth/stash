import { storage } from '#imports';
import {
  DEFAULT_ONBOARDING,
  type OnboardingState,
} from '@/lib/onboarding/onboarding';
import {
  type CategorizationRule,
  type Collection,
  DEFAULT_SETTINGS,
  DEFAULT_SPACE_ID,
  type LinkItem,
  type Space,
  type StashSettings,
  type ThemeDefinition,
  type TrashEntry,
} from '@/lib/types/stash';
import { upgradeLegacyEmptyUrlLinks } from '@/lib/utils/legacy-links';

export const spacesStorage = storage.defineItem<Space[]>('local:stash_spaces', {
  version: 1,
  fallback: [],
});

export const activeSpaceIdStorage = storage.defineItem<string>(
  'local:stash_active_space_id',
  {
    version: 1,
    fallback: DEFAULT_SPACE_ID,
  },
);

export const collectionsStorage = storage.defineItem<Collection[]>(
  'local:stash_collections',
  {
    version: 1,
    fallback: [],
  },
);

export const linksStorage = storage.defineItem<LinkItem[]>(
  'local:stash_links',
  {
    version: 2,
    fallback: [],
    migrations: {
      // v2 (Stash 1.30): pre-1.26 empty-URL "links" become standalone notes.
      2: (links: LinkItem[]) => upgradeLegacyEmptyUrlLinks(links ?? []),
    },
  },
);

export const rulesStorage = storage.defineItem<CategorizationRule[]>(
  'local:stash_rules',
  {
    version: 1,
    fallback: [],
  },
);

export const settingsStorage = storage.defineItem<StashSettings>(
  'local:stash_settings',
  {
    version: 1,
    fallback: DEFAULT_SETTINGS,
  },
);

export const customThemesStorage = storage.defineItem<ThemeDefinition[]>(
  'local:stash_custom_themes',
  {
    version: 1,
    fallback: [],
  },
);

export const trashStorage = storage.defineItem<TrashEntry[]>(
  'local:stash_trash',
  {
    version: 1,
    fallback: [],
  },
);

export const onboardingStorage = storage.defineItem<OnboardingState>(
  'local:stash_onboarding',
  {
    version: 1,
    fallback: DEFAULT_ONBOARDING,
  },
);
