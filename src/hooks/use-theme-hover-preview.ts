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
      if (committedThemeIdRef.current === previewThemeId) return;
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

  const handleApply = (themeId: string) => {
    committedThemeIdRef.current = themeId;
    setPreviewThemeId(null);
    const chosen = allThemes.find((t) => t.id === themeId);
    if (chosen) {
      applyThemeToDocument(chosen, document.documentElement, backdropOverride, {
        animate: true,
        motionMode,
      });
    }
    void stashRepo.updateSettings({ activeThemeId: themeId });
  };

  return { previewThemeId, setPreviewThemeId, handleApply };
}
