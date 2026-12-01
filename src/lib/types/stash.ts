export type TabGroupColor =
  | 'grey'
  | 'blue'
  | 'red'
  | 'yellow'
  | 'green'
  | 'pink'
  | 'purple'
  | 'cyan'
  | 'orange';

export const TAB_GROUP_COLORS: readonly TabGroupColor[] = [
  'grey',
  'blue',
  'red',
  'yellow',
  'green',
  'pink',
  'purple',
  'cyan',
  'orange',
] as const;

export const TAB_GROUP_COLOR_SWATCH: Record<TabGroupColor, string> = {
  grey: '#94A3B8',
  blue: '#60A5FA',
  red: '#F87171',
  yellow: '#FACC15',
  green: '#34D399',
  pink: '#F472B6',
  purple: '#C084FC',
  cyan: '#22D3EE',
  orange: '#FB923C',
};

export type CollectionViewMode = 'compact' | 'cover';
export type CollectionSortMode =
  | 'manual'
  | 'title-asc'
  | 'newest'
  | 'last-opened'
  | 'price-asc'
  | 'price-desc';
export type SpaceViewMode = 'grid' | 'details';
export type SpaceGroupBy = 'collection' | 'store';
export type ProductMetaSource = 'extracted' | 'ai' | 'manual';

export const DEFAULT_SPACE_ID = 'space-main';

export interface Space {
  id: string;
  name: string;
  icon?: string;
  order: number;
  densityOverride?: CardDensity;
  viewMode?: SpaceViewMode;
  groupBy?: SpaceGroupBy;
  hideChecked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductMeta {
  store?: string;
  price?: number;
  previousPrice?: number;
  currency?: string;
  priceIsEstimate?: boolean;
  spec?: string;
  orderQty?: number;
  source: ProductMetaSource;
  capturedAt?: string;
}

export function createDefaultSpace(
  timestamp: string = new Date().toISOString(),
): Space {
  return {
    id: DEFAULT_SPACE_ID,
    name: 'Main',
    icon: 'layers',
    order: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  color: TabGroupColor;
  tintColor?: string;
  icon?: string;
  viewMode?: CollectionViewMode;
  sortMode?: CollectionSortMode;
  spaceId?: string;
  order: number;
  collapsed: boolean;
  isSession?: boolean;
  isAutoInbox?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type LinkItemKind = 'link' | 'note';

export function isNoteItem(item: { kind?: LinkItemKind }): boolean {
  return item.kind === 'note';
}

export interface LinkItem {
  id: string;
  collectionId: string;
  /** Defaults to `'link'` when omitted; standalone Markdown cards use `'note'` with `url: ''`. */
  kind?: LinkItemKind;
  url: string;
  title: string;
  /** Short "Why I saved this" subtitle on link cards, or full Markdown body on standalone `kind: 'note'` cards. */
  note: string;
  /** Optional dedicated full-fledged Markdown note attached to a link card via the inline Card Note popover. */
  cardNote?: string;
  tags: string[];
  tagsLocked?: boolean;
  starred?: boolean;
  checked?: boolean;
  pinnedToDock?: boolean;
  product?: ProductMeta;
  faviconUrl?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
}

export interface CategorizationRule {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  match: {
    domainContains?: string[];
    titleKeywords?: string[];
    urlContains?: string[];
  };
  action: {
    targetCollectionId: string;
    addTags?: string[];
  };
}

export type MotionMode = 'arcade' | 'tactile' | 'reduced' | 'off';
export type DropEffectStyle = 'dust' | 'accent';
export type SoundPack =
  | 'arpg-heavy'
  | 'studio-desk'
  | 'mechanical-thock'
  | 'retro-synth'
  | 'glass-ceramic';
export type SoundEventId =
  | 'pickup'
  | 'drop'
  | 'hoverRiffle'
  | 'tagPop'
  | 'uncheck'
  | 'sessionFreeze'
  | 'delete'
  | 'error';
export type SoundEventVolumes = Partial<Record<SoundEventId, number>>;
export type CardDensity = 'micro' | 'compact' | 'comfortable';
export type BoardWidthMode = 'standard' | 'wide';
export type CardRadiusPreset = 'sharp' | 'standard' | 'rounded';
export type BackdropStyle =
  | 'flat'
  | 'dot-matrix'
  | 'grid'
  | 'ambient-glow'
  | 'vignette'
  | 'mesh-glow'
  | 'noise-grain';
export type BackdropOverride = 'theme' | BackdropStyle;

export interface StashSettings {
  activeThemeId: string;
  backdropOverride: BackdropOverride;
  wallpaperEnabled: boolean;
  wallpaperDim: number;
  wallpaperBlur: number;
  openLinkInNewTab: boolean;
  includePinnedInSessions: boolean;
  closeTabOnQuickStash: boolean;
  openTabsSidebarVisible: boolean;
  quickLaunchVisible: boolean;
  tagBarVisible: boolean;
  enableOnDeviceAi: boolean;
  autoTagOnSave: boolean;
  motionMode: MotionMode;
  /**
   * @deprecated Legacy single-mode drop VFX selector kept for schemaVersion 1
   * backup backwards compatibility. Runtime drop effects use independent
   * `fxDropDust` and `fxDropFissures` toggles.
   */
  dropEffectStyle: DropEffectStyle;
  fxDropDust: boolean;
  fxDropFissures: boolean;
  fxDeskJolt: boolean;
  fxDragTilt: boolean;
  fxHoverSheen: boolean;
  fxAmbientWaves: boolean;
  soundEffects: boolean;
  soundVolume: number;
  soundPack: SoundPack;
  /** Optional per-event volume overrides (0-100; omitted events default to 100%). */
  soundEventVolumes?: SoundEventVolumes;
  customSoundsEnabled: boolean;
  hoverPreviews: boolean;
  /** One-time feature tips (toasts). Missing in old backups = on. */
  featureTips?: boolean;
  visualPreviewsEnabled: boolean;
  density: CardDensity;
  boardWidth: BoardWidthMode;
  defaultCurrency?: string;
  lastBackupAt?: string;
  /**
   * @deprecated Legacy settings-nested theme list kept for schemaVersion 1
   * backwards compatibility. Authoritative custom themes are stored in
   * `local:stash_custom_themes` and exported at the top-level bundle key.
   */
  customThemes?: ThemeDefinition[];
}

export type ThemeMode = 'dark' | 'light';

export interface CoreThemeColors {
  canvas: string;
  surface: string;
  accent: string;
  text: string;
  border: string;
}

export interface ThemeColors {
  canvas: string;
  panel: string;
  card: string;
  cardHover: string;
  border: string;
  accent: string;
  accentFg: string;
  text: string;
  textMuted: string;
  danger: string;
}

export interface ThemeRadius {
  card: string;
  control: string;
  pill: string;
}

export interface ThemeFonts {
  sans: string;
  mono: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  isBuiltIn: boolean;
  mode: ThemeMode;
  colors: ThemeColors;
  radius: ThemeRadius;
  fonts: ThemeFonts;
  cardRadius?: CardRadiusPreset;
  backdropStyle?: BackdropStyle;
}

export interface StashExportBundle {
  app: 'stash';
  schemaVersion: 1;
  exportedAt: string;
  spaces?: Space[];
  collections: Collection[];
  links: LinkItem[];
  rules: CategorizationRule[];
  settings: StashSettings;
  customThemes: ThemeDefinition[];
}

export type TrashEntry =
  | {
      id: string;
      kind: 'link';
      deletedAt: string;
      collectionName?: string;
      link: LinkItem;
    }
  | {
      id: string;
      kind: 'collection';
      deletedAt: string;
      collection: Collection;
      links: LinkItem[];
    };

export const DEFAULT_SETTINGS: StashSettings = {
  activeThemeId: 'oscilloscope',
  backdropOverride: 'theme',
  wallpaperEnabled: false,
  wallpaperDim: 45,
  wallpaperBlur: 4,
  openLinkInNewTab: true,
  includePinnedInSessions: false,
  closeTabOnQuickStash: false,
  openTabsSidebarVisible: true,
  quickLaunchVisible: false,
  tagBarVisible: false,
  // Chrome's built-in AI is an opt-in bonus: it needs a strong computer.
  enableOnDeviceAi: false,
  autoTagOnSave: true,
  // Calm, quick feedback on by default; sound stays opt-in.
  motionMode: 'tactile',
  dropEffectStyle: 'dust',
  fxDropDust: true,
  fxDropFissures: true,
  fxDeskJolt: true,
  fxDragTilt: true,
  fxHoverSheen: true,
  fxAmbientWaves: true,
  soundEffects: false,
  soundVolume: 75,
  soundPack: 'studio-desk',
  customSoundsEnabled: true,
  hoverPreviews: true,
  featureTips: true,
  visualPreviewsEnabled: false,
  density: 'comfortable',
  boardWidth: 'standard',
  defaultCurrency: 'GBP',
  customThemes: [],
};
