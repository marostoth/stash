import { useEffect, useMemo, useRef, useState } from 'react';
import { useStorageWriteErrorToast } from '@/hooks/use-storage-write-error-toast';
import { customSfxStore } from '@/lib/audio/custom-sfx-store';
import {
  setCustomSfxClips,
  setCustomSoundsEnabled,
  setFoleyMotionMode,
  setSoundEffectsEnabled,
  setSoundEventVolumes,
  setSoundPack,
  setSoundVolume,
} from '@/lib/audio/foley';
import { isVirtualNotesSpace } from '@/lib/notes/notes-space';
import { stashRepo } from '@/lib/storage/repo';
import {
  applyThemeToDocument,
  getAllThemes,
  resolveTheme,
} from '@/lib/themes/theme-engine';
import {
  type CategorizationRule,
  type Collection,
  createDefaultSpace,
  DEFAULT_SETTINGS,
  type LinkItem,
  type Space,
  type StashSettings,
  type ThemeDefinition,
} from '@/lib/types/stash';
import { reuseUnchangedItems } from '@/lib/utils/structural-sharing';
import { useUiStore } from '@/store/ui-store';

let storagePersistRequested = false;

export interface StashDataState {
  loading: boolean;
  spaces: Space[];
  collections: Collection[];
  links: LinkItem[];
  rules: CategorizationRule[];
  settings: StashSettings;
  customThemes: ThemeDefinition[];
  allThemes: ThemeDefinition[];
  activeTheme: ThemeDefinition;
  setOptimisticCollections: (
    updater: (prev: Collection[]) => Collection[],
  ) => void;
  setOptimisticLinks: (updater: (prev: LinkItem[]) => LinkItem[]) => void;
}

export function useStashData(): StashDataState {
  useStorageWriteErrorToast();
  const [loading, setLoading] = useState(true);
  const [spaces, setSpaces] = useState<Space[]>(() => [createDefaultSpace()]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [rules, setRules] = useState<CategorizationRule[]>([]);
  const [settings, setSettings] = useState<StashSettings>(DEFAULT_SETTINGS);
  const [customThemes, setCustomThemes] = useState<ThemeDefinition[]>([]);

  useEffect(() => {
    let active = true;

    Promise.all([stashRepo.getSnapshot(), stashRepo.getActiveSpaceId()])
      .then(([snapshot, storedActiveSpaceId]) => {
        if (!active) return;
        setSpaces(snapshot.spaces);
        setCollections(snapshot.collections);
        setLinks(snapshot.links);
        setRules(snapshot.rules);
        setSettings(snapshot.settings);
        setCustomThemes(snapshot.customThemes);
        useUiStore.getState().setActiveSpaceId(storedActiveSpaceId, false);
        setLoading(false);
      })
      .catch((error: unknown) => {
        console.error('Stash: failed to load storage snapshot', error);
        if (active) setLoading(false);
      });

    const unwatchSpaces = stashRepo.watchSpaces((nextSpaces) => {
      setSpaces(nextSpaces);
      const currentActive = useUiStore.getState().activeSpaceId;
      if (
        !isVirtualNotesSpace(currentActive) &&
        nextSpaces.length > 0 &&
        !nextSpaces.some((s) => s.id === currentActive)
      ) {
        const fallback = nextSpaces[0];
        if (fallback) {
          useUiStore.getState().setActiveSpaceId(fallback.id, false);
        }
      }
    });
    // Reuse unchanged objects so one change (e.g. Save Session) only redraws
    // the cards that actually changed, not the whole board.
    const unwatchCollections = stashRepo.watchCollections((next) =>
      setCollections((prev) => reuseUnchangedItems(prev, next)),
    );
    const unwatchLinks = stashRepo.watchLinks((next) =>
      setLinks((prev) => reuseUnchangedItems(prev, next)),
    );
    const unwatchRules = stashRepo.watchRules(setRules);
    const unwatchSettings = stashRepo.watchSettings(setSettings);
    const unwatchThemes = stashRepo.watchCustomThemes(setCustomThemes);
    void customSfxStore
      .getAll()
      .then((clips) => {
        if (active) setCustomSfxClips(clips);
      })
      .catch(() => undefined);
    const unwatchCustomSfx = customSfxStore.watch((clips) => {
      setCustomSfxClips(clips);
    });

    return () => {
      active = false;
      unwatchSpaces();
      unwatchCollections();
      unwatchLinks();
      unwatchRules();
      unwatchSettings();
      unwatchThemes();
      unwatchCustomSfx();
    };
  }, []);

  const allThemes = useMemo(() => getAllThemes(customThemes), [customThemes]);
  const activeTheme = useMemo(
    () => resolveTheme(settings.activeThemeId, customThemes),
    [settings.activeThemeId, customThemes],
  );

  const hasAppliedHydratedThemeRef = useRef(false);

  useEffect(() => {
    // Skip the 320ms theme cross-fade on initial New Tab hydration so a
    // non-default theme paints immediately without a cold-boot fade flash.
    const animate = !loading && hasAppliedHydratedThemeRef.current;
    applyThemeToDocument(
      activeTheme,
      document.documentElement,
      settings.backdropOverride,
      { animate, motionMode: settings.motionMode },
    );
    if (!loading) {
      hasAppliedHydratedThemeRef.current = true;
    }
  }, [activeTheme, loading, settings.backdropOverride, settings.motionMode]);

  useEffect(() => {
    if (!storagePersistRequested) {
      storagePersistRequested = true;
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.storage?.persist === 'function'
      ) {
        void navigator.storage.persist().catch(() => undefined);
      }
    }

    if (typeof document === 'undefined') return;
    const syncVisibility = () => {
      if (document.hidden) {
        document.documentElement.dataset.pageHidden = 'true';
      } else {
        delete document.documentElement.dataset.pageHidden;
      }
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      delete document.documentElement.dataset.pageHidden;
    };
  }, []);

  useEffect(() => {
    setSoundEffectsEnabled(settings.soundEffects);
    setSoundVolume(settings.soundVolume);
    setSoundPack(settings.soundPack ?? 'studio-desk');
    setSoundEventVolumes(settings.soundEventVolumes);
    setCustomSoundsEnabled(settings.customSoundsEnabled !== false);
    setFoleyMotionMode(settings.motionMode);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.motion = settings.motionMode;
    }
  }, [
    settings.soundEffects,
    settings.soundVolume,
    settings.soundPack,
    settings.soundEventVolumes,
    settings.customSoundsEnabled,
    settings.motionMode,
  ]);

  return {
    loading,
    spaces,
    collections,
    links,
    rules,
    settings,
    customThemes,
    allThemes,
    activeTheme,
    setOptimisticCollections: setCollections,
    setOptimisticLinks: setLinks,
  };
}
