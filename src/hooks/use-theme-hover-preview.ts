import { useEffect, useRef, useState } from 'react';
import { stashRepo } from '@/lib/storage/repo';
import { applyThemeToDocument } from '@/lib/themes/theme-engine';
import type {
  BackdropOverride,
  MotionMode,
  ThemeDefinition,
} from '@/lib/types/stash';

interface UseThemeHoverPreviewOptions {
  allThemes: readonly ThemeDefinition[];
  activeTheme: ThemeDefinition;
  editing: boolean;
  backdropOverride?: BackdropOverride;
  motionMode: MotionMode;
}

/**
 * Manages instant hover-to-preview theme switching (`animate: false`) vs.
 * committed theme clicks (`animate: true`, skipping redundant View Transition
 * when clicking a theme that is already being previewed).
 */
export function useThemeHoverPreview({
  allThemes,
  activeTheme,
  editing,
  backdropOverride,
  motionMode,
}: UseThemeHoverPreviewOptions) {
  const committedThemeIdRef = useRef<string | null>(null);
  const [previewThemeId, setPreviewThemeId] = useState<string | null>(null);

  useEffect(() => {
    if (editing) return;
    if (previewThemeId === null) {
      if (committedThemeIdRef.current !== null) {
        if (committedThemeIdRef.current === activeTheme.id) {
          committedThemeIdRef.current = null;
        }
        return;
      }
      applyThemeToDocument(
        activeTheme,
        document.documentElement,
        backdropOverride,
        { animate: false, motionMode },
      );
      return;
    }

    const target =
      allThemes.find((t) => t.id === previewThemeId) ?? activeTheme;
    applyThemeToDocument(target, document.documentElement, backdropOverride, {
      animate: false,
      motionMode,
    });
    return () => {
      // A click / keyboard commit is in flight: `activeTheme` is still the
      // previous theme until storage echoes back, so reverting would flash it.
      if (committedThemeIdRef.current !== null) return;
      applyThemeToDocument(
        activeTheme,
        document.documentElement,
        backdropOverride,
        { animate: false, motionMode },
      );
    };
  }, [
    activeTheme,
    allThemes,
    backdropOverride,
    editing,
    motionMode,
    previewThemeId,
  ]);

  /**
   * Synchronously marks `themeId` as the committed theme and drops any hover
   * preview, so the preview effect cleanup never reverts to a stale theme.
   */
  const markCommitted = (themeId: string) => {
    committedThemeIdRef.current = themeId;
    setPreviewThemeId(null);
  };

  /** Rolls back `markCommitted` when the commit fails before persisting. */
  const cancelCommit = () => {
    committedThemeIdRef.current = null;
  };

  const handleApply = (themeId: string) => {
    markCommitted(themeId);
    const chosen = allThemes.find((t) => t.id === themeId);
    if (chosen) {
      applyThemeToDocument(chosen, document.documentElement, backdropOverride, {
        animate: true,
        motionMode,
      });
    }
    stashRepo.updateSettings({ activeThemeId: themeId }).catch(() => {
      // Not saved: go back to the stored theme and resume hover reverts.
      cancelCommit();
      applyThemeToDocument(
        activeTheme,
        document.documentElement,
        backdropOverride,
        { animate: false, motionMode },
      );
    });
  };

  return {
    previewThemeId,
    setPreviewThemeId,
    handleApply,
    markCommitted,
    cancelCommit,
  };
}
