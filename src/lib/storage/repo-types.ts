import type { OpenTabInfo } from '@/lib/tabs/session-filter';
import type {
  CardDensity,
  CategorizationRule,
  Collection,
  CollectionSortMode,
  CollectionViewMode,
  LinkItem,
  LinkItemKind,
  ProductMeta,
  Space,
  SpaceGroupBy,
  SpaceViewMode,
  StashSettings,
  TabGroupColor,
  ThemeDefinition,
} from '@/lib/types/stash';

export interface CreateSpaceInput {
  name: string;
  icon?: string;
  densityOverride?: CardDensity;
  viewMode?: SpaceViewMode;
  groupBy?: SpaceGroupBy;
}

export interface UpdateSpaceInput {
  name?: string;
  icon?: string | null;
  order?: number;
  densityOverride?: CardDensity | null;
  viewMode?: SpaceViewMode;
  groupBy?: SpaceGroupBy;
  hideChecked?: boolean;
}

export interface DeleteSpaceResult {
  deleted: boolean;
  migratedCollections: number;
  fallbackSpaceId: string | null;
}

export interface CreateCollectionInput {
  name: string;
  description?: string;
  color?: TabGroupColor;
  tintColor?: string;
  icon?: string;
  viewMode?: CollectionViewMode;
  sortMode?: CollectionSortMode;
  spaceId?: string;
  isSession?: boolean;
  isAutoInbox?: boolean;
}

export interface UpdateCollectionInput {
  name?: string;
  description?: string;
  color?: TabGroupColor;
  tintColor?: string | null;
  icon?: string | null;
  viewMode?: CollectionViewMode;
  sortMode?: CollectionSortMode;
  spaceId?: string;
  collapsed?: boolean;
  order?: number;
}

export interface AddLinkInput {
  collectionId: string;
  kind?: LinkItemKind;
  url: string;
  title?: string;
  note?: string;
  cardNote?: string;
  tags?: string[];
  tagsLocked?: boolean;
  starred?: boolean;
  checked?: boolean;
  pinnedToDock?: boolean;
  product?: ProductMeta;
  faviconUrl?: string;
}

export interface UpdateLinkInput {
  collectionId?: string;
  kind?: LinkItemKind;
  url?: string;
  title?: string;
  note?: string;
  cardNote?: string;
  tags?: string[];
  tagsLocked?: boolean;
  starred?: boolean;
  checked?: boolean;
  pinnedToDock?: boolean;
  product?: ProductMeta | null;
  faviconUrl?: string;
  order?: number;
}

export type AddLinkResult =
  | { ok: true; link: LinkItem }
  | { ok: false; reason: 'invalid_url' }
  | { ok: false; reason: 'duplicate'; existingLink: LinkItem };

export type UpdateLinkResult =
  | { ok: true; link: LinkItem }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'invalid_url' }
  | { ok: false; reason: 'duplicate'; existingLink: LinkItem };

export type MoveLinkResult =
  | { ok: true; link: LinkItem }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'duplicate'; existingLink: LinkItem };

export interface SaveSessionResult {
  collection: Collection;
  links: LinkItem[];
  savedTabs: OpenTabInfo[];
  closableTabs: OpenTabInfo[];
}

export interface StashSnapshot {
  spaces: Space[];
  collections: Collection[];
  links: LinkItem[];
  rules: CategorizationRule[];
  settings: StashSettings;
  customThemes: ThemeDefinition[];
}

export function buildStarterCollections(timestamp: string): Collection[] {
  return [
    {
      id: crypto.randomUUID(),
      name: 'Reading',
      description: 'Articles, essays, and deep dives to read later',
      color: 'cyan',
      order: 0,
      collapsed: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: crypto.randomUUID(),
      name: 'Tools',
      description: 'Everyday utilities, references, and docs',
      color: 'green',
      order: 1,
      collapsed: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: crypto.randomUUID(),
      name: 'Inspiration',
      description: 'Ideas, design references, and projects worth revisiting',
      color: 'purple',
      order: 2,
      collapsed: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}
