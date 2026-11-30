import type { Collection, LinkItem, LinkItemKind } from '@/lib/types/stash';

export type SettingsTab =
  | 'general'
  | 'appearance'
  | 'effects'
  | 'sounds'
  | 'ai-rules'
  | 'library-tools'
  | 'shortcuts'
  | 'backup';

export type LinkModalState =
  | { mode: 'create'; defaultCollectionId: string; initialKind?: LinkItemKind }
  | { mode: 'edit'; link: LinkItem; expandProduct?: boolean }
  | null;

export type CollectionModalState =
  | { mode: 'create' }
  | { mode: 'edit'; collection: Collection }
  | null;

export interface PreviewAnchorRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

export interface PreviewTarget {
  id: string;
  url: string;
  title: string;
  note?: string;
  tags?: string[];
  faviconUrl?: string;
  anchor: PreviewAnchorRect;
  preferredSide: 'bottom' | 'left';
}
